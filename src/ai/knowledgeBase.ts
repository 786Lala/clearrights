import type { DocumentDomain, RuleDefinition } from '../types/analysis';

export const DOMAIN_PROTOTYPES: Record<DocumentDomain, string> = {
  medical:
    'Hospital emergency room billing statement itemized CPT procedure codes insurance adjustment out of network anesthesiology patient balance due charity care financial assistance.',
  lease:
    'Residential apartment lease agreement monthly rent security deposit landlord entry repairs habitability late fee eviction notice to quit tenant obligations.',
  civic:
    'State department of human services Medicaid SNAP unemployment benefits determination denial notice medical necessity fair hearing appeal deadline continuation of aid.',
};

export const PROTECTION_RULES: RuleDefinition[] = [
  // ===================== MEDICAL BILLING =====================
  {
    id: 'med-no-surprises-oon',
    domain: 'medical',
    severity: 'critical',
    category: 'Balance Billing',
    title: 'Potential Illegal Out-of-Network Balance Bill',
    semanticAnchor:
      'Out-of-network emergency physician anesthesiology radiologist balance billing charge not covered by in-network hospital insurance billed directly to patient.',
    keywords: [
      'out-of-network',
      'out of network',
      'balance bill',
      'anesthesiology',
      'non-participating',
      'nonparticipating',
    ],
    nliHypothesis: 'imposes an unfair financial charge or illegal surprise bill',
    plainExplanation:
      'You received emergency or ancillary care (such as anesthesiology or radiology) from an out-of-network clinician at an in-network hospital. Under federal law, providers cannot balance-bill you above your normal in-network copay or deductible.',
    statutoryCitation: 'Federal No Surprises Act (42 U.S.C. § 300gg-111 / Public Law 116-260)',
    recommendedAction:
      'Dispute the out-of-network charge in writing citing the No Surprises Act and demand reprocessing at your in-network cost-sharing rate.',
    actionPriority: 'immediate',
    letterParagraphTemplate:
      'The billed out-of-network charge appears to violate the federal No Surprises Act (42 U.S.C. § 300gg-111), which prohibits surprise balance billing for emergency services and ancillary out-of-network clinicians at in-network facilities. Please reprocess this line item at my in-network cost-sharing rate and remove the balance-billed amount.',
    isDisputableCharge: true,
  },
  {
    id: 'med-duplicate-cpt',
    domain: 'medical',
    severity: 'critical',
    category: 'Duplicate Charge',
    title: 'Duplicate Procedure Code (CPT) Billing Detected',
    semanticAnchor:
      'Repeated identical emergency department evaluation CPT code 99285 billed twice on the same date of service duplicate medical line item charge.',
    keywords: ['duplicate', '99285', '99284', 'same date', 'billed twice'],
    nliHypothesis: 'imposes an unfair financial charge or duplicate billing error',
    plainExplanation:
      'The exact same medical procedure code appears more than once for the same visit without a distinct modifier (like -59 or -76). Duplicate CPT billing is one of the most common hospital billing errors and should be removed immediately.',
    statutoryCitation: 'CMS National Correct Coding Initiative (NCCI) & False Claims Billing Standards',
    recommendedAction:
      'Request an itemized UB-04 bill with CPT modifiers and instruct billing to void the duplicate entry.',
    actionPriority: 'immediate',
    letterParagraphTemplate:
      'My statement contains duplicate billing for the same CPT procedure code on the same date of service without documentation of separate encounters or distinct NCCI modifiers. Please audit the underlying medical record and remove the duplicate charge.',
    isDisputableCharge: true,
  },
  {
    id: 'med-unbundled-labs',
    domain: 'medical',
    severity: 'critical',
    category: 'Unbundled Lab Billing',
    title: 'Unbundled Lab Panel Overcharge (CMP + BMP Overlap)',
    semanticAnchor:
      'Comprehensive Metabolic Panel CPT 80053 billed separately alongside Basic Metabolic Panel CPT 80048 overlapping blood chemistry lab tests unbundled charges.',
    keywords: ['80053', '80048', 'comprehensive metabolic', 'basic metabolic', 'unbundled'],
    nliHypothesis: 'imposes an unfair financial charge or redundant medical billing',
    plainExplanation:
      'A Comprehensive Metabolic Panel (CPT 80053) already includes all 8 tests inside a Basic Metabolic Panel (CPT 80048). Charging for both from the same blood draw is prohibited unbundling under Medicare NCCI coding rules.',
    statutoryCitation: 'CMS NCCI Procedure-to-Procedure (PTP) Edit Pair (CPT 80053 / 80048)',
    recommendedAction:
      'Demand removal of the overlapping Basic Metabolic Panel (CPT 80048) charge as an NCCI unbundling error.',
    actionPriority: 'immediate',
    letterParagraphTemplate:
      'The statement separately bills a Basic Metabolic Panel (CPT 80048) alongside a Comprehensive Metabolic Panel (CPT 80053) from the same visit. Under CMS NCCI bundling edits, CPT 80048 is wholly encompassed within CPT 80053 and should be removed.',
    isDisputableCharge: true,
  },
  {
    id: 'med-facility-fee',
    domain: 'medical',
    severity: 'caution',
    category: 'Unexplained Fee',
    title: 'Undocumented Hospital Facility / Overhead Fee',
    semanticAnchor:
      'Hospital outpatient clinic facility fee room overhead administrative surcharge billed without itemized breakdown or prior written cost disclosure.',
    keywords: ['facility fee', 'overhead fee', 'hospital fee', 'clinic fee', 'room fee'],
    nliHypothesis: 'imposes an unfair financial charge or hidden administrative fee',
    plainExplanation:
      'Many hospital-owned clinics add a broad "facility fee" on top of the doctor charge without itemizing what clinical supplies or services were provided. Patients frequently get these reduced or waived by asking for itemization and contesting undisclosed overhead.',
    statutoryCitation: 'CMS Hospital Price Transparency Rule (45 CFR Part 180) & State Facility Fee Disclosure Laws',
    recommendedAction:
      'Request an itemized breakdown justifying the facility fee and ask for administrative adjustment if no prior written notice was provided.',
    actionPriority: 'soon',
    letterParagraphTemplate:
      'Please provide an itemized UB-04 breakdown with revenue codes supporting the billed facility fee, along with confirmation that advance written notice of this facility charge was provided prior to care. Absent documented notice and itemization, I request that this fee be waived or reduced.',
    isDisputableCharge: true,
  },
  {
    id: 'med-collections-threat',
    domain: 'medical',
    severity: 'caution',
    category: 'Collections & Deadline',
    title: 'Aggressive Collections Deadline Before 120-Day Protection',
    semanticAnchor:
      'Past due balance will be transferred to third-party debt collections agency credit bureau reporting within 14 days if payment in full is not received immediately.',
    keywords: ['collections', 'credit bureau', 'collection agency', '14 days', '15 days', '30 days'],
    nliHypothesis: 'contains an urgent legal or payment deadline threat',
    plainExplanation:
      'Nonprofit hospitals cannot send accounts to collections or report credit damage for at least 120 days from the first post-discharge bill, and written billing disputes trigger a pause while verified under federal consumer protection rules.',
    statutoryCitation: 'IRS § 501(r)(6) Extraordinary Collection Actions (120-Day Rule) & FDCPA 15 U.S.C. § 1692g',
    recommendedAction:
      'Send your written dispute immediately to place the account on documented hold and block premature collections.',
    actionPriority: 'immediate',
    letterParagraphTemplate:
      'Because this balance is formally disputed and awaiting itemized verification, please place a hold on all billing escalation and refrain from initiating any Extraordinary Collection Actions (ECAs) or credit reporting, consistent with IRS § 501(r)(6) and federal debt-validation standards.',
    isDisputableCharge: false,
  },
  {
    id: 'med-charity-care-501r',
    domain: 'medical',
    severity: 'protected',
    category: 'Financial Assistance Right',
    title: 'Hospital Charity Care / Financial Assistance Eligibility',
    semanticAnchor:
      'Nonprofit tax-exempt hospital financial assistance policy charity care discount sliding scale program for eligible households based on federal poverty guidelines.',
    keywords: ['financial assistance', 'charity care', '501(r)', 'nonprofit', 'assistance policy'],
    nliHypothesis: 'describes a patient legal right or financial assistance program',
    plainExplanation:
      'As a nonprofit hospital, this facility is legally required to offer free or deeply discounted care (Financial Assistance / Charity Care) to qualifying households—even if you have insurance. You have 240 days from the first bill to apply.',
    statutoryCitation: 'Internal Revenue Code § 501(r)(4) & § 501(r)(5) (240-Day Application Window)',
    recommendedAction:
      'Request the plain-language Financial Assistance Policy (FAP) application to screen for a 50%–100% reduction on any remaining legitimate balance.',
    actionPriority: 'soon',
    letterParagraphTemplate:
      'In addition to correcting the billing errors above, please send me your plain-language Financial Assistance Policy (FAP) and application form pursuant to IRS § 501(r)(4), and pause collection activity while my eligibility is evaluated.',
    isDisputableCharge: false,
  },

  // ===================== RESIDENTIAL LEASES & EVICTION =====================
  {
    id: 'lease-habitability-waiver',
    domain: 'lease',
    severity: 'critical',
    category: 'Unlawful Rights Waiver',
    title: 'Unenforceable Waiver of Implied Warranty of Habitability',
    semanticAnchor:
      'Tenant accepts the premises strictly as-is and irrevocably waives all claims against landlord for repairs mold heating plumbing or uninhabitable living conditions.',
    keywords: ['as-is', 'as is', 'waives all', 'habitability', 'repairs', 'landlord shall not be liable'],
    nliHypothesis: 'waives a fundamental tenant or consumer legal right',
    plainExplanation:
      'Landlords cannot make tenants sign away their right to safe, livable housing (working heat, plumbing, locks, freedom from hazardous mold or pests). Blanket "as-is" repair waivers are void as against public policy in virtually every state.',
    statutoryCitation: 'Implied Warranty of Habitability (URLTA § 2.104 & State Residential Tenant Codes)',
    recommendedAction:
      'Object to this waiver in writing before signing—or document maintenance defects with dated photos if already residing in the unit.',
    actionPriority: 'immediate',
    letterParagraphTemplate:
      'The lease provision purporting to waive landlord repair duties and require acceptance of the unit "as-is" is unenforceable under the statutory Implied Warranty of Habitability (URLTA § 2.104 and applicable state residential landlord-tenant law). I request written confirmation that landlord will maintain all essential structural, plumbing, and heating systems.',
  },
  {
    id: 'lease-unlawful-entry',
    domain: 'lease',
    severity: 'critical',
    category: 'Tenant Privacy Violation',
    title: 'Illegal Zero-Notice Landlord Entry Clause',
    semanticAnchor:
      'Landlord or agents may enter the apartment at any time day or night without prior notice or tenant consent for inspections showings or maintenance.',
    keywords: ['without prior notice', 'without notice', 'at any time', 'enter the premises', 'unannounced'],
    nliHypothesis: 'waives a fundamental tenant or consumer legal right',
    plainExplanation:
      'Except for true emergencies (like a fire or burst pipe), residential landlords are legally required to give advance written notice—typically 24 to 48 hours—and enter only during reasonable daytime hours.',
    statutoryCitation: 'Right to Quiet Enjoyment & Statutory Advance Notice of Entry (URLTA § 3.103)',
    recommendedAction:
      'Demand a written lease addendum requiring at least 24–48 hours advance notice for all non-emergency entry.',
    actionPriority: 'immediate',
    letterParagraphTemplate:
      'The clause allowing landlord entry "at any time without prior notice" violates statutory tenant privacy protections and the covenant of quiet enjoyment (URLTA § 3.103). Except in verified emergencies, state law requires reasonable advance notice (typically 24–48 hours) prior to entry.',
  },
  {
    id: 'lease-nonrefundable-deposit',
    domain: 'lease',
    severity: 'critical',
    category: 'Security Deposit Trap',
    title: 'Contradictory Non-Refundable Security Deposit Forfeiture',
    semanticAnchor:
      'Security deposit paid by tenant is automatically non-refundable and forfeited in full upon move-out regardless of unit condition or normal wear and tear.',
    keywords: ['non-refundable', 'nonrefundable', 'security deposit', 'forfeited', 'normal wear and tear'],
    nliHypothesis: 'imposes an unfair financial charge or illegal deposit forfeiture',
    plainExplanation:
      'A "security deposit" is legally held in trust to cover actual unpaid rent or damage beyond normal wear and tear. Labeling a security deposit automatically non-refundable—or deducting for routine wear and tear—violates state deposit statutes.',
    statutoryCitation: 'State Security Deposit Accounting & Normal Wear-and-Tear Statutes (URLTA § 2.101)',
    recommendedAction:
      'Demand written clarification that your security deposit is fully refundable minus itemized damage beyond normal wear and tear, and photograph the unit at move-in/move-out.',
    actionPriority: 'immediate',
    letterParagraphTemplate:
      'Calling the security deposit "non-refundable" and automatically forfeited contradicts statutory security deposit law (URLTA § 2.101), which requires landlords to return deposits within the statutory period (typically 14–30 days) with an itemized receipt for any deductions beyond normal wear and tear.',
    isDisputableCharge: true,
  },
  {
    id: 'lease-punitive-late-fee',
    domain: 'lease',
    severity: 'caution',
    category: 'Excessive Penalty',
    title: 'Potentially Unlawful / Punitive Late Fee Penalty',
    semanticAnchor:
      'Late rent penalty fee of 15 percent or 18 percent or $150 charged immediately after the first day with daily compounding penalties and no grace period.',
    keywords: ['late fee', '18%', '15%', '20%', 'grace period', 'per day', 'penalty'],
    nliHypothesis: 'imposes an unfair financial charge or excessive penalty',
    plainExplanation:
      'Most jurisdictions cap residential late fees at 4%–5% of monthly rent (or a reasonable estimate of actual administrative cost) and require a statutory grace period. Double-digit percentages or steep daily compounding are often void as unenforceable penalties.',
    statutoryCitation: 'State Late Fee Cap Statutes & Common Law Prohibition on Unconscionable Penalties',
    recommendedAction:
      'Challenge the late fee cap and request alignment with your local statutory percentage limit and grace period.',
    actionPriority: 'soon',
    letterParagraphTemplate:
      'The stated late fee penalty substantially exceeds standard reasonable administrative costs and common statutory caps (typically 4%–5% after a grace period). Please confirm that any late charge will be limited to the maximum amount permitted under state residential law.',
    isDisputableCharge: true,
  },
  {
    id: 'lease-defective-eviction-notice',
    domain: 'lease',
    severity: 'critical',
    category: 'Eviction Procedure Defect',
    title: 'Potentially Defective Eviction Notice / Lockout Threat',
    semanticAnchor:
      'Three day notice to quit demanding immediate vacating of apartment changing locks shutting off utilities without court eviction hearing or statutory cure rights.',
    keywords: ['notice to quit', '3-day', 'three-day', 'change the locks', 'shut off utilities', 'vacate immediately', 'self-help'],
    nliHypothesis: 'contains an urgent legal or payment deadline threat',
    plainExplanation:
      'A landlord can NEVER legally lock you out, remove your belongings, or shut off utilities without a court eviction order. Furthermore, eviction notices must strictly follow state timing, delivery, and "right-to-cure" wording—a defective notice can invalidate an eviction filing.',
    statutoryCitation: 'Prohibition on Self-Help Evictions (URLTA § 4.107) & Statutory Notice-to-Quit Due Process',
    recommendedAction:
      'Do NOT move out solely because of an informal threat. Contact local Legal Aid immediately and preserve the exact notice envelope and timestamps.',
    actionPriority: 'immediate',
    letterParagraphTemplate:
      'Any threat to change locks, terminate utilities, or remove property without a court judgment constitutes an illegal self-help eviction (URLTA § 4.107). Furthermore, this notice fails to provide required statutory cure instructions and due-process disclosures. Please direct all further formal communications in writing.',
  },
  {
    id: 'lease-unilateral-attorney-fees',
    domain: 'lease',
    severity: 'caution',
    category: 'One-Sided Legal Risk',
    title: 'One-Sided Attorney Fee Shifting Provision',
    semanticAnchor:
      'Tenant agrees to pay all of landlord attorney fees and court costs regardless of who prevails in any legal dispute or litigation.',
    keywords: ['attorney fees', "attorney's fees", 'legal costs', 'regardless of outcome', 'prevailing party'],
    nliHypothesis: 'waives a fundamental tenant or consumer legal right',
    plainExplanation:
      'Making a tenant pay the landlord’s legal bills even when the tenant wins is illegal in many states (which automatically make attorney-fee clauses reciprocal or bar them in residential leases).',
    statutoryCitation: 'Reciprocal Attorney Fee Statutes & URLTA § 1.403 Prohibited Lease Provisions',
    recommendedAction:
      'Ask to strike this provision or amend it so fees apply only as ordered by a court to the prevailing party.',
    actionPriority: 'optional',
    letterParagraphTemplate:
      'The unilateral attorney-fee clause is barred or rendered reciprocal by residential landlord-tenant protections (URLTA § 1.403). I request removing this provision or limiting costs strictly to court-awarded prevailing-party fees.',
  },

  // ===================== CIVIC / BENEFITS & INSURANCE DENIALS =====================
  {
    id: 'civic-vague-medical-necessity',
    domain: 'civic',
    severity: 'critical',
    category: 'Insufficient Denial Notice',
    title: 'Boilerplate Denial Missing Required Clinical / Legal Criteria',
    semanticAnchor:
      'Coverage or benefit claim is denied as not medically necessary or ineligible without citing specific policy guidelines clinical criteria or individualized evidence reviewed.',
    keywords: ['not medically necessary', 'medically necessary', 'does not meet criteria', 'denied without', 'insufficient documentation', 'terminated'],
    nliHypothesis: 'waives a fundamental tenant or consumer legal right',
    plainExplanation:
      'Both public benefit agencies (under Constitutional Due Process / Goldberg v. Kelly) and health insurers (under ERISA & the ACA) MUST explain the exact factual reason, specific policy rule, and evidence used to deny your coverage. Generic boilerplate denials are legally challengeable.',
    statutoryCitation: 'Due Process Notice Standard (42 CFR § 431.210) & ERISA § 503 / ACA Internal Appeal Rules',
    recommendedAction:
      'Demand the complete claim file, clinical criteria used, and credentials of the reviewer in writing.',
    actionPriority: 'immediate',
    letterParagraphTemplate:
      'This adverse determination fails to specify the individualized factual basis, exact statutory or clinical guideline applied, and evidence reviewed as required by 42 CFR § 431.210 and federal appeal standards. I formally request my complete case file and the exact policy criteria used to make this decision.',
  },
  {
    id: 'civic-urgent-appeal-deadline',
    domain: 'civic',
    severity: 'critical',
    category: 'Strict Appeal Window',
    title: 'Urgent Administrative Fair Hearing / Appeal Deadline',
    semanticAnchor:
      'Right to request a formal administrative fair hearing appeal expires within 10 days or 30 calendar days from the mailing date of this termination notice.',
    keywords: ['fair hearing', 'appeal', '30 days', '30 calendar days', '10 days', 'deadline', 'forfeit your right'],
    nliHypothesis: 'contains an urgent legal or payment deadline threat',
    plainExplanation:
      'Missing an administrative appeal window can permanently close your case—and notice deadlines often count from the *mail date*, not the day you opened the envelope. Filing even a one-paragraph written appeal request preserves your rights.',
    statutoryCitation: 'Medicaid / SNAP Fair Hearing Rights (42 CFR § 431.221 & 7 CFR § 273.15)',
    recommendedAction:
      'File a written Fair Hearing / Appeal request immediately (keep timestamped proof or certified mail receipt) before the deadline passes.',
    actionPriority: 'immediate',
    letterParagraphTemplate:
      'Please accept this letter as my timely formal request for an Administrative Fair Hearing / Internal Appeal contesting the adverse determination dated above. I request written confirmation of my hearing date and all rights during the appeal.',
  },
  {
    id: 'civic-aid-paid-pending',
    domain: 'civic',
    severity: 'protected',
    category: 'Benefit Continuation Right',
    title: 'Right to Keep Benefits Active During Appeal ("Aid Paid Pending")',
    semanticAnchor:
      'Benefits may continue uninterrupted while your appeal is pending if you request a fair hearing prior to the effective termination date or within 10 days.',
    keywords: ['continue', 'aid paid pending', 'effective date', 'termination date', 'benefits will stop', 'discontinue'],
    nliHypothesis: 'describes a patient or resident legal right to continue benefits',
    plainExplanation:
      'If you submit your Fair Hearing request *before* the termination effective date (typically within 10 days of the notice), the agency is legally required to keep your existing Medicaid, SNAP, or cash benefits active while your appeal is decided.',
    statutoryCitation: '42 CFR § 431.230 (Maintaining Services Pending Fair Hearing — "Aid Paid Pending")',
    recommendedAction:
      'Explicitly write "I request Aid Paid Pending / continuation of current benefits during my appeal" on your hearing request right away.',
    actionPriority: 'immediate',
    letterParagraphTemplate:
      'Pursuant to 42 CFR § 431.230 (and equivalent state continuation rules), I expressly request continuation of my current coverage and benefits ("Aid Paid Pending") without interruption until a final Fair Hearing decision is issued.',
  },
  {
    id: 'civic-verification-trap',
    domain: 'civic',
    severity: 'caution',
    category: 'Administrative Barrier',
    title: 'Burdensome / Duplicate Document Verification Request',
    semanticAnchor:
      'Failure to submit original notarized employer letters or duplicate income verification documents within 10 days will result in automatic case closure.',
    keywords: ['verification', 'notarized', 'case closure', 'automatically closed', 'proof of income', '10 days'],
    nliHypothesis: 'imposes an unfair administrative barrier or deadline',
    plainExplanation:
      'Federal rules prohibit public benefit agencies from closing your case when an employer or third party fails to cooperate, or when you already submitted equivalent proof. You have the right to submit reasonable alternative documentation or ask the agency for written assistance.',
    statutoryCitation: '42 CFR § 435.952 & 7 CFR § 273.2(f) (Reasonable Verification & Agency Assistance Duty)',
    recommendedAction:
      'Submit available alternative proof (pay stubs, signed affidavit) and ask the caseworker in writing to assist if a third party is unresponsive.',
    actionPriority: 'soon',
    letterParagraphTemplate:
      'Under 42 CFR § 435.952 and applicable verification guidelines, benefits may not be terminated due to third-party non-cooperation or duplicative document demands. Enclosed/available are reasonable alternative records, and I request written agency assistance if additional third-party verification is required.',
  },
];

