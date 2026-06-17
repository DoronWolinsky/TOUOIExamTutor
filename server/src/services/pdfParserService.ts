// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require('pdf-parse') as (buf: Buffer) => Promise<{ text: string }>;

export async function parsePdf(buffer: Buffer): Promise<string> {
  const data = await pdfParse(buffer);
  const text = data.text?.trim();
  if (!text) throw new Error('PDF appears to be empty or image-only (no extractable text).');
  return text;
}

export function isPdfBuffer(buffer: Buffer): boolean {
  return buffer.slice(0, 4).toString() === '%PDF';
}
