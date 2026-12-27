import { describe, expect, it } from 'vitest';
import {
  buildActionPlan,
  buildDisputeLetter,
  extractDocumentMetadata,
  generateIcsCalendarFile,
} from '../letterGenerator';
import { SAMPLE_DOCUMENTS } from '../../data/sampleDocuments';
import type { DetectedFlag } from '../../types/analysis';

const MOCK_FLAGS: DetectedFlag[] = [
  {
    id: 'flag-1',
    ruleId: 'med-no-surprises-oon',
    domain: 'medical',
    severity: 'critical',
    category: 'Balance Billing',
    title: 'Potential Illegal Out-of-Network Balance Bill',
    clauseId: 'clause-10',
    quotedText: 'CPT 00740 — Out-of-Network Anesthesiology Services: $1,180.00',
    start: 0,
    end: 60,
    plainExplanation: 'Federal law prohibits surprise balance billing.',
    statutoryCitation: 'Federal No Surprises Act (42 U.S.C. § 300gg-111)',
    recommendedAction: 'Dispute the out-of-network charge in writing.',
    letterParagraph: 'Please reprocess this out-of-network anesthesiology charge at my in-network rate.',
    estimatedImpactUsd: 1180,
    semanticScore: 0.89,
    nliScore: 0.91,
    nliLabel: 'unfair financial charge',
    evidenceSources: ['semantic-embedding', 'zero-shot-nli'],
    includedInLetter: true,
  },
  {
    id: 'flag-2',
    ruleId: 'med-facility-fee',
    domain: 'medical',
    severity: 'caution',
    category: 'Unexplained Fee',
    title: 'Undocumented Hospital Facility Fee',
    clauseId: 'clause-11',
    quotedText: 'Hospital Outpatient Clinic Facility Fee: $420.00',
    start: 61,
    end: 109,
    plainExplanation: 'Unexplained overhead surcharge.',
    statutoryCitation: 'CMS Price Transparency Rule (45 CFR Part 180)',
    recommendedAction: 'Request itemized UB-04 breakdown.',
    letterParagraph: 'Please waive the undocumented facility fee.',
    estimatedImpactUsd: 420,
    semanticScore: 0.82,
    nliScore: 0.84,
    nliLabel: 'hidden administrative fee',
    evidenceSources: ['semantic-embedding'],
    includedInLetter: false,
  },
];

describe('letterGenerator & metadata extraction', () => {
  it('extracts recipient, account ID, patient name, and total balance from medical sample', () => {
    const sample = SAMPLE_DOCUMENTS[0];
    const meta = extractDocumentMetadata(sample.text, 'medical');
    expect(meta.recipientOrg).toContain('ST. JUDE REGIONAL MEDICAL CENTER');
    expect(meta.accountOrCaseId).toBe('SJ-88492014');
    expect(meta.senderName).toBe('Elena Morales');
    expect(meta.totalBilledUsd).toBe(4820);
  });

  it('includes checked flags and excludes unchecked flags in formal dispute letter', () => {
    const meta = extractDocumentMetadata(SAMPLE_DOCUMENTS[0].text, 'medical');
    const letter = buildDisputeLetter('medical', MOCK_FLAGS, meta);

    expect(letter).toContain('SJ-88492014');
    expect(letter).toContain('Elena Morales');
    expect(letter).toContain('No Surprises Act');
    expect(letter).toContain('$1,180.00');
    expect(letter).not.toContain('Undocumented Hospital Facility Fee');
  });

  it('builds prioritized action checklist and valid .ics calendar export', () => {
    const actions = buildActionPlan('medical', MOCK_FLAGS);
    expect(actions.length).toBe(3);
    expect(actions[0].priority).toBe('immediate');

    const ics = generateIcsCalendarFile('Collections Hold', 'Send medical bill dispute', 14);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('SUMMARY:ClearRights Deadline: Collections Hold');
    expect(ics).toContain('END:VCALENDAR');
  });
});
