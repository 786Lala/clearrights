import type {
  ActionStep,
  DetectedFlag,
  DocumentDomain,
  DocumentMetadata,
} from '../types/analysis';

export function extractDocumentMetadata(rawText: string, domain: DocumentDomain): DocumentMetadata {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const firstOrg = lines[0]?.replace(/\s*\(.*/, '').trim() || (
    domain === 'medical'
      ? 'Hospital Patient Billing Department'
      : domain === 'lease'
        ? 'Property Management Office'
        : 'Department of Human Services — Appeals Unit'
  );

  const accountMatch = rawText.match(
    /\b(?:Account|Acct|Case|Lease Account|Member ID)\s*(?:#|No\.?)?\s*:?\s*([A-Z0-9-]{4,20})/i
  );
  const dateMatch = rawText.match(
    /\b(?:Statement Date|Notice Date|Date)\s*:?\s*([A-Z][a-z]+\s+\d{1,2},\s*\d{4}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/i
  );
  const nameMatch = rawText.match(/\b(?:Patient|Tenant|Beneficiary)\s*:\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})/);
  const totalMatch = rawText.match(
    /(?:TOTAL\s+(?:PATIENT\s+)?BALANCE\s+DUE|Total\s+Due|Monthly\s+Rent)\s*:?\s*\$\s?([\d,]+(?:\.\d{2})?)/i
  );

  return {
    recipientOrg: firstOrg,
    accountOrCaseId: accountMatch?.[1] ?? 'PENDING-REFERENCE',
    documentDate: dateMatch?.[1] ?? new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
    totalBilledUsd: totalMatch ? Number(totalMatch[1].replace(/,/g, '')) : undefined,
    senderName: nameMatch?.[1] ?? '[Your Full Name]',
    senderAddress: '[Your Mailing Address, City, State ZIP]',
  };
}

export function buildDisputeLetter(
  domain: DocumentDomain,
  flags: DetectedFlag[],
  metadata: DocumentMetadata
): string {
  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const selectedFlags = flags.filter((f) => f.includedInLetter);
  const totalDisputed = selectedFlags.reduce((sum, f) => sum + (f.estimatedImpactUsd ?? 0), 0);

  const subjectByDomain: Record<DocumentDomain, string> = {
    medical: `FORMAL BILLING DISPUTE, REQUEST FOR ITEMIZED UB-04 AUDIT & COLLECTIONS HOLD — Account #${metadata.accountOrCaseId}`,
    lease: `WRITTEN NOTICE OF UNENFORCEABLE LEASE PROVISIONS & TENANT STATUTORY RIGHTS — Ref #${metadata.accountOrCaseId}`,
    civic: `TIMELY REQUEST FOR ADMINISTRATIVE FAIR HEARING & AID PAID PENDING — Case #${metadata.accountOrCaseId}`,
  };

  const openingByDomain: Record<DocumentDomain, string> = {
    medical: `I am writing to formally dispute charges on the billing statement dated ${metadata.documentDate} for Account #${metadata.accountOrCaseId}${metadata.totalBilledUsd ? ` (stated balance: $${metadata.totalBilledUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })})` : ''}. After auditing the itemized charges against federal billing and coding protections, I am contesting ${selectedFlags.length} specific item(s)${totalDisputed > 0 ? ` totaling approximately $${totalDisputed.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : ''}:`,
    lease: `I am providing formal written notice regarding the lease terms and attached notice dated ${metadata.documentDate} (Account/Reference #${metadata.accountOrCaseId}). Please be advised that ${selectedFlags.length} provision(s) in this document conflict with mandatory residential landlord-tenant protections:`,
    civic: `I am submitting this written notice to formally contest the adverse determination dated ${metadata.documentDate} for Case #${metadata.accountOrCaseId}. Please register this letter as my timely request for an Administrative Fair Hearing and address the ${selectedFlags.length} procedural and legal issue(s) identified below:`,
  };

  const bodyItems =
    selectedFlags.length > 0
      ? selectedFlags
          .map((flag, idx) => {
            const impactLine = flag.estimatedImpactUsd
              ? ` (Disputed Amount: $${flag.estimatedImpactUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })})`
              : '';
            return `${idx + 1}. ${flag.title}${impactLine}\n   Quoted Document Text: "${flag.quotedText.slice(0, 180)}${flag.quotedText.length > 180 ? '...' : ''}"\n   Legal / Policy Basis: ${flag.statutoryCitation}\n   Position: ${flag.letterParagraph}`;
          })
          .join('\n\n')
      : '1. Please provide full written itemization and statutory policy documentation supporting the action described in your notice.';

  const closingByDomain: Record<DocumentDomain, string> = {
    medical: `REQUESTED RESOLUTION:\n• Place an immediate written hold on all billing escalation, collections referral, and credit bureau reporting while this dispute is under review.\n• Provide a fully itemized UB-04 statement with CPT/HCPCS codes and modifiers.\n• Issue a corrected statement removing the disputed overcharges and forward your IRS § 501(r) Financial Assistance Policy application.\n\nPlease respond in writing within 30 days.`,
    lease: `REQUESTED RESOLUTION:\n• Confirm in writing that the unenforceable clauses listed above will not be enforced and provide a compliant addendum reflecting statutory notice, habitability, and deposit-return rules.\n• Cease any threat of self-help lockout or utility shutoff and direct all legal notices exclusively through lawful written channels.\n\nPlease provide written confirmation within 10 business days.`,
    civic: `REQUESTED RESOLUTION:\n• Confirm receipt of my Fair Hearing request in writing and schedule a hearing date.\n• Maintain my existing benefits uninterrupted ("Aid Paid Pending") pursuant to 42 CFR § 431.230 until a final written decision is issued.\n• Provide my complete case file and the exact policy or clinical criteria relied upon at least 5 business days before the hearing.`,
  };

  return `${today}

TO:
${metadata.recipientOrg}
Billing / Legal Compliance & Appeals Department

FROM:
${metadata.senderName}
${metadata.senderAddress}

RE: ${subjectByDomain[domain]}

Dear Sir or Madam,

${openingByDomain[domain]}

${bodyItems}

${closingByDomain[domain]}

Sincerely,

______________________________
${metadata.senderName}
Account / Case Reference: ${metadata.accountOrCaseId}
Sent via Certified Mail / Written Portal Record (Retain Copy)`;
}

