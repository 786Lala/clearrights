import fs from 'node:fs';
import path from 'node:path';
import { preview } from 'vite';
import { chromium } from 'playwright';

const screenshotsDir = path.resolve('docs/screenshots');
fs.mkdirSync(screenshotsDir, { recursive: true });

const server = await preview({
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
});
const baseUrl = 'http://127.0.0.1:4173/';
const consoleErrors = [];
const outboundNonModelRequests = [];

try {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(err.message));
  page.on('request', (req) => {
    const url = req.url();
    const allowed =
      url.startsWith('http://localhost:4173') ||
      url.startsWith('http://127.0.0.1:4173') ||
      url.startsWith('data:') ||
      url.startsWith('blob:') ||
      url.includes('huggingface.co') ||
      url.includes('hf.co') ||
      url.includes('fonts.googleapis.com') ||
      url.includes('fonts.gstatic.com') ||
      url.includes('cdn.jsdelivr.net') ||
      url.includes('unpkg.com');
    if (!allowed) {
      outboundNonModelRequests.push(`${req.method()} ${url}`);
    }
  });

  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(screenshotsDir, '01-intake-home.png') });
  console.log('Captured 01-intake-home.png');

  // 1. Analyze Medical ER Sample with real on-device Transformers.js models
  await page.getByTestId('load-sample-medical-er').click();
  await page.getByTestId('summary-panel').waitFor({ state: 'visible', timeout: 120000 });
  const metricText = await page.getByTestId('headline-impact-metric').innerText();
  const telemetryText = await page.getByTestId('telemetry-details').innerText();
  console.log('Medical sample metric:', metricText);
  console.log('Telemetry:\n' + telemetryText);

  if (!metricText.includes('$')) {
    throw new Error(`Expected disputable dollar amount on medical bill, got: ${metricText}`);
  }
  if (!telemetryText.includes('0 bytes')) {
    throw new Error(`Expected 0 bytes uploaded telemetry, got: ${telemetryText}`);
  }

  await page.screenshot({ path: path.join(screenshotsDir, '02-medical-summary.png') });
  console.log('Captured 02-medical-summary.png');

  // 2. Inspect Red Flags tab & PII Shield toggle
  await page.getByTestId('tab-flags').click();
  await page.getByTestId('flags-panel').waitFor({ state: 'visible' });
  await page.getByTestId('pii-toggle-btn').click();
  await page.getByTestId('pii-banner').waitFor({ state: 'visible' });
  const docBody = await page.getByTestId('annotated-document-body').innerText();
  if (!docBody.includes('[REDACTED-SSN]')) {
    throw new Error('PII Shield did not mask SSN inline.');
  }
  await page.screenshot({ path: path.join(screenshotsDir, '03-red-flags-pii-shield.png') });
  console.log('Captured 03-red-flags-pii-shield.png');

  // 3. Test Multilingual Arabic RTL switch
  await page.getByTestId('pii-toggle-btn').click(); // turn off PII mask for clean reading
  await page.getByTestId('tab-summary').click();
  await page.getByTestId('language-select').selectOption('ar');
  await page.getByTestId('translation-status-banner').waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="translation-status-banner"]');
    return el && el.textContent && !el.textContent.includes('Translating');
  }, { timeout: 30000 });
  await page.screenshot({ path: path.join(screenshotsDir, '04-multilingual-arabic-rtl.png') });
  console.log('Captured 04-multilingual-arabic-rtl.png');

  // Switch back to English and open Dispute Letter
  await page.getByTestId('language-select').selectOption('en');
  await page.getByTestId('tab-letter').click();
  await page.getByTestId('letter-panel').waitFor({ state: 'visible' });
  const letterValue = await page.getByTestId('letter-textarea').inputValue();
  if (!letterValue.includes('No Surprises Act') || !letterValue.includes('SJ-88492014')) {
    throw new Error('Dispute letter missing expected statutory citation or account ID.');
  }
  await page.screenshot({ path: path.join(screenshotsDir, '05-dispute-letter.png') });
  console.log('Captured 05-dispute-letter.png');

  // 4. Test On-Device Vector RAG Q&A
  await page.getByTestId('tab-summary').click();
  await page.getByTestId('qa-input').fill('Can they send me to collections in 14 days?');
  await page.getByTestId('qa-submit-btn').click();
  await page.getByTestId('qa-history').waitFor({ state: 'visible', timeout: 15000 });

  // 5. Test Residential Lease sample
  await page.getByTestId('new-document-btn').click();
  await page.getByTestId('load-sample-lease-notice').click();
  await page.getByTestId('summary-panel').waitFor({ state: 'visible', timeout: 30000 });
  await page.getByTestId('tab-flags').click();
  await page.screenshot({ path: path.join(screenshotsDir, '06-lease-defense.png') });
  console.log('Captured 06-lease-defense.png');

  // 6. Test Real Scanned PNG Image via Tesseract OCR!
  await page.getByTestId('new-document-btn').click();
  await page.getByTestId('ocr-sample-medical-er').click();
  await page.getByTestId('summary-panel').waitFor({ state: 'visible', timeout: 90000 });
  const ocrMetric = await page.getByTestId('headline-impact-metric').innerText();
  console.log('OCR scanned PNG medical bill metric:', ocrMetric);
  if (!ocrMetric.includes('$')) {
    throw new Error(`OCR scan failed to extract disputable dollar charges, got: ${ocrMetric}`);
  }

  await browser.close();

  if (outboundNonModelRequests.length > 0) {
    throw new Error(`Unexpected outbound requests detected: ${outboundNonModelRequests.join(', ')}`);
  }
  if (consoleErrors.length > 0) {
    throw new Error(`Console errors detected:\n${consoleErrors.join('\n')}`);
  }

  console.log('ALL E2E CHECKS PASSED WITH ZERO ERRORS & ZERO UNAUTHORIZED OUTBOUND REQUESTS!');
} finally {
  server.httpServer.close();
}
