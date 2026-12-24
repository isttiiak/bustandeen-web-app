import { readFileSync } from 'node:fs';
import { PDFDocument, PDFName } from 'pdf-lib';
import { RECEIPT_MARK } from '../src/services/receiptLogo.js';
import {
  buildReceiptPdf,
  receiptName,
  receiptVerifyUrl,
} from '../src/services/sadaqahReceipt.service.js';

const input = (overrides = {}) => ({
  id: '6aacd15372631d0b79fcccd4',
  donorName: 'Abdullah Rahman',
  onBehalfOf: null,
  amount: 1500,
  transactionId: 'BKX7H29QLM',
  paymentMethod: 'bkash',
  transactionDate: new Date('2026-12-20'),
  verifiedAt: new Date('2026-12-21T09:30:00Z'),
  ...overrides,
});

const pageOf = async (overrides) =>
  (await PDFDocument.load(await buildReceiptPdf(input(overrides)))).getPage(0);

describe('Sadaqah receipt PDF', () => {
  const saved = {
    key: process.env.RECEIPT_SIGNING_KEY,
    origin: process.env.FRONTEND_ORIGIN,
  };
  const restore = (name, value) => {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  };
  beforeAll(() => {
    process.env.RECEIPT_SIGNING_KEY = 'unit-test-key';
  });
  afterEach(() => restore('FRONTEND_ORIGIN', saved.origin));
  afterAll(() => restore('RECEIPT_SIGNING_KEY', saved.key));

  test('its logo is the same drawing as the app logo (frontend brandMark.ts)', () => {
    const src = readFileSync(
      new URL('../../frontend/src/brand/brandMark.ts', import.meta.url),
      'utf8'
    );
    const constant = (name) => src.match(new RegExp(`export const ${name} =\\s*'([^']+)'`))?.[1];
    expect(RECEIPT_MARK.stem).toBe(constant('STEM'));
    expect(RECEIPT_MARK.crescent).toBe(constant('CRESCENT'));
    expect(RECEIPT_MARK.leaf).toBe(constant('LEAF'));
    expect(RECEIPT_MARK.leafWarm).toBe(constant('LEAF_WARM'));
    expect(RECEIPT_MARK.star).toBe(constant('STAR'));
    expect(RECEIPT_MARK.spark).toBe(constant('SPARK'));
    expect(`translate(${RECEIPT_MARK.offset.join(' ')})`).toBe(constant('MARK_OFFSET'));

    const full = src.match(/full: \[([\s\S]*?)\]/)[1];
    const flowers = [
      ...full.matchAll(/cx: ([\d.]+), cy: ([\d.]+), r: ([\d.]+), petal: '([ab])'/g),
    ].map((m) => ({ cx: +m[1], cy: +m[2], r: +m[3], petal: m[4] }));
    expect(RECEIPT_MARK.flowers).toEqual(flowers);

    const bright = src.match(/export const BRIGHT: MarkPalette = \{([\s\S]*?)\};/)[1];
    for (const [name, hex] of Object.entries(RECEIPT_MARK.colours)) {
      expect(bright).toContain(`${name}: '${hex}'`);
    }
  });

  test('the logo is on the page, with its two gradients', async () => {
    const shadings = (await pageOf()).node.Resources().lookup(PDFName.of('Shading'));
    expect(shadings.keys().map(String).sort()).toEqual(['/MarkMoon', '/MarkStar']);
  });

  test('only English names are printed; a name in another script leaves the line out', async () => {
    const font = await (await PDFDocument.create()).embedFont('Helvetica');
    expect(receiptName(font, 'Abdullah Rahman')).toBe('Abdullah Rahman');
    expect(receiptName(font, 'Fāṭimah ar-Rāzī')).toBe('Fatimah ar-Razi');
    for (const name of ['আব্দুল্লাহ', 'عبد الله', 'Father (আব্বা)', '  ', null]) {
      expect(receiptName(font, name)).toBeNull();
    }
  });

  test.each(['আব্দুল্লাহ রহমান', 'W'.repeat(100), 'Abdul '.repeat(16).trim()])(
    'a receipt still builds for the name %s',
    async (name) => {
      await expect(
        buildReceiptPdf(input({ donorName: name, onBehalfOf: name, amount: 25000 }))
      ).resolves.toBeInstanceOf(Uint8Array);
    }
  );

  test.each([
    ['https://bustandeen.com,https://www.bustandeen.com', 'https://bustandeen.com'],
    ['http://localhost:5173, https://bustandeen.com/', 'https://bustandeen.com'],
    ['http://localhost:5173', 'https://bustandeen.com'],
  ])('the QR link is one working address when FRONTEND_ORIGIN is %s', (origin, site) => {
    process.env.FRONTEND_ORIGIN = origin;
    expect(receiptVerifyUrl('abc', 'sig')).toBe(`${site}/sadaqah/verify/abc?s=sig`);
  });
});
