import type { PiiEntity, PiiType } from '../types/analysis';

interface PiiPattern {
  type: PiiType;
  label: string;
  maskTag: string;
  regex: RegExp;
}

const PII_PATTERNS: PiiPattern[] = [
  {
    type: 'ssn',
    label: 'Social Security Number',
    maskTag: '[REDACTED-SSN]',
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
  },
  {
    type: 'email',
    label: 'Email Address',
    maskTag: '[REDACTED-EMAIL]',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    type: 'phone',
    label: 'Phone Number',
    maskTag: '[REDACTED-PHONE]',
    regex: /(?:\+1[-.\s]?)?(?:\(\d{3}\)|\b\d{3})[-.\s]\d{3}[-.\s]\d{4}\b/g,
  },
  {
    type: 'dob',
    label: 'Date of Birth',
    maskTag: '[REDACTED-DOB]',
    regex: /\b(?:DOB|Date of Birth)\s*:?\s*(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|[A-Z][a-z]+\s+\d{1,2},\s*\d{4})/gi,
  },
  {
    type: 'account',
    label: 'Account / Case / MRN ID',
    maskTag: '[REDACTED-ACCOUNT-ID]',
    regex: /\b(?:Account|Acct|Patient ID|MRN|Case|Member ID|Policy)\s*(?:#|No\.?|Number)?\s*:?\s*[A-Z0-9-]{5,18}\b/gi,
  },
];

export interface PiiRedactionResult {
  entities: PiiEntity[];
  redactedText: string;
}

export function detectAndRedactPii(rawText: string): PiiRedactionResult {
  const candidates: PiiEntity[] = [];
  let counter = 0;

  for (const pattern of PII_PATTERNS) {
    pattern.regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.regex.exec(rawText)) !== null) {
      const value = match[0];
      const start = match.index;
      const end = start + value.length;
      counter += 1;
      candidates.push({
        id: `pii-${counter}`,
        type: pattern.type,
        label: pattern.label,
        value,
        masked: pattern.maskTag,
        start,
        end,
      });
    }
  }

  // Sort by start offset ascending, longest match first if same start
  candidates.sort((a, b) => a.start - b.start || b.end - a.end);

  // Deduplicate overlapping ranges
  const entities: PiiEntity[] = [];
  let lastEnd = -1;
  for (const item of candidates) {
    if (item.start >= lastEnd) {
      entities.push(item);
      lastEnd = item.end;
    }
  }

  // Build redacted text in a single linear pass
  let redactedText = '';
  let cursor = 0;
  for (const entity of entities) {
    redactedText += rawText.slice(cursor, entity.start) + entity.masked;
    cursor = entity.end;
  }
  redactedText += rawText.slice(cursor);

  return { entities, redactedText };
}