export function generateIcsCalendarFile(
  title: string,
  description: string,
  daysFromNow: number
): string {
  const now = new Date();
  const target = new Date(now.getTime() + Math.max(1, daysFromNow - 1) * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const formatDate = (d: Date) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T090000Z`;
  const formatEnd = (d: Date) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T100000Z`;

  const cleanDesc = description.replace(/\r?\n/g, '\\n').replace(/,/g, '\\,');
  const uid = `clearrights-${Date.now()}@clearrights.local`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ClearRights//On-Device AI Defender//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatDate(now)}`,
    `DTSTART:${formatDate(target)}`,
    `DTEND:${formatEnd(target)}`,
    `SUMMARY:ClearRights Deadline: ${title}`,
    `DESCRIPTION:${cleanDesc}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function buildActionPlan(domain: DocumentDomain, flags: DetectedFlag[]): ActionStep[] {
  const steps: ActionStep[] = [];
  const seenTitles = new Set<string>();

  // Priority-sorted flag-derived actions
  const sortedFlags = [...flags].sort((a, b) => {
    const sevOrder = { critical: 0, caution: 1, protected: 2 };
    return sevOrder[a.severity] - sevOrder[b.severity];
  });

  for (const flag of sortedFlags) {
    if (seenTitles.has(flag.recommendedAction)) continue;
    seenTitles.add(flag.recommendedAction);
    steps.push({
      id: `action-${flag.id}`,
      order: steps.length + 1,
      title: flag.title,
      detail: flag.recommendedAction,
      priority: flag.severity === 'critical' ? 'immediate' : flag.severity === 'caution' ? 'soon' : 'optional',
      deadlineDays: flag.deadlineDays,
      statutoryCitation: flag.statutoryCitation,
      completed: false,
    });
  }

  // Always end with documented written submission step
  const finalStepByDomain: Record<DocumentDomain, { title: string; detail: string }> = {
    medical: {
      title: 'Send Written Dispute & Keep Delivery Proof',
      detail:
        'Open the Dispute Letter tab, verify your name and account number, and send via certified mail or the hospital patient portal (screenshot the confirmation timestamp).',
    },
    lease: {
      title: 'Deliver Written Notice & Contact Local Legal Aid',
      detail:
        'Send your written objection via email and certified mail so there is a dated paper trail. If an eviction notice is attached, contact your local Legal Aid hotline immediately.',
    },
    civic: {
      title: 'Submit Fair Hearing Request Before Effective Date',
      detail:
        'Deliver your written Fair Hearing & Aid-Paid-Pending letter via online portal, fax, or certified mail today and keep the timestamped receipt.',
    },
  };

  steps.push({
    id: 'action-submit-written',
    order: steps.length + 1,
    title: finalStepByDomain[domain].title,
    detail: finalStepByDomain[domain].detail,
    priority: 'immediate',
    completed: false,
  });

  return steps;
}
