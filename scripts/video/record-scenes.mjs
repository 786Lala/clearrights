import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { preview } from 'vite';
import { chromium } from 'playwright';
import { DEMO_SCENES } from './storyboard.mjs';

const rawDir = path.resolve('demo/raw');
const cacheDir = path.resolve('demo/raw/.chromium-profile');
fs.mkdirSync(rawDir, { recursive: true });
fs.mkdirSync(cacheDir, { recursive: true });

const manifestPath = path.resolve('demo/audio/manifest.json');
if (!fs.existsSync(manifestPath)) {
  throw new Error('Run generate-voiceover.mjs before record-scenes.mjs');
}
const audioManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const durationMap = new Map(audioManifest.scenes.map((s) => [s.id, s.durationSec]));

const slideFileUrl = pathToFileURL(path.resolve('scripts/video/slides.html')).href;

async function injectCaptionOverlay(page, label) {
  await page.evaluate((sceneLabel) => {
    let host = document.getElementById('cr-demo-caption-bar');
    if (!host) {
      host = document.createElement('div');
      host.id = 'cr-demo-caption-bar';
      Object.assign(host.style, {
        position: 'fixed',
        left: '50%',
        bottom: '28px',
        transform: 'translateX(-50%)',
        zIndex: '999999',
        maxWidth: '1420px',
        width: 'max-content',
        background: 'rgba(24, 24, 27, 0.90)',
        color: '#F8F6F1',
        padding: '14px 28px',
        borderRadius: '10px',
        border: '1px solid rgba(255,255,255,0.14)',
        fontFamily: "'DM Sans', system-ui, sans-serif",
        fontSize: '22px',
        lineHeight: '1.35',
        fontWeight: '500',
        textAlign: 'center',
        boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
        pointerEvents: 'none',
      });
      document.body.appendChild(host);
    }

    let pill = document.getElementById('cr-demo-scene-pill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'cr-demo-scene-pill';
      Object.assign(pill.style, {
        position: 'fixed',
        right: '36px',
        bottom: '28px',
        zIndex: '999999',
        background: '#0F5132',
        color: '#FFFFFF',
        padding: '8px 16px',
        borderRadius: '8px',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: '14px',
        fontWeight: '600',
        pointerEvents: 'none',
      });
      document.body.appendChild(pill);
    }
    pill.textContent = sceneLabel;
  }, label);
}

async function setCaption(page, text) {
  await page.evaluate((t) => {
    const host = document.getElementById('cr-demo-caption-bar');
    if (host) host.textContent = t;
  }, text);
}

async function waitRemaining(startedMs, targetDurationSec) {
  const elapsed = (Date.now() - startedMs) / 1000;
  const remaining = targetDurationSec - elapsed;
  if (remaining > 0.05) {
    await new Promise((r) => setTimeout(r, Math.round(remaining * 1000)));
  }
}

const server = await preview({
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
});
const appUrl = 'http://127.0.0.1:4173/';

