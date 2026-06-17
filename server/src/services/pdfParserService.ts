/**
 * PDF Parser Service
 *
 * TODO: Install pdf-parse or pdfjs-dist and implement real PDF text extraction.
 * Example with pdf-parse:
 *   import pdfParse from 'pdf-parse';
 *   const data = await pdfParse(buffer);
 *   return data.text;
 *
 * For now, this returns a placeholder so the rest of the system can work
 * with uploaded PDFs without crashing.
 */

export async function parsePdf(buffer: Buffer): Promise<string> {
  // TODO: replace with real PDF parsing
  // const pdfParse = require('pdf-parse');
  // const data = await pdfParse(buffer);
  // return data.text;

  return '[PDF uploaded — text extraction not yet implemented. Please also paste the text content in the text area below for AI analysis.]';
}

export function isPdfBuffer(buffer: Buffer): boolean {
  return buffer.slice(0, 4).toString() === '%PDF';
}