// ===================== STRUCTURED BILLING & READING UTILITIES =====================

export interface CptOccurrence {
  code: string;
  clauseId: string;
  lineText: string;
  amountUsd?: number;
}

export function extractDollarAmounts(text: string): number[] {
  const matches = text.match(/\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?|\d+(?:\.\d{2})?)/g);
  if (!matches) return [];
  return matches
    .map((m) => Number(m.replace(/[$,\s]/g, '')))
    .filter((n) => Number.isFinite(n) && n > 0);
}

export function extractLargestDollarAmount(text: string): number | undefined {
  const amounts = extractDollarAmounts(text);
  if (amounts.length === 0) return undefined;
  return Math.max(...amounts);
}

export function extractDeadlineDays(text: string): { days: number; matchText: string } | undefined {
  const patterns: Array<{ regex: RegExp; multiplier: number }> = [
    { regex: /\b(\d{1,3})\s*(?:-|\s)?(?:calendar\s+|business\s+)?days?\b/i, multiplier: 1 },
    { regex: /\b(three|five|seven|ten|fourteen|fifteen|thirty)\s*(?:-|\s)?(?:calendar\s+)?days?\b/i, multiplier: 1 },
    { regex: /\b(\d{1,2})\s*hours?\b/i, multiplier: 1 / 24 },
  ];

  const wordMap: Record<string, number> = {
    three: 3,
    five: 5,
    seven: 7,
    ten: 10,
    fourteen: 14,
    fifteen: 15,
    thirty: 30,
  };

  for (const { regex, multiplier } of patterns) {
    const match = text.match(regex);
    if (match) {
      const raw = match[1].toLowerCase();
      const num = wordMap[raw] ?? Number(raw);
      if (Number.isFinite(num) && num > 0 && num <= 180) {
        return { days: Math.max(1, Math.round(num * multiplier)), matchText: match[0] };
      }
    }
  }
  return undefined;
}

