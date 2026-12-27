import type { AnalysisProgress, ClauseSpan } from '../types/analysis';

export interface ParsedDocument {
  title: string;
  rawText: string;
  sourceType: 'text' | 'image-ocr' | 'pdf' | 'sample';
  sourcePreviewUrl?: string;
  ocrUsed: boolean;
  ocrConfidence?: number;
  ocrMs?: number;
}

export function segmentIntoClauses(rawText: string): ClauseSpan[] {
  const clauses: ClauseSpan[] = [];
  const lines = rawText.split(/\r?\n/);
  let offset = 0;
  let counter = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineStart = offset;
    // Advance offset past this line and its newline separator
    const newlineLen =
      rawText.slice(lineStart + line.length, lineStart + line.length + 2) === '\r\n' ? 2 : 1;
    offset = lineStart + line.length + newlineLen;

    const trimmed = line.trim();
    if (trimmed.length < 12) continue;

    // For shorter lines (table rows, itemized charges, headings), keep line intact
    if (trimmed.length <= 240) {
      const leadSpaces = line.indexOf(trimmed);
      const start = lineStart + leadSpaces;
      const end = start + trimmed.length;
      counter += 1;
      clauses.push({
        id: `clause-${counter}`,
        text: trimmed,
        start,
        end,
        lineNumber: i + 1,
      });
      continue;
    }

    // For longer paragraphs, split by sentence boundaries (avoid splitting inside decimals like $324.00 or citations like 42 U.S.C.)
    const sentenceRegex = /(?:[^.!?]|(?:\.(?=\S)))+(?:[.!?]+(?=\s|$)|$)/g;
    let match: RegExpExecArray | null;
    while ((match = sentenceRegex.exec(line)) !== null) {
      const segRaw = match[0];
      const segTrim = segRaw.trim();
      if (segTrim.length < 14) continue;
      const innerOffset = segRaw.indexOf(segTrim);
      const start = lineStart + match.index + innerOffset;
      const end = start + segTrim.length;
      counter += 1;
      clauses.push({
        id: `clause-${counter}`,
        text: segTrim,
        start,
        end,
        lineNumber: i + 1,
      });
    }
  }

  return clauses;
}

async function runImageOcr(
  imageSource: string | Blob,
  onProgress?: (p: AnalysisProgress) => void
): Promise<{ text: string; confidence: number; durationMs: number }> {
  const started = performance.now();
  onProgress?.({
    stage: 'ocr',
    message: 'Initializing on-device Tesseract LSTM OCR engine...',
    percent: 12,
  });

  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    logger: (info) => {
      if (info.status === 'recognizing text' && typeof info.progress === 'number') {
        onProgress?.({
          stage: 'ocr',
          message: `Reading scanned document text on-device (${Math.round(info.progress * 100)}%)...`,
          percent: Math.min(42, 15 + Math.round(info.progress * 27)),
        });
      }
    },
  });

  try {
    const result = await worker.recognize(imageSource);
    const durationMs = Math.round(performance.now() - started);
    return {
      text: result.data.text.trim(),
      confidence: Math.round(result.data.confidence),
      durationMs,
    };
  } finally {
    await worker.terminate();
  }
}

async function parsePdfFile(
  file: File,
  onProgress?: (p: AnalysisProgress) => void
): Promise<ParsedDocument> {
  onProgress?.({
    stage: 'parsing',
    message: 'Extracting text layers from PDF on-device...',
    percent: 10,
  });

  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pageTexts: string[] = [];
  let previewDataUrl: string | undefined;

  for (let pageNum = 1; pageNum <= Math.min(pdf.numPages, 8); pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    const strings = textContent.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    pageTexts.push(strings.join(' ').replace(/\s{2,}/g, ' ').trim());

    // Render first page preview for visual reference (and fallback OCR if needed)
    if (pageNum === 1) {
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        await page.render({ canvasContext: ctx, viewport }).promise;
        previewDataUrl = canvas.toDataURL('image/png');
      }
    }
  }

  const combinedText = pageTexts.join('\n\n').trim();
  if (combinedText.length >= 45) {
    return {
      title: file.name.replace(/\.pdf$/i, ''),
      rawText: combinedText,
      sourceType: 'pdf',
      sourcePreviewUrl: previewDataUrl,
      ocrUsed: false,
    };
  }

  // Scanned image-only PDF fallback -> run Tesseract OCR on rendered first page
  if (previewDataUrl) {
    const ocr = await runImageOcr(previewDataUrl, onProgress);
    return {
      title: file.name.replace(/\.pdf$/i, ''),
      rawText: ocr.text,
      sourceType: 'image-ocr',
      sourcePreviewUrl: previewDataUrl,
      ocrUsed: true,
      ocrConfidence: ocr.confidence,
      ocrMs: ocr.durationMs,
    };
  }

  throw new Error('Could not extract readable text from this PDF.');
}

export async function parseUploadedFile(
  file: File,
  onProgress?: (p: AnalysisProgress) => void
): Promise<ParsedDocument> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.txt') || lower.endsWith('.md') || file.type.startsWith('text/')) {
    onProgress?.({ stage: 'parsing', message: 'Reading text document locally...', percent: 15 });
    const rawText = (await file.text()).trim();
    return {
      title: file.name.replace(/\.(txt|md)$/i, ''),
      rawText,
      sourceType: 'text',
      ocrUsed: false,
    };
  }

  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    return parsePdfFile(file, onProgress);
  }

  if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(lower)) {
    const previewUrl = URL.createObjectURL(file);
    const ocr = await runImageOcr(file, onProgress);
    return {
      title: file.name.replace(/\.(png|jpe?g|webp|bmp)$/i, ''),
      rawText: ocr.text,
      sourceType: 'image-ocr',
      sourcePreviewUrl: previewUrl,
      ocrUsed: true,
      ocrConfidence: ocr.confidence,
      ocrMs: ocr.durationMs,
    };
  }

  throw new Error('Unsupported file type. Please upload a PDF, PNG/JPG image, or TXT file.');
}

export async function parseImageUrlWithOcr(
  imageUrl: string,
  title: string,
  onProgress?: (p: AnalysisProgress) => void
): Promise<ParsedDocument> {
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Unable to fetch sample scan (${response.status})`);
  }
  const blob = await response.blob();
  const ocr = await runImageOcr(blob, onProgress);
  return {
    title,
    rawText: ocr.text,
    sourceType: 'image-ocr',
    sourcePreviewUrl: imageUrl,
    ocrUsed: true,
    ocrConfidence: ocr.confidence,
    ocrMs: ocr.durationMs,
  };
}
