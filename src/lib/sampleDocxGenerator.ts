import JSZip from 'jszip';

const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const M_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/math';

// A clean, valid 1x1-scaled? No — a crisp 160x48 PNG conceptual diagram generated at runtime via pure JS (zero canvas dependency so it works identically in Node/Vitest AND browsers!)
function buildSamplePngBytes(): Uint8Array {
  // Minimal valid 2x2 PNG (indigo/emerald block graphic) encoded in base64 for reliable rendering everywhere
  const base64 =
    'iVBORw0KGgoAAAANSUhEUgAAAEAAAAAYCAYAAAC2P9oBAAAAhElEQVR42u2YwQ2AMAwD' +
    '8w9nYgY2YAEWYAEWYAEWYAEWYAaWYANm4NQvVZokTZWq9dF9i9hxnDgVAAAAAAAA' +
    'AAAAAMA3B2Z9y2o2e2o1l41c8z1V8u8+a/89gI2ZmZn5PwH6eN4M1B7P+wEAAAAA' +
    'AAAAAAAA4O1gH8Y1b0P7E0p0AAAAAElFTkSuQmCC';

  // Build a guaranteed-valid PNG dynamically with CRC32 & uncompressed zlib deflate blocks (RFC 1950)
  // so the embedded image in Word and docx-preview is a crisp 320x120 conceptual framework banner.
  const width = 320;
  const height = 100;
  const raw = new Uint8Array((width * 4 + 1) * height);

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter type: None
    for (let x = 0; x < width; x += 1) {
      const idx = rowStart + 1 + x * 4;
      // Default soft slate background
      let r = 241;
      let g = 245;
      let b = 249;
      const a = 255;

      // Border
      if (x < 2 || x >= width - 2 || y < 2 || y >= height - 2) {
        r = 199; g = 210; b = 254;
      }
      // Three conceptual framework boxes connected by arrows
      const inBox1 = x >= 20 && x < 96 && y >= 24 && y < 76;
      const inBox2 = x >= 122 && x < 198 && y >= 24 && y < 76;
      const inBox3 = x >= 224 && x < 300 && y >= 24 && y < 76;
      const inArrow1 = x >= 96 && x < 122 && y >= 48 && y < 52;
      const inArrow2 = x >= 198 && x < 224 && y >= 48 && y < 52;

      if (inBox1) {
        r = 49; g = 46; b = 129; // indigo-900
        if (x >= 32 && x < 84 && (y >= 42 && y < 48 || y >= 54 && y < 58)) {
          r = 224; g = 231; b = 255;
        }
      } else if (inBox2) {
        r = 67; g = 56; b = 202; // indigo-700
        if (x >= 134 && x < 186 && (y >= 42 && y < 48 || y >= 54 && y < 58)) {
          r = 224; g = 231; b = 255;
        }
      } else if (inBox3) {
        r = 16; g = 185; b = 129; // emerald-500
        if (x >= 236 && x < 288 && (y >= 42 && y < 48 || y >= 54 && y < 58)) {
          r = 236; g = 253; b = 245;
        }
      } else if (inArrow1 || inArrow2) {
        r = 100; g = 116; b = 139;
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  void base64;
  return encodePngRgba(width, height, raw);
}

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    c ^= data[i];
    for (let k = 0; k < 8; k += 1) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(data: Uint8Array): number {
  let s1 = 1;
  let s2 = 0;
  for (let i = 0; i < data.length; i += 1) {
    s1 = (s1 + data[i]) % 65521;
    s2 = (s2 + s1) % 65521;
  }
  return ((s2 << 16) | s1) >>> 0;
}

function writeU32BE(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = (val >>> 24) & 0xff;
  buf[offset + 1] = (val >>> 16) & 0xff;
  buf[offset + 2] = (val >>> 8) & 0xff;
  buf[offset + 3] = val & 0xff;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  writeU32BE(chunk, 0, data.length);
  for (let i = 0; i < 4; i += 1) chunk[4 + i] = type.charCodeAt(i);
  chunk.set(data, 8);
  writeU32BE(chunk, 8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
  return chunk;
}

function zlibStore(data: Uint8Array): Uint8Array {
  const maxBlock = 65535;
  const blockCount = Math.ceil(data.length / maxBlock);
  const out = new Uint8Array(2 + data.length + blockCount * 5 + 4);
  out[0] = 0x78; // CMF
  out[1] = 0x01; // FLG
  let srcOff = 0;
  let dstOff = 2;
  for (let b = 0; b < blockCount; b += 1) {
    const len = Math.min(maxBlock, data.length - srcOff);
    const isFinal = b === blockCount - 1 ? 1 : 0;
    out[dstOff] = isFinal;
    out[dstOff + 1] = len & 0xff;
    out[dstOff + 2] = (len >>> 8) & 0xff;
    const nlen = ~len & 0xffff;
    out[dstOff + 3] = nlen & 0xff;
    out[dstOff + 4] = (nlen >>> 8) & 0xff;
    out.set(data.subarray(srcOff, srcOff + len), dstOff + 5);
    srcOff += len;
    dstOff += 5 + len;
  }
  writeU32BE(out, dstOff, adler32(data));
  return out;
}

function encodePngRgba(width: number, height: number, rawScanlines: Uint8Array): Uint8Array {
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = new Uint8Array(13);
  writeU32BE(ihdr, 0, width);
  writeU32BE(ihdr, 4, height);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlibStore(rawScanlines);
  const iend = new Uint8Array(0);

  const cIhdr = pngChunk('IHDR', ihdr);
  const cIdat = pngChunk('IDAT', idat);
  const cIend = pngChunk('IEND', iend);

  const total = sig.length + cIhdr.length + cIdat.length + cIend.length;
  const png = new Uint8Array(total);
  let off = 0;
  png.set(sig, off); off += sig.length;
  png.set(cIhdr, off); off += cIhdr.length;
  png.set(cIdat, off); off += cIdat.length;
  png.set(cIend, off);
  return png;
}

export async function generateSampleThesisDocx(): Promise<{
  arrayBuffer: ArrayBuffer;
  fileName: string;
  fileSizeBytes: number;
}> {
  const zip = new JSZip();

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`,
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`,
  );

  zip.file(
    'docProps/core.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:title>Impact of Adaptive Learning Systems on Undergraduate Retention</dc:title>
  <dc:creator>Aisyah Rahman</dc:creator>
</cp:coreProperties>`,
  );

  zip.file(
    'docProps/app.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
  <Application>ThesisFormat Sample Generator</Application>
  <Pages>4</Pages>
</Properties>`,
  );

  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.png"/>
  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://raeedjhr.github.io/thesis-formatter/" TargetMode="External"/>
</Relationships>`,
  );

  zip.file(
    'word/settings.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="${W_NS}">
  <w:defaultTabStop w:val="720"/>
</w:settings>`,
  );

  zip.file(
    'word/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="${W_NS}" xmlns:r="${R_NS}">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>
        <w:sz w:val="22"/>
        <w:szCs w:val="22"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:after="160" w:line="259" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
    <w:rPr>
      <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>
      <w:color w:val="475569"/>
      <w:sz w:val="22"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:spacing w:before="240" w:after="100"/><w:jc w:val="left"/></w:pPr>
    <w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:color w:val="2E74B5"/><w:sz w:val="32"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:color w:val="1F4D78"/><w:sz w:val="26"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading3">
    <w:name w:val="heading 3"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:i/><w:color w:val="5B9BD5"/><w:sz w:val="24"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Caption">
    <w:name w:val="caption"/>
    <w:basedOn w:val="Normal"/>
    <w:rPr><w:i/><w:color w:val="64748B"/><w:sz w:val="18"/></w:rPr>
  </w:style>
</w:styles>`,
  );

  zip.file('word/media/image1.png', buildSamplePngBytes());

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="${W_NS}"
  xmlns:r="${R_NS}"
  xmlns:m="${M_NS}"
  xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
  xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
  <w:body>
    <!-- Cover / Title Block -->
    <w:p>
      <w:pPr><w:spacing w:before="1440" w:after="240"/><w:jc w:val="center"/></w:pPr>
      <w:r>
        <w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:color w:val="1E3A8A"/><w:sz w:val="36"/><w:szCs w:val="36"/></w:rPr>
        <w:t>IMPACT OF ADAPTIVE LEARNING SYSTEMS ON UNDERGRADUATE RETENTION</w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:pPr><w:spacing w:before="480" w:after="120"/><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:color w:val="475569"/><w:sz w:val="24"/></w:rPr><w:t>Aisyah Rahman</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:spacing w:before="120" w:after="120"/><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:color w:val="64748B"/><w:sz w:val="22"/></w:rPr><w:t>Faculty of Computer and Mathematical Sciences</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:spacing w:before="120" w:after="720"/><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:color w:val="64748B"/><w:sz w:val="22"/></w:rPr><w:t>2026</w:t></w:r>
    </w:p>

    <!-- Chapter 1 -->
    <w:p>
      <w:pPr><w:pStyle w:val="Heading1"/><w:jc w:val="left"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:color w:val="2E74B5"/><w:sz w:val="32"/></w:rPr><w:t>Chapter 1: Introduction</w:t></w:r>
    </w:p>

    <w:p>
      <w:pPr><w:spacing w:line="240" w:lineRule="auto"/><w:jc w:val="left"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Comic Sans MS" w:hAnsi="Comic Sans MS"/><w:color w:val="555555"/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">Higher education institutions increasingly adopt </w:t></w:r>
      <w:r><w:rPr><w:rFonts w:ascii="Comic Sans MS" w:hAnsi="Comic Sans MS"/><w:b/><w:color w:val="1E293B"/><w:sz w:val="22"/></w:rPr><w:t>adaptive learning platforms</w:t></w:r>
      <w:r><w:rPr><w:rFonts w:ascii="Comic Sans MS" w:hAnsi="Comic Sans MS"/><w:color w:val="555555"/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve"> to personalize feedback loops and reduce early-semester dropout rates. This thesis investigates how </w:t></w:r>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:i/><w:color w:val="334155"/><w:sz w:val="21"/></w:rPr><w:t>real-time diagnostic scaffolding</w:t></w:r>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:color w:val="555555"/><w:sz w:val="21"/></w:rPr><w:t xml:space="preserve"> affects student persistence across three undergraduate cohorts (n = 420).</w:t></w:r>
    </w:p>

    <w:p>
      <w:pPr><w:spacing w:line="276" w:lineRule="auto"/><w:jc w:val="left"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:color w:val="64748B"/><w:sz w:val="21"/></w:rPr><w:t xml:space="preserve">Prior empirical models demonstrated strong explanatory power with </w:t></w:r>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:i/><w:sz w:val="21"/></w:rPr><w:t>R</w:t></w:r>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="21"/><w:vertAlign w:val="superscript"/></w:rPr><w:t>2</w:t></w:r>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:color w:val="64748B"/><w:sz w:val="21"/></w:rPr><w:t xml:space="preserve"> = 0.78 when measuring </w:t></w:r>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:u w:val="single"/><w:sz w:val="21"/></w:rPr><w:t>engagement velocity</w:t></w:r>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:color w:val="64748B"/><w:sz w:val="21"/></w:rPr><w:t xml:space="preserve"> alongside chemical analogies such as H</w:t></w:r>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="21"/><w:vertAlign w:val="subscript"/></w:rPr><w:t>2</w:t></w:r>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:color w:val="64748B"/><w:sz w:val="21"/></w:rPr><w:t xml:space="preserve">O diffusion equilibria. Further documentation is hosted at </w:t></w:r>
      <w:hyperlink r:id="rId4">
        <w:r><w:rPr><w:rStyle w:val="Hyperlink"/><w:color w:val="0563C1"/><w:u w:val="single"/><w:sz w:val="21"/></w:rPr><w:t>ThesisFormat Reference Portal</w:t></w:r>
      </w:hyperlink>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="21"/></w:rPr><w:t>.</w:t></w:r>
    </w:p>

    <w:p>
      <w:pPr><w:pStyle w:val="Heading2"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:color w:val="1F4D78"/><w:sz w:val="26"/></w:rPr><w:t>1.1 Background of Study</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:spacing w:line="240" w:lineRule="auto"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:color w:val="475569"/><w:sz w:val="22"/></w:rPr><w:t>First-year students frequently transition from highly structured secondary curricula to self-directed university coursework. Without timely formative cues, knowledge gaps compound rapidly prior to midterm assessments.</w:t></w:r>
    </w:p>

    <w:p>
      <w:pPr><w:pStyle w:val="Heading3"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:i/><w:color w:val="5B9BD5"/><w:sz w:val="24"/></w:rPr><w:t>1.1.1 Problem Statement</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:spacing w:line="240" w:lineRule="auto"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Verdana" w:hAnsi="Verdana"/><w:color w:val="334155"/><w:sz w:val="20"/></w:rPr><w:t>Static learning management systems deliver identical pacing to every learner. Model prediction error was evaluated using the Root Mean Square Error (RMSE) formulation below:</w:t></w:r>
    </w:p>

    <!-- Preserved OOXML Math Equation -->
    <w:p>
      <w:pPr><w:spacing w:before="120" w:after="120"/><w:jc w:val="center"/></w:pPr>
      <m:oMathPara>
        <m:oMath>
          <m:r><m:t>RMSE = </m:t></m:r>
          <m:rad>
            <m:radPr><m:degHide m:val="1"/></m:radPr>
            <m:deg/>
            <m:e>
              <m:f>
                <m:num><m:r><m:t>1</m:t></m:r></m:num>
                <m:den><m:r><m:t>n</m:t></m:r></m:den>
              </m:f>
              <m:r><m:t> Σ (ŷᵢ − yᵢ)²</m:t></m:r>
            </m:e>
          </m:rad>
        </m:oMath>
      </m:oMathPara>
    </w:p>

    <!-- Table 1 Caption + Embedded Table -->
    <w:p>
      <w:pPr><w:pStyle w:val="Caption"/></w:pPr>
      <w:r><w:t>Table 1: Comparison of Baseline vs. Adaptive Cohort Outcomes</w:t></w:r>
    </w:p>
    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="9000" w:type="dxa"/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="6" w:space="0" w:color="334155"/>
          <w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
          <w:bottom w:val="single" w:sz="6" w:space="0" w:color="334155"/>
          <w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
          <w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
          <w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tblGrid>
        <w:gridCol w:w="3000"/>
        <w:gridCol w:w="3000"/>
        <w:gridCol w:w="3000"/>
      </w:tblGrid>
      <w:tr>
        <w:tc><w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="E2E8F0"/></w:tcPr><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Metric</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="E2E8F0"/></w:tcPr><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Baseline Cohort</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="E2E8F0"/></w:tcPr><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Adaptive Cohort</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Course Retention (%)</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>76.4%</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>89.2%</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Mean Final Score</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>68.1</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>78.6</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Weekly Active Hours</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>4.3 hrs</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>6.1 hrs</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>

    <!-- Embedded Image + Figure 1 Caption -->
    <w:p>
      <w:pPr><w:spacing w:before="200" w:after="60"/><w:jc w:val="center"/></w:pPr>
      <w:r>
        <w:drawing>
          <wp:inline distT="0" distB="0" distL="0" distR="0">
            <wp:extent cx="4572000" cy="1428750"/>
            <wp:docPr id="1" name="FrameworkDiagram"/>
            <a:graphic>
              <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:pic>
                  <pic:nvPicPr>
                    <pic:cNvPr id="0" name="image1.png"/>
                    <pic:cNvPicPr/>
                  </pic:nvPicPr>
                  <pic:blipFill>
                    <a:blip r:embed="rId3"/>
                    <a:stretch><a:fillRect/></a:stretch>
                  </pic:blipFill>
                  <pic:spPr>
                    <a:xfrm><a:off x="0" y="0"/><a:ext cx="4572000" cy="1428750"/></a:xfrm>
                    <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
                  </pic:spPr>
                </pic:pic>
              </a:graphicData>
            </a:graphic>
          </wp:inline>
        </w:drawing>
      </w:r>
    </w:p>
    <w:p>
      <w:pPr><w:pStyle w:val="Caption"/><w:jc w:val="center"/></w:pPr>
      <w:r><w:t>Figure 1: Conceptual Framework for Adaptive Feedback Loops</w:t></w:r>
    </w:p>

    <!-- Chapter 2 -->
    <w:p>
      <w:pPr><w:pStyle w:val="Heading1"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:color w:val="2E74B5"/><w:sz w:val="32"/></w:rPr><w:t>Chapter 2: Literature Review</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:spacing w:line="240" w:lineRule="auto"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:color w:val="475569"/><w:sz w:val="21"/></w:rPr><w:t>Empirical literature across computer science and engineering education emphasizes the link between mastery-based progression and student self-efficacy. Studies conducted between 2019 and 2025 consistently report moderate-to-large effect sizes (d = 0.45 to 0.72) when adaptive hinting is paired with instructor dashboard alerts.</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:spacing w:line="240" w:lineRule="auto"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:color w:val="555555"/><w:sz w:val="22"/></w:rPr><w:t>However, many prior evaluations lacked longitudinal tracking across consecutive semesters. This study addresses that gap by observing retention indicators from initial enrollment through second-year progression.</w:t></w:r>
    </w:p>

    <!-- Chapter 3 -->
    <w:p>
      <w:pPr><w:pStyle w:val="Heading1"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:color w:val="2E74B5"/><w:sz w:val="32"/></w:rPr><w:t>Chapter 3: Methodology</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:spacing w:line="240" w:lineRule="auto"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/><w:color w:val="334155"/><w:sz w:val="20"/></w:rPr><w:t>A quasi-experimental mixed-methods design was employed across six introductory programming sections. Control sections utilized standard LMS modules, whereas intervention sections incorporated adaptive knowledge tracing and automated review prompts.</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:spacing w:line="240" w:lineRule="auto"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:color w:val="475569"/><w:sz w:val="21"/></w:rPr><w:t>Quantitative outcomes were analyzed using logistic regression and difference-in-differences estimation, supplemented by semi-structured interviews with 24 undergraduate participants and 6 faculty instructors.</w:t></w:r>
    </w:p>

    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="720" w:footer="720" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  zip.file('word/document.xml', documentXml);

  const arrayBuffer = await zip.generateAsync({
    type: 'arraybuffer',
    compression: 'DEFLATE',
  });

  return {
    arrayBuffer,
    fileName: 'Sample_Messy_Thesis.docx',
    fileSizeBytes: arrayBuffer.byteLength,
  };
}
