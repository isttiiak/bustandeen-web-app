import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import Announcement from '../src/models/Announcement.js';

// Admin audit 2026-12-24, N8: banners with a start, an end, Bangla text, a
// link and a country.

const HOUR = 3_600_000;
let mongo;
const token = () => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part({ uid: 's' })}.`;
};
const call = (method, path, body) =>
  request(app)[method](`/api/admin/announcements${path}`).set('X-Admin-Token', token()).send(body);
const publish = (title, extra = {}) => call('post', '', { title, body: 'Body', ...extra });
const live = async () => (await request(app).get('/api/announcements/active')).body;
const titles = async () => (await live()).announcements.map((a) => a.title);
const inHours = (h) => new Date(Date.now() + h * HOUR).toISOString();
/** The banner, moved `h` hours into the past. */
const age = async (title, h) => {
  const doc = await Announcement.findOne({ title });
  const back = (d) => d && new Date(d.getTime() - h * HOUR);
  await Announcement.collection.updateOne(
    { _id: doc._id },
    {
      $set: {
        createdAt: back(doc.createdAt),
        startsAt: back(doc.startsAt),
        expiresAt: back(doc.expiresAt),
      },
    }
  );
};

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_banners' });
  await AdminAccount.create({
    firebaseUid: 's',
    email: 's@test.dev',
    role: 'servant',
    createdBy: 'seed',
  });
});
beforeEach(() => Announcement.deleteMany({}));
afterEach(() => jest.restoreAllMocks());
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('one banner for everyone and one per country, the last started first', async () => {
  await publish('All 1');
  await publish('Dhaka 1', { country: 'BD' });
  await publish('Dhaka 2', { country: 'BD' });
  await publish('London', { country: 'GB' });
  expect(await titles()).toEqual(['London', 'Dhaka 2', 'All 1']);
  // Pages opened before this version read the old field: never a country's banner.
  expect((await live()).announcement.title).toBe('All 1');
});

test('a banner for later waits, then takes the place of the one before', async () => {
  await publish('Now');
  expect((await publish('Later', { startsAt: inHours(2), expiresAt: inHours(4) })).status).toBe(
    201
  );
  expect(await titles()).toEqual(['Now']);
  await age('Later', 3);
  await age('Now', 4);
  expect(await titles()).toEqual(['Later']);
  // It ended: the old one does not come back.
  await age('Later', 2);
  expect(await titles()).toEqual([]);
});

test('switching off a banner that had waited does not bring back the one before', async () => {
  await publish('Now');
  const { body } = await publish('Later', { startsAt: inHours(2) });
  await age('Now', 4);
  await age('Later', 3);
  await call('patch', `/${body.announcement._id}/deactivate`);
  expect(await titles()).toEqual([]);
});

test('switching off one that still waits changes nothing on the site', async () => {
  await publish('Now');
  const { body } = await publish('Later', { startsAt: inHours(2) });
  await call('patch', `/${body.announcement._id}/deactivate`);
  expect(await titles()).toEqual(['Now']);
  await age('Later', 3);
  expect(await titles()).toEqual(['Now']);
});

test('a waiting banner can be moved or started now; a start that passed stays', async () => {
  await publish('Now');
  const { body } = await publish('Later', { startsAt: inHours(2) });
  const edit = (change) =>
    call('patch', `/${body.announcement._id}`, {
      title: 'Later',
      body: 'Body',
      expiresAt: null,
      ...change,
    });
  const moved = inHours(5);
  expect((await edit({ startsAt: moved })).body.announcement.startsAt).toBe(moved);
  expect(await titles()).toEqual(['Now']);
  const started = (await edit({ startsAt: null })).body.announcement.startsAt;
  expect(await titles()).toEqual(['Later']);
  expect((await edit({ startsAt: moved })).body.announcement.startsAt).toBe(started);
  expect(await titles()).toEqual(['Later']);
});

test('Bangla text and a link reach the visitor', async () => {
  const text = { titleBn: 'শিরোনাম', bodyBn: 'বিস্তারিত', link: '/calendar' };
  await publish('Both', text);
  expect((await live()).announcements[0]).toMatchObject({ ...text, country: null });
});

test('what could mislead a visitor is refused', async () => {
  const refused = [
    { titleBn: 'শিরোনাম' },
    { bodyBn: 'বিস্তারিত' },
    { country: 'Bangladesh' },
    { country: 'bd' },
    { startsAt: inHours(-1) },
    { startsAt: inHours(3), expiresAt: inHours(2) },
    ...[
      'http://example.com',
      'javascript:alert(1)',
      '//example.com',
      '/\\example.com',
      'https://',
      'calendar',
      '/a b',
    ].map((link) => ({ link })),
  ];
  for (const extra of refused) {
    const res = await publish('Bad', extra);
    expect([extra, res.status]).toEqual([extra, 400]);
  }
  expect(await Announcement.countDocuments()).toBe(0);
  expect((await publish('Good', { link: 'https://example.com/a?b=1' })).status).toBe(201);
});

test('banners from before this version still show and are replaced', async () => {
  await Announcement.collection.insertOne({
    title: 'Old',
    body: 'Old',
    active: true,
    createdBy: 's',
    createdAt: new Date(Date.now() - HOUR),
    expiresAt: null,
  });
  expect((await live()).announcement.title).toBe('Old');
  await publish('New');
  expect(await titles()).toEqual(['New']);
  expect((await Announcement.findOne({ title: 'Old' })).active).toBe(false);
});