export function detectCptBillingAnomalies(
  clauses: Array<{ id: string; text: string }>
): {
  duplicates: Array<{ code: string; clauseId: string; text: string; amountUsd?: number }>;
  unbundledPair?: { primaryClauseId: string; redundantClauseId: string; text: string; amountUsd?: number };
} {
  const cptRegex = /\b(?:CPT\s*#?:?\s*)?(\d{5})\b/gi;
  const seen = new Map<string, CptOccurrence[]>();

  for (const clause of clauses) {
    // Skip zip codes in address lines
    if (/\b(?:AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)\s+\d{5}\b/.test(clause.text)) {
      continue;
    }
    let m: RegExpExecArray | null;
    cptRegex.lastIndex = 0;
    while ((m = cptRegex.exec(clause.text)) !== null) {
      const code = m[1];
      // Valid medical CPT ranges generally start with 0-9 and appear near medical billing context
      const isLikelyCpt =
        /CPT|HCPCS|\$|panel|level|emergency|anesthes|lab|radiology|visit|metabolic|charge|service/i.test(
          clause.text
        );
      if (!isLikelyCpt) continue;
      const list = seen.get(code) ?? [];
      list.push({
        code,
        clauseId: clause.id,
        lineText: clause.text,
        amountUsd: extractLargestDollarAmount(clause.text),
      });
      seen.set(code, list);
    }
  }

  const duplicates: Array<{ code: string; clauseId: string; text: string; amountUsd?: number }> = [];
  for (const [code, occurrences] of seen.entries()) {
    if (occurrences.length >= 2) {
      // Flag the duplicate second occurrence
      const dup = occurrences[1];
      duplicates.push({
        code,
        clauseId: dup.clauseId,
        text: dup.lineText,
        amountUsd: dup.amountUsd,
      });
    }
  }

  let unbundledPair:
    | { primaryClauseId: string; redundantClauseId: string; text: string; amountUsd?: number }
    | undefined;
  const cmp = seen.get('80053');
  const bmp = seen.get('80048');
  if (cmp && bmp && cmp.length > 0 && bmp.length > 0) {
    unbundledPair = {
      primaryClauseId: cmp[0].clauseId,
      redundantClauseId: bmp[0].clauseId,
      text: bmp[0].lineText,
      amountUsd: bmp[0].amountUsd,
    };
  }

  return { duplicates, unbundledPair };
}

function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 0;
  if (clean.length <= 3) return 1;
  const stripped = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const groups = stripped.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

export function calculateReadingGrade(text: string): number {
  const sentences = text
    .split(/[.!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length >= 3);
  const words = text.match(/[A-Za-z]+/g) ?? [];
  if (words.length < 5 || sentences.length === 0) return 6.0;
  const syllables = words.reduce((acc, w) => acc + countSyllables(w), 0);
  const grade = 0.39 * (words.length / sentences.length) + 11.8 * (syllables / words.length) - 15.59;
  return Math.round(Math.min(18, Math.max(4, grade)) * 10) / 10;
}
