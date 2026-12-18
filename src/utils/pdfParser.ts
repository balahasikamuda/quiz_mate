import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ParsedStudyDocument {
  text: string;
  pageCount: number;
  fileName: string;
}

function normalizeExtractedPdfText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/-\n(?=[a-z])/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function extractFallbackAsciiPdfText(buffer: ArrayBuffer): string {
  const decoder = new TextDecoder('latin1');
  const raw = decoder.decode(buffer);
  const literalTextMatches = raw.match(/\(([^()\\]{3,}(?:\\.[^()\\]*)*)\)\s*Tj/g) ?? [];
  if (literalTextMatches.length > 0) {
    const joined = literalTextMatches
      .map((m) => m.replace(/^\(/, '').replace(/\)\s*Tj$/, '').replace(/\\([()\\])/g, '$1'))
      .join(' ');
    if (joined.trim().length >= 20) {
      return normalizeExtractedPdfText(joined);
    }
  }
  const printableChunks = raw.match(/[A-Za-z][A-Za-z0-9\s.,;:()\-/'%]{18,}/g) ?? [];
  const filtered = printableChunks
    .filter((chunk) => !/^(PDF|obj|endobj|stream|endstream|xref|trailer|Type|Font|FlateDecode)/i.test(chunk.trim()))
    .join(' ');
  return normalizeExtractedPdfText(filtered);
}

export async function parseStudyFile(file: File): Promise<ParsedStudyDocument> {
  const ext = file.name.split('.').pop()?.toLowerCase();

  if (ext === 'txt') {
    const text = normalizeExtractedPdfText(await file.text());
    if (!text) {
      throw new Error(`"${file.name}" appears to be empty. Please upload a file with study content.`);
    }
    return {
      text,
      pageCount: 1,
      fileName: file.name,
    };
  }

  if (ext !== 'pdf') {
    throw new Error('Unsupported file format. Please upload a PDF (.pdf) or text (.txt) file.');
  }

  const buffer = await file.arrayBuffer();

  try {
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;
    const pagesText: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      let lastY: number | null = null;
      const lineParts: string[] = [];

      for (const item of textContent.items) {
        if (!('str' in item)) continue;
        const str = item.str;
        const currentY = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && currentY !== null && Math.abs(currentY - lastY) > 4) {
          lineParts.push('\n');
        } else if (lineParts.length > 0 && !lineParts[lineParts.length - 1].endsWith('\n') && str.trim()) {
          lineParts.push(' ');
        }
        lineParts.push(str);
        if (currentY !== null) {
          lastY = currentY;
        }
      }

      const pageText = normalizeExtractedPdfText(lineParts.join(''));
      if (pageText) {
        pagesText.push(pageText);
      }
    }

    const combined = pagesText.join('\n\n').trim();
    if (combined.length >= 20) {
      return {
        text: combined,
        pageCount: pdf.numPages,
        fileName: file.name,
      };
    }

    // Try plain-text PDF literal fallback before reporting scanned image PDF
    const fallbackText = extractFallbackAsciiPdfText(buffer);
    if (fallbackText.length >= 20) {
      return {
        text: fallbackText,
        pageCount: pdf.numPages,
        fileName: file.name,
      };
    }

    throw new Error(
      `No readable text was found inside "${file.name}". Scanned image-only PDFs cannot be read without OCR—please upload a text-based PDF or type/paste Study Notes.`
    );
  } catch (err) {
    const fallbackText = extractFallbackAsciiPdfText(buffer);
    if (fallbackText.length >= 20) {
      return {
        text: fallbackText,
        pageCount: 1,
        fileName: file.name,
      };
    }
    if (err instanceof Error && err.message.includes('No readable text')) {
      throw err;
    }
    throw new Error(
      `Could not extract text from "${file.name}". Please ensure the PDF is not password-protected or paste your Study Notes directly.`
    );
  }
}
