#!/usr/bin/env python3
"""Generate test fixtures with KNOWN English + Urdu text:
  test/fixtures/sample.docx  (zip with word/document.xml)
  test/fixtures/sample.pdf   (hand-built PDF: English via WinAnsi font,
                              Urdu via a font with a ToUnicode CMap)
Run: python3 test/make_fixtures.py
"""
import os
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'fixtures')
os.makedirs(OUT, exist_ok=True)

EN_TEXT = 'Hello NUMI TYPE. The quick brown fox jumps over the lazy dog.'
UR_TEXT = 'سلام دنیا یہ ایک کتاب ہے'  # "salam dunya, yeh aik kitab hai"

# ---------------- DOCX ----------------
CONTENT_TYPES = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'''
RELS = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'''
DOCUMENT = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>%s</w:t></w:r></w:p><w:p><w:r><w:t>%s</w:t></w:r></w:p></w:body></w:document>''' % (EN_TEXT, UR_TEXT)

with zipfile.ZipFile(os.path.join(OUT, 'sample.docx'), 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('[Content_Types].xml', CONTENT_TYPES)
    z.writestr('_rels/.rels', RELS)
    z.writestr('word/document.xml', DOCUMENT)
print('wrote fixtures/sample.docx')

# ---------------- PDF ----------------
# Written with fpdf2: English in a core font, Urdu in the app's embedded
# Noto Nastaliq Urdu TTF (subsetted by fpdf2 with a ToUnicode map).
# NOTE: fpdf2 has no Arabic shaping / bidi, so it stores the Urdu line in
# visual order and extraction returns it reversed. The v1.1 tests account
# for this fixture artifact; PDFs produced by Word/Office (proper bidi)
# extract in normal logical order.
from fpdf import FPDF

FONT = os.path.join(HERE, '..', 'src', 'assets', 'fonts', 'NotoNastaliqUrdu.ttf')
pdf = FPDF()
pdf.add_page()
pdf.add_font('nastaliq', '', FONT)
pdf.set_font('helvetica', size=14)
pdf.cell(0, 12, EN_TEXT, new_x='LMARGIN', new_y='NEXT')
pdf.set_font('nastaliq', size=14)
pdf.cell(0, 20, UR_TEXT, new_x='LMARGIN', new_y='NEXT')
pdf.output(os.path.join(OUT, 'sample.pdf'))
print('wrote fixtures/sample.pdf')
