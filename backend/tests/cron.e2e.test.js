import { jest } from '@jest/globals';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { promisify } from 'node:util';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import CronRun from '../src/models/CronRun.js';
import { JOBS, getCronRuns } from '../src/services/cron.service.js';

// LT-1: the monthly rebuild runs from a Vercel Cron, not a GitHub schedule.
let mongo;
const SECRET = 'test-cron-secret-0123456789';
const HOOK = 'https://api.vercel.com/v1/integrations/deploy/prj_test/hook';

describe('Vercel Cron jobs', () => {
  const env = { ...process.env };
  let fetchSpy;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_cron' });
  });

  beforeEach(async () => {
    process.env.CRON_SECRET = SECRET;
    process.env.VERCEL_DEPLOY_HOOK_URL = HOOK;
    fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'));
    await CronRun.deleteMany({});
  });

  afterEach(() => {
    fetchSpy.mockRestore();
    process.env = { ...env };
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect().catch(() => {});
    if (mongo) await mongo.stop();
  });

  const call = (auth = `Bearer ${SECRET}`) => {
    const r = request(app).get('/api/cron/rebuild');
    return auth ? r.set('Authorization', auth) : r;
  };

  test('refuses without the cron secret, and fails closed when none is set', async () => {
    expect((await call(null)).status).toBe(401);
    expect((await call('Bearer wrong')).status).toBe(401);
    delete process.env.CRON_SECRET;
    expect((await call()).status).toBe(503);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('POSTs the deploy hook and records the run', async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][0]).toBe(HOOK);
    expect(fetchSpy.mock.calls[0][1].method).toBe('POST');

    const run = await CronRun.findById('rebuild').lean();
    expect(run.ok).toBe(true);
    expect(run.lastOkAt).toBeInstanceOf(Date);
    // The hook URL is a secret: never stored.
    expect(JSON.stringify(run)).not.toContain('prj_test');
  });

  test('a failed hook answers 502 and keeps the last success', async () => {
    await call();
    const firstOk = (await CronRun.findById('rebuild').lean()).lastOkAt;

    fetchSpy.mockResolvedValue(new Response('no', { status: 500 }));
    const res = await call();
    expect(res.status).toBe(502);
    const run = await CronRun.findById('rebuild').lean();
    expect(run.ok).toBe(false);
    expect(run.detail).toContain('500');
    expect(run.lastOkAt.getTime()).toBe(firstOk.getTime());
  });

  test('without the hook URL nothing is called and the run is marked failed', async () => {
    delete process.env.VERCEL_DEPLOY_HOOK_URL;
    const res = await call();
    expect(res.status).toBe(502);
    expect(fetchSpy).not.toHaveBeenCalled();
    const run = await CronRun.findById('rebuild').lean();
    expect(run).toMatchObject({ ok: false, lastOkAt: null });
  });

  test('every job in vercel.json is watched, and every watched job is scheduled (NL2)', () => {
    const vercel = JSON.parse(fs.readFileSync(new URL('../../vercel.json', import.meta.url)));
    const scheduled = vercel.crons.map((c) => c.path.replace('/api/cron/', ''));
    // The backup runs in the private repo.
    const watched = Object.keys(JOBS).filter((job) => JOBS[job].lateAfterHours !== null);
    expect([...scheduled, 'database-backup'].sort()).toEqual(watched.sort());
    const daily = vercel.crons.filter((c) => / \* \* \*$/.test(c.schedule));
    for (const { path } of daily)
      expect(JOBS[path.replace('/api/cron/', '')].lateAfterHours).toBe(26);
  });

  describe('the backup reports how it went (NL6)', () => {
    const KEY = 'test-backup-key-0123456789';
    const backup = async () => (await getCronRuns()).find((r) => r.job === 'database-backup');
    let server;
    const script = (env) =>
      promisify(execFile)(
        'bash',
        [new URL('../../ops/backup/report.sh', import.meta.url).pathname],
        {
          env: {
            PATH: process.env.PATH,
            REPORT_KEY: KEY,
            REPORT_URL: `http://127.0.0.1:${server.address().port}/api/cron/backup-report`,
            ...env,
          },
        }
      );
    beforeAll(async () => {
      server = app.listen(0, '127.0.0.1');
      await new Promise((resolve) => server.once('listening', resolve));
    });
    afterAll(() => new Promise((resolve) => server.close(resolve)));
    beforeEach(() => {
      process.env.BACKUP_REPORT_KEY = KEY;
    });

    test('before the first one, the panel says that there is none', async () => {
      expect(await backup()).toMatchObject({
        ok: false,
        ranAt: null,
        late: 'There is no good database backup yet.',
      });
    });

    test('the script of the workflow tells a success and a failure', async () => {
      await script({
        OUTCOME: 'success',
        BYTES: '3145728',
        DOCUMENTS: '4200',
        REPO_BYTES: '2147483648',
      });
      const good = await backup();
      expect(good).toMatchObject({ ok: true, late: null });
      expect(good.detail).toMatch(/^4200 documents restored, file 3\.0 MB, .* over 1 GB/);
      await script({ OUTCOME: 'failure', BYTES: '', DOCUMENTS: '' });
      const bad = await backup();
      expect(bad).toMatchObject({ ok: false, late: null });
      expect(bad.lastOkAt).toEqual(good.lastOkAt);
      // Without its key the workflow goes on, with a warning.
      const { stdout } = await script({ REPORT_KEY: '', OUTCOME: 'success' });
      expect(stdout).toContain('BACKUP_REPORT_KEY is not set');
      await expect(script({ REPORT_KEY: 'wrong', OUTCOME: 'success' })).rejects.toThrow(/HTTP 401/);
      await expect(
        script({ REPORT_URL: 'http://127.0.0.1:1/', OUTCOME: 'success' })
      ).rejects.toThrow(/HTTP 000/);
      expect((await backup()).ok).toBe(false);
    });

    test('its key opens nothing else, and nothing else opens it', async () => {
      const report = (auth, body = { ok: true }) =>
        request(app).post('/api/cron/backup-report').set('Authorization', auth).send(body);
      expect((await report(`Bearer ${SECRET}`)).status).toBe(401);
      expect((await call(`Bearer ${KEY}`)).status).toBe(401);
      expect((await report(`Bearer ${KEY}`, { ok: 'yes' })).status).toBe(400);
      expect((await report(`Bearer ${KEY}`, { ok: true, detail: 'x' })).status).toBe(400);
      delete process.env.BACKUP_REPORT_KEY;
      expect((await report(`Bearer ${KEY}`)).status).toBe(503);
      expect((await backup()).ranAt).toBeNull();
    });
  });

  test('vercel.json schedules the job monthly, and GitHub has no schedule left', () => {
    const vercel = JSON.parse(fs.readFileSync(new URL('../../vercel.json', import.meta.url)));
    expect(vercel.crons).toContainEqual({ path: '/api/cron/rebuild', schedule: '30 0 1 * *' });
    expect(vercel.crons).toContainEqual({ path: '/api/cron/email-check', schedule: '0 1 * * *' });
    // 19:00 and 21:00 in Bangladesh
    expect(vercel.crons).toContainEqual({ path: '/api/cron/moon-evening', schedule: '0 13 * * *' });
    expect(vercel.crons).toContainEqual({ path: '/api/cron/moon-night', schedule: '0 15 * * *' });
    const wf = fs.readFileSync(
      new URL('../../.github/workflows/scheduled-rebuild.yml', import.meta.url),
      'utf8'
    );
    expect(wf).not.toMatch(/^\s*schedule:/m);
    expect(wf).toMatch(/workflow_dispatch/);
  });
});
