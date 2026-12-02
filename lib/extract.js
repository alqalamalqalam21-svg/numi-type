/*
 * NUMI TYPE — book text extraction (shared by the Electron main process
 * and the node tests). Turns a .txt / .pdf / .docx file buffer into clean
 * plain text, ready for Book Mode page-splitting.
 *
 * Urdu note: extraction is script-agnostic — Urdu (Arabic-script) text in a
 * PDF/DOCX comes back as Unicode text exactly like English. The renderer
 * still runs Urdu-track text through the phonetic normaliser afterwards.
 */
'use strict';

// pdf-parse's package entry runs a debug harness when required directly in
// some environments, so always load the library entry point.
const pdfParse = require('pdf-parse/lib/pdf-parse.js');
const mammoth = require('mammoth');

/** Collapse excessive blank lines / stray whitespace from extracted text. */
function normalizeText(text) {
  return String(text == null ? '' : text)
    .replace(/^\uFEFF/, '')              // strip BOM
    .replace(/\r\n?/g, '\n')             // unify line endings
    .replace(/[ \t]+\n/g, '\n')          // trailing spaces on lines
    .replace(/\n[ \t]+/g, '\n')          // leading spaces on lines
    .replace(/\n{3,}/g, '\n\n')          // 3+ blank lines -> one blank line
    .replace(/[ \t]{2,}/g, ' ')          // runs of spaces/tabs -> one space
    .trim();
}

/**
 * Extract plain text from a file buffer.
 * @param {string} ext  '.txt' | '.pdf' | '.docx' (with or without dot, any case)
 * @param {Buffer} buffer
 * @returns {Promise<string>} normalised plain text
 */
async function extractText(ext, buffer) {
  const e = String(ext || '').toLowerCase().replace(/^\./, '');
  let raw;
  if (e === 'txt') {
    raw = buffer.toString('utf8');
  } else if (e === 'pdf' || e === 'docx') {
    if (e === 'pdf') {
      // IMPORTANT: hand pdf-parse a plain Uint8Array, never a Node Buffer.
      // The pdf.js bundled with pdf-parse mishandles Node Buffers (which
      // are views into a shared 64 KB pool): its sub-stream reads use
      // absolute offsets into the backing pool, so small PDFs fail with
      // "bad XRef entry". A fresh Uint8Array parses correctly (verified).
      const u8 = new Uint8Array(buffer.length);
      u8.set(buffer);
      const data = await pdfParse(u8);
      raw = data.text || '';
    } else {
      const result = await mammoth.extractRawText({ buffer });
      raw = result.value || '';
    }
  } else {
    throw new Error('Unsupported file type: .' + e + ' (use .txt, .pdf or .docx)');
  }
  // v1.2 import size guard (AUDIT P2-14): a book whose extracted text is
  // enormous would freeze the app and bloat the data file forever.
  if (raw && raw.length > MAX_TEXT_CHARS) {
    throw new Error('This file has too much text (' + raw.length.toLocaleString('en-US') +
      ' characters). The limit is ' + MAX_TEXT_CHARS.toLocaleString('en-US') +
      ' characters — please split the book into smaller parts and import them one by one.');
  }
  return normalizeText(raw);
}

const MAX_TEXT_CHARS = 5000000;

function extOf(filename) {
  const m = /\.([^.]+)$/.exec(String(filename || ''));
  return m ? m[1].toLowerCase() : '';
}

module.exports = { extractText, normalizeText, extOf, MAX_TEXT_CHARS };
