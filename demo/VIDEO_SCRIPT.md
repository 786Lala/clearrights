# ClearRights — Demo Video Script & Upload Guide

- **Output File:** `demo/clearrights-demo.mp4`
- **Format:** 1920×1080 @ 30fps, H.264 + AAC stereo (YouTube & Vimeo compliant)
- **Target Runtime:** ~2m 35s – 2m 48s (strictly under the 3:00 ForgeHacks limit)

---

## YouTube / Vimeo Upload Details

- **Visibility:** **Public** *(required by ForgeHacks guidelines)*
- **Suggested Video Title:** `ClearRights — Private On-Device AI Defender for Medical Bills, Leases & Civic Notices (ForgeHacks)`
- **Suggested Description:**
  > ClearRights is a privacy-first, on-device AI web app built for the ForgeHacks AI for Social Good track.
  >
  > Using Transformers.js (`Xenova/all-MiniLM-L6-v2` + `Xenova/nli-deberta-v3-xsmall` + `MarianMT`), Tesseract.js LSTM OCR, and PDF.js entirely inside browser Web Workers, ClearRights audits medical bills, residential leases, and benefits denials with **0 bytes uploaded** by default — spotting overcharges, unlawful clauses, and urgent appeal deadlines, translating into 5 languages (including Arabic RTL), and generating ready-to-send statutory dispute letters.
  >
  > GitHub Repository: https://github.com/786Lala/clearrights
  > Live GitHub Pages Demo: https://786lala.github.io/clearrights/
  >
  > Chapters:
  > 0:00 The Problem: Hidden Errors & Cloud AI Privacy Risk
  > 0:22 On-Device Neural Architecture (0 Bytes Uploaded)
  > 0:42 Live Demo: Emergency Room Medical Bill Audit ($2,385 Disputable)
  > 1:24 Live Demo: Spanish & Arabic RTL Translation + Dispute Letter Studio
  > 1:54 Live Demo: Residential Lease Defense, PII Shield & Optional BYOK
  > 2:20 Real-World Impact & Static GitHub Pages Deployment

---

## Scene-by-Scene Script

1. **Scene 1 — The Problem (~0:00–0:22):**
   Every year, millions of people receive hospital bills, residential leases, and benefits denials written in dense legal jargon. Studies estimate up to eighty percent of medical bills contain errors, yet uploading sensitive diagnoses, Social Security numbers, or eviction notices to cloud chatbots exposes private records. That is why we built ClearRights for the AI for Social Good track.

2. **Scene 2 — Privacy-First Architecture (~0:22–0:42):**
   ClearRights is a privacy-first AI document defender that runs completely inside your browser. It combines Tesseract neural OCR, client-side PDF parsing, MiniLM sentence embeddings, and a DeBERTa zero-shot NLI verifier inside local Web Workers — so zero bytes of your private documents ever leave your device unless you explicitly opt in with your own API key.

3. **Scene 3 — Live Demo: Medical Bill Audit (~0:42–1:24):**
   Let us see ClearRights live. Opening a four thousand eight hundred twenty dollar emergency room statement, the browser segments every line item and runs both transformer models locally. In seconds, ClearRights identifies over two thousand three hundred dollars in disputable charges: an illegal out-of-network anesthesiology balance bill under the federal No Surprises Act, a duplicate CPT 99285 charge, an unbundled metabolic lab panel, and an unexplained facility fee. Every finding links directly to the highlighted source line, statutory citation, and neural confidence score — while telemetry confirms zero bytes uploaded.

4. **Scene 4 — Live Demo: Multilingual & Dispute Letter (~1:24–1:54):**
   ClearRights is built for every community. With one click, plain-language findings translate into Spanish, French, Chinese, or Arabic with native right-to-left layout support. Next, the Action Plan lays out prioritized steps with downloadable calendar deadline reminders. Finally, the Dispute Letter Studio compiles a customized, law-citing billing dispute letter referencing the exact account number, contested charges, and IRS 501(r) charity care rights — ready to copy, download, or print cleanly to PDF.

5. **Scene 5 — Live Demo: Lease Defense & PII Shield (~1:54–2:20):**
   ClearRights protects tenants and benefit recipients too. Loading a residential lease with an attached three-day notice to quit, the on-device models immediately catch an unenforceable habitability waiver, an illegal zero-notice entry clause, a non-refundable security deposit trap, and an unlawful lockout threat. Toggling the PII Shield masks personal identifiers inline, and the AI Engine drawer lets power users inspect local models or enable redacted Gemini and OpenAI keys.

6. **Scene 6 — Real-World Impact (~2:20–2:40):**
   Because every model runs client-side in WebAssembly, ClearRights deploys as a free static web app on GitHub Pages with zero backend costs and zero server surveillance. Families, patients, tenants, and legal aid clinics can test it immediately with no account and no API key. ClearRights: read the fine print privately, and fight back with confidence.
