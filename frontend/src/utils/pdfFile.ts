// A PDF made on the device from page pictures, with no library and no server. The browser
// draws the pages (it shapes Bangla correctly, which small PDF libraries do not), and the same
// pictures are the preview. Latin text is also written invisibly over the picture, so it can be
// searched and copied.

interface PdfText {
  x: number;
  /** Baseline, from the top of the page. */
  y: number;
  size: number;
  text: string;
}
export interface PdfPage {
  jpeg: Uint8Array<ArrayBuffer>;
  /** Pixels of the picture. */
  width: number;
  height: number;
  text: PdfText[];
}

const encoder = new TextEncoder();

const isLatin1 = (s: string) => [...s].every((c) => c >= ' ' && c.charCodeAt(0) <= 0xff);

/** A PDF string: ASCII, with everything else as an octal escape. */
const pdfString = (s: string) =>
  `(${[...s]
    .map((c) =>
      '()\\'.includes(c)
        ? `\\${c}`
        : c > '~'
          ? `\\${c.charCodeAt(0).toString(8).padStart(3, '0')}`
          : c
    )
    .join('')})`;

/** `size` is the page in points (A4 is 595 x 842). */
export function buildPdf(pages: PdfPage[], size: { w: number; h: number }): Blob {
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (chunk: string | Uint8Array<ArrayBuffer>) => {
    const bytes = typeof chunk === 'string' ? encoder.encode(chunk) : chunk;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, dict: string, stream?: string | Uint8Array<ArrayBuffer>) => {
    offsets[id] = length;
    push(`${id} 0 obj\n${dict}\n`);
    if (stream !== undefined) {
      push('stream\n');
      push(stream);
      push('\nendstream\n');
    }
    push('endobj\n');
  };

  push('%PDF-1.4\n');
  // Objects 1 to 3 are shared; each page then takes three: page, drawing, picture.
  const first = (i: number) => 4 + i * 3;
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(
    2,
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${first(i)} 0 R`).join(' ')}] >>`
  );
  object(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  pages.forEach((p, i) => {
    const id = first(i);
    const words = p.text
      .filter((t) => isLatin1(t.text))
      .map(
        (t) =>
          `/F1 ${t.size} Tf 1 0 0 1 ${t.x.toFixed(1)} ${(size.h - t.y).toFixed(1)} Tm ${pdfString(t.text)} Tj`
      );
    const draw = [
      `q ${size.w} 0 0 ${size.h} 0 0 cm /P Do Q`,
      ...(words.length ? ['BT 3 Tr', ...words, 'ET'] : []),
    ].join('\n');
    object(
      id,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${size.w} ${size.h}] /Contents ${id + 1} 0 R /Resources << /XObject << /P ${id + 2} 0 R >> /Font << /F1 3 0 R >> >> >>`
    );
    object(id + 1, `<< /Length ${draw.length} >>`, draw);
    object(
      id + 2,
      `<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>`,
      p.jpeg
    );
  });

  const xref = length;
  const total = offsets.length;
  push(
    `xref\n0 ${total}\n0000000000 65535 f \n${offsets
      .slice(1)
      .map((o) => `${String(o).padStart(10, '0')} 00000 n \n`)
      .join('')}trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  );
  return new Blob(parts, { type: 'application/pdf' });
}

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  // Safari reads the file after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