try {
  // Warm up browser cache once so Xenova/all-MiniLM-L6-v2 and Xenova/nli-deberta-v3-xsmall load instantaneously during live recording
  console.log('Pre-warming on-device Transformers.js browser model cache...');
  const warmContext = await chromium.launchPersistentContext(cacheDir, {
    headless: true,
    viewport: { width: 1920, height: 1080 },
  });
  const warmPage = warmContext.pages()[0] ?? (await warmContext.newPage());
  await warmPage.goto(appUrl, { waitUntil: 'networkidle' });
  await warmPage.getByTestId('load-sample-medical-er').click();
  await warmPage.getByTestId('summary-panel').waitFor({ state: 'visible', timeout: 120000 });
  await warmContext.close();
  console.log('Browser ONNX model cache warmed.');

  const recordedManifest = [];

  for (const scene of DEMO_SCENES) {
    const targetSec = (durationMap.get(scene.id) ?? 15) + 0.35;
    console.log(`Recording ${scene.id} (${scene.kind}, target ${targetSec.toFixed(2)}s)...`);

    const context = await chromium.launchPersistentContext(cacheDir, {
      headless: true,
      viewport: { width: 1920, height: 1080 },
      recordVideo: { dir: rawDir, size: { width: 1920, height: 1080 } },
    });
    const page = context.pages()[0] ?? (await context.newPage());
    const video = page.video();
    const startedMs = Date.now();

    if (scene.kind === 'slide') {
      await page.goto(`${slideFileUrl}?scene=${scene.slideNumber}`, { waitUntil: 'networkidle' });
      await injectCaptionOverlay(page, scene.label);
      const stepMs = Math.floor((targetSec * 1000) / scene.captions.length);
      for (const cap of scene.captions) {
        await setCaption(page, cap);
        await page.waitForTimeout(stepMs);
      }
      await waitRemaining(startedMs, targetSec);
    } else if (scene.kind === 'app-medical') {
      await page.goto(appUrl, { waitUntil: 'networkidle' });
      await injectCaptionOverlay(page, scene.label);
      await setCaption(page, scene.captions[0]);
      await page.waitForTimeout(2400);

      // Click Sample 1 (ER Medical Bill)
      await page.getByTestId('load-sample-medical-er').click();
      await page.getByTestId('summary-panel').waitFor({ state: 'visible', timeout: 60000 });
      await page.waitForTimeout(4500);

      // Switch to Red Flags and highlight findings
      await setCaption(page, scene.captions[1]);
      await page.getByTestId('tab-flags').click();
      await page.getByTestId('flags-panel').waitFor({ state: 'visible' });
      await page.waitForTimeout(3800);

      // Click first red flag to demonstrate synchronized document scroll
      const firstFlag = page.locator('[data-testid^="flag-card-"]').first();
      await firstFlag.click();
      await page.waitForTimeout(3500);

      // Scroll slightly down the workbench to show additional flags & neural confidence scores
      await setCaption(page, scene.captions[2]);
      await page.mouse.wheel(0, 320);
      await page.waitForTimeout(4500);
      await page.mouse.wheel(0, -320);
      await waitRemaining(startedMs, targetSec);
    } else if (scene.kind === 'app-multilingual-letter') {
      await page.goto(appUrl, { waitUntil: 'networkidle' });
      await page.getByTestId('load-sample-medical-er').click();
      await page.getByTestId('summary-panel').waitFor({ state: 'visible', timeout: 60000 });

      // Reset timer right as the interactive scene begins
      const liveStart = Date.now();
      await injectCaptionOverlay(page, scene.label);
      await setCaption(page, scene.captions[0]);

      // Toggle Spanish
      await page.getByTestId('language-select').selectOption('es');
      await page.waitForTimeout(3500);

      // Toggle Arabic RTL
      await page.getByTestId('language-select').selectOption('ar');
      await page.waitForTimeout(4800);

      // Back to English + Action Plan
      await page.getByTestId('language-select').selectOption('en');
      await setCaption(page, scene.captions[1]);
      await page.getByTestId('tab-actions').click();
      await page.getByTestId('actions-panel').waitFor({ state: 'visible' });
      await page.waitForTimeout(4200);

      // Dispute Letter Studio
      await setCaption(page, scene.captions[2]);
      await page.getByTestId('tab-letter').click();
      await page.getByTestId('letter-panel').waitFor({ state: 'visible' });
      await page.waitForTimeout(3000);
      await page.mouse.wheel(0, 260);
      await waitRemaining(liveStart, targetSec);
    } else if (scene.kind === 'app-lease-privacy') {
      await page.goto(appUrl, { waitUntil: 'networkidle' });
      await injectCaptionOverlay(page, scene.label);
      await setCaption(page, scene.captions[0]);
      await page.waitForTimeout(1600);

      // Load Residential Lease & 3-Day Notice
      await page.getByTestId('load-sample-lease-notice').click();
      await page.getByTestId('summary-panel').waitFor({ state: 'visible', timeout: 60000 });
      await page.waitForTimeout(3200);

      // Show Red Flags
      await setCaption(page, scene.captions[1]);
      await page.getByTestId('tab-flags').click();
      await page.getByTestId('flags-panel').waitFor({ state: 'visible' });
      await page.waitForTimeout(4500);

      // Toggle PII Shield inline
      await setCaption(page, scene.captions[2]);
      await page.getByTestId('pii-toggle-btn').click();
      await page.waitForTimeout(3600);

      // Open AI Engine / BYOK Settings Drawer
      await page.getByTestId('settings-btn').click();
      await page.getByTestId('settings-modal').waitFor({ state: 'visible' });
      await waitRemaining(startedMs, targetSec);
    }

    await context.close();
    const rawVideoPath = await video.path();
    const cleanWebmPath = path.join(rawDir, `${scene.id}.webm`);
    if (fs.existsSync(cleanWebmPath)) fs.unlinkSync(cleanWebmPath);
    fs.renameSync(rawVideoPath, cleanWebmPath);

    recordedManifest.push({
      id: scene.id,
      videoPath: cleanWebmPath,
      targetSec: Number(targetSec.toFixed(2)),
    });
    console.log(`Saved ${cleanWebmPath}`);
  }

  fs.writeFileSync(
    path.join(rawDir, 'video-manifest.json'),
    JSON.stringify({ scenes: recordedManifest }, null, 2)
  );
  console.log('All 6 demo scenes recorded successfully.');
} finally {
  server.httpServer.close();
}
