import { describe, expect, it } from 'vitest';
import {
  calculateReadingGrade,
  detectCptBillingAnomalies,
  extractDeadlineDays,
  extractLargestDollarAmount,
} from '../knowledgeBase';
import { segmentIntoClauses } from '../documentParser';
import { SAMPLE_DOCUMENTS } from '../../data/sampleDocuments';

describe('knowledgeBase billing & text helpers', () => {
  it('detects duplicate CPT 99285 and unbundled CMP 80053 + BMP 80048 in sample medical bill', () => {
    const medicalSample = SAMPLE_DOCUMENTS.find((d) => d.id === 'sample-medical-er')!;
    const clauses = segmentIntoClauses(medicalSample.text);

    const audit = detectCptBillingAnomalies(clauses);
    expect(audit.duplicates).toHaveLength(1);
    expect(audit.duplicates[0].code).toBe('99285');
    expect(audit.duplicates[0].amountUsd).toBe(640);

    expect(audit.unbundledPair).toBeDefined();
    expect(audit.unbundledPair?.amountUsd).toBe(145);
  });

  it('extracts largest dollar figure cleanly from formatted text', () => {
    expect(extractLargestDollarAmount('Balance due: $4,820.00 (copay $50)')).toBe(4820);
    expect(extractLargestDollarAmount('No currency listed here')).toBeUndefined();
  });

  it('extracts numeric and word-form deadlines accurately', () => {
    expect(extractDeadlineDays('Must pay within 14 days from statement date')?.days).toBe(14);
    expect(extractDeadlineDays('Served a three-day notice to quit')?.days).toBe(3);
    expect(extractDeadlineDays('Request Fair Hearing within 30 calendar days')?.days).toBe(30);
  });

  it('computes higher Flesch-Kincaid grade for dense legalese than plain English', () => {
    const legalese =
      'Notwithstanding the aforementioned contractual indemnification obligations, beneficiary determinations regarding administrative utilization noncompliance shall constitute an irrevocable forfeiture of statutory appellate jurisdiction.';
    const plain =
      'You have 30 days to appeal this letter. Send a short note to keep your care active. Keep a copy for your records.';
    expect(calculateReadingGrade(legalese)).toBeGreaterThan(calculateReadingGrade(plain) + 4);
  });

  it('segments clauses with exact character offsets matching rawText', () => {
    const lease = SAMPLE_DOCUMENTS.find((d) => d.id === 'sample-lease-notice')!;
    const clauses = segmentIntoClauses(lease.text);
    expect(clauses.length).toBeGreaterThan(8);
    for (const clause of clauses) {
      expect(lease.text.slice(clause.start, clause.end)).toBe(clause.text);
    }
  });
});
