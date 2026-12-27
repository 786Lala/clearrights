import type { DocumentDomain } from '../types/analysis';

export interface SampleDocument {
  id: string;
  domain: DocumentDomain;
  badge: string;
  title: string;
  subtitle: string;
  highlightStat: string;
  imageSampleUrl?: string;
  text: string;
}

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: 'sample-medical-er',
    domain: 'medical',
    badge: 'Medical Bill',
    title: 'Emergency Room Statement ($4,820)',
    subtitle: 'St. Jude Regional Medical Center — 4 billing anomalies & $2,385 disputable',
    highlightStat: '$2,385 disputable',
    imageSampleUrl: './samples/sample-medical-bill.png',
    text: `ST. JUDE REGIONAL MEDICAL CENTER (501(c)(3) Nonprofit Hospital)
PATIENT BILLING STATEMENT — EMERGENCY DEPARTMENT VISIT
Statement Date: December 14, 2026 | Service Date: November 28, 2026
Patient: Elena Morales | DOB: 04/19/1988 | SSN: 482-73-9104
Account #: SJ-88492014 | Phone: (512) 555-0194 | Email: elena.morales@example.com
Insurance Plan: BlueCross Community PPO (In-Network Facility)

ITEMIZED SUMMARY OF HOSPITAL & PHYSICIAN CHARGES:
1. CPT 99285 — Emergency Dept Visit, High Severity Evaluation (11/28/2026): $1,240.00
2. CPT 99285 — Emergency Dept Visit, High Severity Evaluation (11/28/2026): $640.00
3. CPT 80053 — Comprehensive Metabolic Panel Blood Chemistry Lab (11/28/2026): $215.00
4. CPT 80048 — Basic Metabolic Panel Blood Chemistry Lab (11/28/2026): $145.00
5. CPT 00740 — Out-of-Network Anesthesiology Services (Apex Anesthesia Group — Non-Participating Provider Balance Bill not covered by in-network insurance): $1,180.00
6. Hospital Outpatient Clinic Facility Fee — General Room Overhead Administrative Surcharge (no itemization provided): $420.00
7. Diagnostic Chest X-Ray 2 Views (CPT 71046 — Insurance Adjusted Patient Coinsurance): $980.00

TOTAL PATIENT BALANCE DUE: $4,820.00

IMPORTANT PAYMENT & COLLECTIONS NOTICE:
Payment in full is required immediately. Any unpaid balance remaining after 14 days from the date of this statement will automatically be transferred to Meridian Recovery Solutions, a third-party debt collections agency, and reported to national credit bureaus.

FINANCIAL ASSISTANCE DISCLOSURE:
As a tax-exempt nonprofit hospital, St. Jude Regional Medical Center maintains a Financial Assistance Policy (Charity Care program under IRS Section 501(r)) offering free or sliding-scale discounted care for qualifying households based on Federal Poverty Guidelines. Contact Billing Services at (512) 555-0100 to request an application.`,
  },
  {
    id: 'sample-lease-notice',
    domain: 'lease',
    badge: 'Lease & Eviction',
    title: 'Residential Lease & 3-Day Notice',
    subtitle: 'Oakridge Properties LLC — 5 unlawful clauses & defective lockout threat',
    highlightStat: '5 unlawful clauses',
    text: `OAKRIDGE PROPERTIES LLC — RESIDENTIAL LEASE ADDENDUM & NOTICE
Property Address: 412 Maple Street, Apt 3B | Lease Account #: OAK-2026-309
Tenant: Marcus Vance | Phone: (312) 555-0148 | Email: m.vance.home@example.com
Monthly Rent: $1,800.00 | Security Deposit Held: $1,800.00 | Date: December 18, 2026

SECTION 4 — CONDITION OF PREMISES & REPAIRS:
Tenant accepts the premises strictly as-is and irrevocably waives all claims against Landlord for repairs, heating failures, plumbing leaks, mold remediation, or any alleged breach of habitability throughout the tenancy.

SECTION 7 — LANDLORD RIGHT OF ACCESS:
Landlord, property managers, or maintenance contractors may enter the apartment at any time, day or night, without prior notice or tenant consent for inspections, prospective showings, or general upkeep.

SECTION 9 — SECURITY DEPOSIT FORFEITURE:
The $1,800.00 security deposit paid by Tenant is hereby designated automatically non-refundable and forfeited in full upon move-out to cover routine repainting, carpet cleaning, and normal wear and tear.

SECTION 11 — LATE RENT PENALTY & LEGAL COSTS:
Rent not received by 5:00 PM on the 1st of the month incurs an immediate punitive late fee penalty of 18% ($324.00) with no grace period plus $25.00 per day compounding. In any dispute or legal proceeding, Tenant agrees to pay all of Landlord's attorney fees and court costs regardless of outcome or who prevails.

ATTACHED 3-DAY NOTICE TO QUIT:
Because a partial rent dispute remains unresolved, you are hereby served a 3-day notice to quit and must vacate immediately within 3 days. If keys are not surrendered within 72 hours, Landlord reserves the right to change the locks and shut off utilities without a court eviction hearing.`,
  },
  {
    id: 'sample-civic-medicaid',
    domain: 'civic',
    badge: 'Benefits Denial',
    title: 'Medicaid Termination & Appeal Notice',
    subtitle: 'State Dept. of Human Services — Boilerplate denial & urgent 10-day aid window',
    highlightStat: '10-day aid deadline',
    text: `STATE DEPARTMENT OF HUMAN SERVICES — DIVISION OF MEDICAL ASSISTANCE
NOTICE OF ADVERSE BENEFIT DETERMINATION & COVERAGE TERMINATION
Notice Date: December 20, 2026 | Effective Termination Date: January 1, 2027
Beneficiary: Priya Nair | DOB: 09/03/1979 | Case #: DHS-9047218
Phone: (614) 555-0172 | Email: priya.nair@example.com

DETERMINATION SUMMARY:
Following periodic eligibility and utilization review, your ongoing Medicaid coverage and prescribed physical therapy authorization have been DENIED and scheduled for termination effective January 1, 2027.

REASON FOR ADVERSE ACTION:
Your requested services and continued eligibility were determined to be not medically necessary and do not meet criteria under general program guidelines. No individualized clinical review notes or specific policy citations are attached to this automated letter.

VERIFICATION REQUIREMENT:
Additionally, failure to submit original notarized employer letters and duplicate income verification statements within 10 days will result in automatic case closure, even if prior pay stubs were submitted through the online portal.

YOUR ADMINISTRATIVE APPEAL & FAIR HEARING RIGHTS:
You have the right to request an Administrative Fair Hearing appeal within 30 calendar days from the mailing date of this notice, or you will forfeit your right to contest this termination.
CONTINUATION OF BENEFITS NOTICE: If you submit your Fair Hearing request in writing before the effective termination date (or within 10 days of this notice), your current Medicaid coverage must continue uninterrupted ("Aid Paid Pending") while your appeal is reviewed.`,
  },
];
