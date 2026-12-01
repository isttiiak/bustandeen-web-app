import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Nudge from '../src/models/Nudge.js';

const fakeJwt = (payload) => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.`;
};

let mongo;

describe('Friend nudges', () => {
  beforeAll(async () => {
    process.env.DEV_AUTH_BYPASS = '1';
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test' });
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.dropDatabase().catch(() => {});
      await mongoose.disconnect().catch(() => {});
    }
    if (mongo) await mongo.stop();
  });

  const tok = (uid) => fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
  const as = (uid, r) => r.set('Authorization', `Bearer ${tok(uid)}`);
  const TODAY = new Date(Date.now() + 360 * 60 * 1000).toISOString().slice(0, 10);
  const summary = (uid) =>
    as(uid, request(app).get(`/api/social/summary?today=${TODAY}&timezoneOffset=360`));
  const dayAgo = new Date(Date.now() - 25 * 60 * 60 * 1000);
  const nudge = (from, to, body = {}) =>
    as(from, request(app).post(`/api/social/nudge/${to}`)).send({ today: TODAY, ...body });

  // sender is friends with `quiet` (no activity) and `busy` (has zikr today), a stranger is unrelated
  beforeAll(async () => {
    for (const uid of ['sender', 'quiet', 'busy', 'extra', 'stranger']) {
      await request(app)
        .post('/api/auth/verify')
        .send({ idToken: tok(uid) });
    }
    for (const friend of ['quiet', 'busy', 'extra']) {
      const code = (await summary(friend)).body.inviteCode;
      await as('sender', request(app).post('/api/social/connect')).send({ code });
      await as(friend, request(app).post('/api/social/requests/sender/accept'));
    }
    await as('busy', request(app).post('/api/zikr/increment/batch')).send({
      increments: [{ zikrType: 'SubhanAllah', amount: 20 }],
      timezoneOffset: 360,
    });
  });

  test('requires auth', async () => {
    expect((await request(app).post('/api/social/nudge/quiet').send({})).status).toBe(401);
    expect((await request(app).get('/api/social/nudges')).status).toBe(401);
  });

  test('every friend is marked nudgeable in the circle, active or not, but not yourself', async () => {
    const res = await summary('sender');
    const row = (uid) => res.body.circle.find((f) => f.uid === uid);
    expect(row('quiet').canNudge).toBe(true);
    expect(row('busy').canNudge).toBe(true);
    expect(row('quiet').nudgeLeft).toBe(7);
    expect(row('quiet').nudgeNextAt).toBeUndefined();
    expect(row('sender').canNudge).toBeUndefined();
    expect(row('stranger')).toBeUndefined();
  });

  test('cannot nudge a stranger or yourself', async () => {
    for (const to of ['stranger', 'sender']) {
      const res = await nudge('sender', to);
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ ok: false, reason: 'unavailable' });
    }
    expect(await Nudge.countDocuments({})).toBe(0);
  });

  test('a message over 140 characters is rejected', async () => {
    const res = await nudge('sender', 'quiet', { message: 'x'.repeat(141) });
    expect(res.status).toBe(400);
  });

  test('a nudge reaches the friend with the sender, count and message', async () => {
    const res = await nudge('sender', 'quiet', { message: '  Come\nback   soon  ' });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);

    const mine = await as('quiet', request(app).get('/api/social/nudges'));
    expect(mine.body.nudges).toHaveLength(1);
    expect(mine.body.nudges[0]).toMatchObject({
      fromUid: 'sender',
      displayName: 'sender',
      count: 1,
      message: 'Come back soon',
    });
    // the sender's own list is empty, the busy friend got nothing
    expect((await as('sender', request(app).get('/api/social/nudges'))).body.nudges).toEqual([]);
    expect((await as('busy', request(app).get('/api/social/nudges'))).body.nudges).toEqual([]);
  });

  test('a second nudge straight away waits, and the circle says so', async () => {
    const again = await nudge('sender', 'quiet');
    expect(again.status).toBe(429);
    expect(again.body.reason).toBe('cooldown');
    const row = (await summary('sender')).body.circle.find((f) => f.uid === 'quiet');
    expect(row.nudgeLeft).toBe(6);
    expect(new Date(row.nudgeNextAt).getTime()).toBeGreaterThan(Date.now());
  });

  test("being told (a dialog or toast) does not clear a nudge: it waits on the friend's card", async () => {
    const first = await as('quiet', request(app).get('/api/social/nudges'));
    expect(first.body.nudges[0]).toMatchObject({ fromUid: 'sender', fresh: true });

    expect((await request(app).post('/api/social/nudges/notified').send({})).status).toBe(401);
    // another person's notified call changes nothing for this one
    await as('busy', request(app).post('/api/social/nudges/notified')).send({});
    expect((await as('quiet', request(app).get('/api/social/nudges'))).body.nudges[0].fresh).toBe(
      true
    );

    const res = await as('quiet', request(app).post('/api/social/nudges/notified')).send({
      fromUids: ['sender'],
    });
    expect(res.body.ok).toBe(true);
    const after = await as('quiet', request(app).get('/api/social/nudges'));
    expect(after.body.nudges).toHaveLength(1);
    expect(after.body.nudges[0]).toMatchObject({ fromUid: 'sender', fresh: false, count: 1 });
    // still unseen in the history, so the card can still be opened
    const history = await as('quiet', request(app).get('/api/social/nudges/history'));
    expect(history.body.history[0].unseen).toBe(true);
  });

  test('dismissing hides the pop-up but keeps the history; a nudge after the cooldown counts up', async () => {
    await as('quiet', request(app).post('/api/social/nudges/dismiss')).send({});
    expect((await as('quiet', request(app).get('/api/social/nudges'))).body.nudges).toEqual([]);
    const history = await as('quiet', request(app).get('/api/social/nudges/history'));
    expect(history.body.history).toHaveLength(1);
    expect(history.body.history[0]).toMatchObject({
      fromUid: 'sender',
      displayName: 'sender',
      message: 'Come back soon',
      unseen: false,
    });

    // a day later
    await Nudge.updateOne(
      { fromUid: 'sender', toUid: 'quiet' },
      { $set: { createdAt: dayAgo, slot: Math.floor(dayAgo.getTime() / 86_400_000) } }
    );
    const res = await nudge('sender', 'quiet', { message: 'Second one' });
    expect(res.status).toBe(200);
    const mine = await as('quiet', request(app).get('/api/social/nudges'));
    expect(mine.body.nudges).toHaveLength(1);
    expect(mine.body.nudges[0]).toMatchObject({ count: 2, message: 'Second one' });
    const all = await as('quiet', request(app).get('/api/social/nudges/history'));
    expect(all.body.history.map((h) => h.message)).toEqual(['Second one', 'Come back soon']);
  });

  test("deleting from history hides it for the recipient but not from the sender's daily limit", async () => {
    const all = await as('quiet', request(app).get('/api/social/nudges/history'));
    const newest = all.body.history[0].id;
    // somebody else's id and rubbish ids are refused
    expect(
      (await as('sender', request(app).delete(`/api/social/nudges/history/${newest}`))).status
    ).toBe(404);
    expect(
      (await as('quiet', request(app).delete('/api/social/nudges/history/not-an-id'))).status
    ).toBe(404);

    const del = await as('quiet', request(app).delete(`/api/social/nudges/history/${newest}`));
    expect(del.status).toBe(200);
    const left = await as('quiet', request(app).get('/api/social/nudges/history'));
    expect(left.body.history.map((h) => h.message)).toEqual(['Come back soon']);
    expect((await as('quiet', request(app).get('/api/social/nudges'))).body.nudges).toEqual([]);
    // the sender still cannot nudge again today
    const again = await nudge('sender', 'quiet');
    expect(again.status).toBe(429);
  });

  test('clearing the whole history empties it', async () => {
    const res = await as('quiet', request(app).delete('/api/social/nudges/history'));
    expect(res.body).toMatchObject({ ok: true, removed: 1 });
    const left = await as('quiet', request(app).get('/api/social/nudges/history'));
    expect(left.body.history).toEqual([]);
  });

  test('history needs auth', async () => {
    expect((await request(app).get('/api/social/nudges/history')).status).toBe(401);
    expect((await request(app).delete('/api/social/nudges/history')).status).toBe(401);
  });

  test('a friend who has been active can be nudged too', async () => {
    const res = await nudge('sender', 'busy', { message: 'Keep going' });
    expect(res.status).toBe(200);
    const mine = await as('busy', request(app).get('/api/social/nudges'));
    expect(mine.body.nudges).toHaveLength(1);
    expect(mine.body.nudges[0]).toMatchObject({ fromUid: 'sender', message: 'Keep going' });
    const again = await nudge('sender', 'busy');
    expect(again.status).toBe(429);
  });

  // Pretend the last nudges to `to` were sent `minutes` ago, each in its own window.
  const age = async (to, minutes) => {
    const docs = await Nudge.find({ fromUid: 'sender', toUid: to });
    for (const [i, d] of docs.entries()) {
      const at = new Date(Date.now() - minutes * 60 * 1000 - i * 1000);
      await Nudge.updateOne({ _id: d._id }, { $set: { createdAt: at, slot: 1000 + i } });
    }
  };

  test('up to seven nudges a day to one friend, five minutes apart', async () => {
    const first = await nudge('sender', 'extra', { message: 'Fajr' });
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ ok: true, left: 6 });
    expect(new Date(first.body.nextAt).getTime()).toBeGreaterThan(Date.now() + 4 * 60 * 1000);

    // too soon: told when to try again, and nothing is stored
    const soon = await nudge('sender', 'extra');
    expect(soon.status).toBe(429);
    expect(soon.body).toMatchObject({ ok: false, reason: 'cooldown', left: 6 });
    expect(soon.body.nextAt).toBe(first.body.nextAt);
    expect(await Nudge.countDocuments({ fromUid: 'sender', toUid: 'extra' })).toBe(1);

    // the circle row carries what is left and the wait
    const row = (await summary('sender')).body.circle.find((f) => f.uid === 'extra');
    expect(row).toMatchObject({ canNudge: true, nudgeLeft: 6, nudgeNextAt: first.body.nextAt });

    // each later one after the wait, up to seven
    for (let sent = 1; sent < 7; sent += 1) {
      await age('extra', 6);
      const res = await nudge('sender', 'extra');
      expect(res.status).toBe(200);
      expect(res.body.left).toBe(6 - sent);
    }
    await age('extra', 6);
    const eighth = await nudge('sender', 'extra');
    expect(eighth.status).toBe(429);
    expect(eighth.body).toEqual({ ok: false, reason: 'limit', left: 0, nextAt: null });
    expect(await Nudge.countDocuments({ fromUid: 'sender', toUid: 'extra' })).toBe(7);
    const done = (await summary('sender')).body.circle.find((f) => f.uid === 'extra');
    expect(done.nudgeLeft).toBe(0);
    expect(done.nudgeNextAt).toBeUndefined();
    // another friend is not affected
    expect(
      (await summary('sender')).body.circle.find((f) => f.uid === 'busy').nudgeLeft
    ).toBeGreaterThan(0);
  });

  test('the sender has a sent list: newest first, deleting hides only their copy', async () => {
    const list = await as('sender', request(app).get('/api/social/nudges/sent'));
    const toExtra = list.body.sent.filter((s) => s.toUid === 'extra');
    expect(toExtra).toHaveLength(7);
    expect(toExtra[0]).toMatchObject({ displayName: 'extra' });
    expect(toExtra.map((s) => s.nudgedAt)).toEqual(
      [...toExtra.map((s) => s.nudgedAt)].sort().reverse()
    );
    expect((await request(app).get('/api/social/nudges/sent')).status).toBe(401);

    const id = toExtra[0].id;
    // only the sender may delete from the sent list
    expect((await as('extra', request(app).delete(`/api/social/nudges/sent/${id}`))).status).toBe(
      404
    );
    expect(
      (await as('sender', request(app).delete('/api/social/nudges/sent/not-an-id'))).status
    ).toBe(404);
    expect((await as('sender', request(app).delete(`/api/social/nudges/sent/${id}`))).status).toBe(
      200
    );
    expect((await as('sender', request(app).delete(`/api/social/nudges/sent/${id}`))).status).toBe(
      404
    );

    const after = await as('sender', request(app).get('/api/social/nudges/sent'));
    expect(after.body.sent.filter((s) => s.toUid === 'extra')).toHaveLength(6);
    // the friend still has all seven, and the sender's limit still counts the deleted one
    const theirs = await as('extra', request(app).get('/api/social/nudges/history'));
    expect(theirs.body.history).toHaveLength(7);
    const row = (await summary('sender')).body.circle.find((f) => f.uid === 'extra');
    expect(row.nudgeLeft).toBe(0);
  });

  test('clearing my history clears what I received and what I sent, and nothing of anyone else', async () => {
    const res = await as('sender', request(app).delete('/api/social/nudges/history'));
    expect(res.body.ok).toBe(true);
    expect(res.body.removed).toBeGreaterThan(0);
    expect((await as('sender', request(app).get('/api/social/nudges/sent'))).body.sent).toEqual([]);
    // the friends keep their received copies
    expect(
      (await as('extra', request(app).get('/api/social/nudges/history'))).body.history
    ).toHaveLength(7);
    // and the sender's limit does not reset
    expect((await summary('sender')).body.circle.find((f) => f.uid === 'extra').nudgeLeft).toBe(0);
  });

  test('a friend who leaves the circle takes the nudges with them', async () => {
    await Nudge.deleteMany({});
    await Nudge.create({
      fromUid: 'sender',
      toUid: 'quiet',
      message: '',
      createdAt: dayAgo,
      slot: 1,
    });
    await as('quiet', request(app).delete('/api/social/friends/sender'));
    expect(await Nudge.countDocuments({})).toBe(0);
    expect(
      (await as('quiet', request(app).get('/api/social/nudges/history'))).body.history
    ).toEqual([]);
  });
});
