import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const outDir = path.resolve('public/samples');
fs.mkdirSync(outDir, { recursive: true });

const billHtml = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body {
        margin: 0;
        padding: 44px;
        background: #ffffff;
        color: #111111;
        font-family: Arial, Helvetica, sans-serif;
        width: 1120px;
        box-sizing: border-box;
      }
      .header {
        border-bottom: 3px solid #111111;
        padding-bottom: 16px;
        margin-bottom: 20px;
      }
      .hospital {
        font-size: 26px;
        font-weight: 700;
        letter-spacing: 0.4px;
      }
      .sub {
        font-size: 16px;
        margin-top: 6px;
        font-weight: 600;
      }
      .meta {
        font-size: 15px;
        line-height: 1.65;
        margin-bottom: 20px;
      }
      .section-title {
        font-size: 16px;
        font-weight: 700;
        margin: 20px 0 10px;
        text-transform: uppercase;
        border-bottom: 1px solid #333;
        padding-bottom: 4px;
      }
      .line {
        font-size: 15px;
        line-height: 1.75;
        margin: 6px 0;
      }
      .total {
        margin-top: 18px;
        padding: 12px 16px;
        border: 2px solid #111;
        font-size: 19px;
        font-weight: 700;
      }
      .notice {
        margin-top: 18px;
        font-size: 15px;
        line-height: 1.65;
      }
    </style>
  </head>
  <body>
    <div class="header">
      <div class="hospital">ST. JUDE REGIONAL MEDICAL CENTER (501(c)(3) Nonprofit Hospital)</div>
      <div class="sub">PATIENT BILLING STATEMENT - EMERGENCY DEPARTMENT VISIT</div>
    </div>

    <div class="meta">
      <div>Statement Date: December 14, 2026 | Service Date: November 28, 2026</div>
      <div>Patient: Elena Morales | DOB: 04/19/1988 | SSN: 482-73-9104</div>
      <div>Account #: SJ-88492014 | Phone: (512) 555-0194 | Email: elena.morales@example.com</div>
      <div>Insurance Plan: BlueCross Community PPO (In-Network Facility)</div>
    </div>

    <div class="section-title">Itemized Summary of Hospital and Physician Charges</div>
    <div class="line">1. CPT 99285 - Emergency Dept Visit, High Severity Evaluation (11/28/2026): $1,240.00</div>
    <div class="line">2. CPT 99285 - Emergency Dept Visit, High Severity Evaluation (11/28/2026): $640.00</div>
    <div class="line">3. CPT 80053 - Comprehensive Metabolic Panel Blood Chemistry Lab (11/28/2026): $215.00</div>
    <div class="line">4. CPT 80048 - Basic Metabolic Panel Blood Chemistry Lab (11/28/2026): $145.00</div>
    <div class="line">5. CPT 00740 - Out-of-Network Anesthesiology Services (Apex Anesthesia Group - Non-Participating Provider Balance Bill not covered by in-network insurance): $1,180.00</div>
    <div class="line">6. Hospital Outpatient Clinic Facility Fee - General Room Overhead Administrative Surcharge (no itemization provided): $420.00</div>
    <div class="line">7. Diagnostic Chest X-Ray 2 Views (CPT 71046 - Insurance Adjusted Patient Coinsurance): $980.00</div>

    <div class="total">TOTAL PATIENT BALANCE DUE: $4,820.00</div>

    <div class="section-title">Important Payment and Collections Notice</div>
    <div class="notice">
      Payment in full is required immediately. Any unpaid balance remaining after 14 days from the date of this statement will automatically be transferred to Meridian Recovery Solutions, a third-party debt collections agency, and reported to national credit bureaus.
    </div>

    <div class="section-title">Financial Assistance Disclosure</div>
    <div class="notice">
      As a tax-exempt nonprofit hospital, St. Jude Regional Medical Center maintains a Financial Assistance Policy (Charity Care program under IRS Section 501(r)) offering free or sliding-scale discounted care for qualifying households based on Federal Poverty Guidelines.
    </div>
  </body>
</html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1120, height: 1180 }, deviceScaleFactor: 2 });
await page.setContent(billHtml, { waitUntil: 'load' });
const outPath = path.join(outDir, 'sample-medical-bill.png');
await page.screenshot({ path: outPath, fullPage: true });
await browser.close();
console.log('Generated sample scanned medical bill:', outPath);
