import { describe, expect, it } from 'vitest';
import { detectAndRedactPii } from '../piiRedactor';

describe('detectAndRedactPii', () => {
  it('detects and redacts SSN, account number, phone, email, and DOB with exact offsets', () => {
    const sample =
      'Patient: Elena Morales | DOB: 04/19/1988 | SSN: 482-73-9104\n' +
      'Account #: SJ-88492014 | Phone: (512) 555-0194 | Email: elena.morales@example.com';

    const result = detectAndRedactPii(sample);

    expect(result.entities.length).toBe(5);
    expect(result.entities.map((e) => e.type).sort()).toEqual([
      'account',
      'dob',
      'email',
      'phone',
      'ssn',
    ]);

    expect(result.redactedText).toContain('[REDACTED-SSN]');
    expect(result.redactedText).toContain('[REDACTED-ACCOUNT-ID]');
    expect(result.redactedText).toContain('[REDACTED-PHONE]');
    expect(result.redactedText).toContain('[REDACTED-EMAIL]');
    expect(result.redactedText).toContain('[REDACTED-DOB]');
    expect(result.redactedText).not.toContain('482-73-9104');
    expect(result.redactedText).not.toContain('elena.morales@example.com');

    // Verify exact offsets match original substrings
    for (const entity of result.entities) {
      expect(sample.slice(entity.start, entity.end)).toBe(entity.value);
    }
  });

  it('returns original text unchanged when no PII is present', () => {
    const clean = 'Hospital Outpatient Clinic Facility Fee: $420.00.';
    const result = detectAndRedactPii(clean);
    expect(result.entities).toHaveLength(0);
    expect(result.redactedText).toBe(clean);
  });
});
