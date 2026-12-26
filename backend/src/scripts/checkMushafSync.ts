import 'dotenv/config';
import { BadCopyError, shapeCopy } from '../services/quranSync.shape.js';
import { qfGet, QfUnavailableError } from '../services/quranFoundation.client.js';

/**
 * READ-ONLY, no database: may our Quran Foundation account sync the pages of the muṣḥaf, and does
 * the copy pass our checks? (v5.233.0)
 *
 *   npm run check:mushaf-sync
 *
 * Prints counts and yes or no: never a key, a token or a code of the pages. 19 is the tajwīd
 * muṣḥaf we use (MUSHAF_ID in quranMushaf.service.ts); 1 has the same lines on the pages compared.
 */

const say = (line: string) => process.stdout.write(`${line}\n`);

async function check(id: number): Promise<boolean> {
  say(`\nMushaf ${id}`);
  try {
    const body = await qfGet(
      'content.sync.read',
      'full copy',
      `/content/api/v4/resources/snapshots/mushafs/${id}`,
      120_000
    );
    const { records } = body as { records?: Array<{ record_type?: unknown; line_type?: unknown }> };
    const counts: Record<string, number> = {};
    for (const row of Array.isArray(records) ? records : []) {
      const kind = [row.record_type, row.line_type].filter(Boolean).join(' ');
      counts[kind] = (counts[kind] ?? 0) + 1;
    }
    say(`  offered: yes ${JSON.stringify(counts)}`);
    const pages = shapeCopy('mushafs', id, body);
    say(`  passes our checks: yes, ${pages.size - 1} pages`);
    return true;
  } catch (err) {
    if (err instanceof QfUnavailableError) say(`  offered: no (${err.reason})`);
    else if (err instanceof BadCopyError) say(`  passes our checks: no (${err.message})`);
    else say(`  failed: ${(err as Error)?.name ?? 'Error'}`);
    return false;
  }
}

const results = [await check(19), await check(1)];
say(`\nUse: ${results[0] ? '19' : results[1] ? '1 (change MUSHAF_ID)' : 'none works yet'}`);
