# ForgeHacks Written Submission — ClearRights

Use the ready-to-paste answers below when completing the ForgeHacks submission form.

---

## 1. Project Title & Short Description

**Title:** ClearRights — Private On-Device AI Defender for Medical Bills, Leases & Civic Notices

**Short Description (1–2 sentences):**
ClearRights is a privacy-first web app that runs neural OCR and transformer models 100% inside the browser to decode confusing medical bills, residential leases, and benefits denials. Without uploading a single byte of sensitive personal records to external servers, it surfaces overcharges, unlawful clauses, and urgent deadlines, translates findings into 5 languages (including Arabic RTL), and compiles ready-to-send, statute-citing dispute letters.

---

## 2. Track Selection

**AI for Social Good**

---

## 3. Problem Statement & Target Users

Everyday people regularly lose thousands of dollars, stable housing, or critical healthcare coverage simply because high-stakes documents are written in opaque billing codes and legal jargon:
- **Patients & Families:** Studies estimate up to 80% of hospital bills contain errors — duplicate CPT procedure codes, unbundled blood chemistry panels, unexplained facility surcharges, or illegal out-of-network balance bills barred by the federal *No Surprises Act* — while eligible families miss *IRS § 501(r)* nonprofit charity care discounts.
- **Renters & Low-Income Tenants:** Predatory residential leases routinely embed unenforceable "as-is" habitability waivers, zero-notice entry rights, non-refundable security deposit forfeitures, and unlawful lockout threats that intimidate tenants who cannot afford an attorney.
- **Public Benefits Recipients (Medicaid / SNAP / Unemployment) & Non-Native English Speakers:** Administrative termination letters often provide boilerplate denials lacking clinical criteria while burying strict 10-day *"Aid Paid Pending"* continuation windows and 30-day Fair Hearing appeal deadlines in fine print.

**The Privacy Dilemma:** Existing general-purpose cloud AI tools ask vulnerable users to upload hospital diagnoses, Social Security numbers, bank/account IDs, and eviction notices to remote servers. **ClearRights** eliminates that tradeoff by putting an empathetic, verifiable legal and billing advocate directly on the user's own device.

---

## 4. Technical Approach & How We Used AI

ClearRights uses a multi-stage, **100% client-side AI/ML architecture** running inside isolated ES Module Web Workers (built with React 19, TypeScript, Vite, Tailwind CSS, and `@huggingface/transformers` v3 on ONNX Runtime WebAssembly):

1. **Multimodal Ingestion & Neural OCR (`pdfjs-dist` + `Tesseract.js`):** Users can upload native PDFs, scanned image-only PDFs, phone photos (`PNG`/`JPG`/`WEBP`), or pasted text. Scanned pages are rasterized locally and processed via on-device LSTM OCR (`Tesseract.js`), while a deterministic clause splitter preserves exact character offsets for synchronized highlighting.
2. **Client-Side PII Privacy Shield:** Before any analysis or optional export, ClearRights detects SSNs, account/case IDs, dates of birth, phone numbers, and email addresses locally and lets users mask them inline (`[REDACTED-SSN]`, `[REDACTED-ACCOUNT-ID]`).
3. **Dense Neural Semantic Clause Audit (`Xenova/all-MiniLM-L6-v2`, quantized `q8` ONNX):** Every clause and billing line is embedded locally into 384-dimensional normalized vectors and compared via cosine similarity against a curated, citation-backed knowledge index covering federal medical billing, tenant protection, and public benefits law. The same embeddings power **Maximal Marginal Relevance (MMR)** summarization and local **Vector-RAG Document Q&A** (*"Ask About This Document"*).
4. **Zero-Shot Natural Language Inference Verification (`Xenova/nli-deberta-v3-xsmall`, quantized `q8` ONNX):** Candidate flagged clauses are independently scored by a DeBERTa-v3 NLI classifier against risk entailment hypotheses (overcharges, rights waivers, deadlines) to minimize false positives and display transparent neural confidence scores alongside each statutory citation.
5. **Deterministic Billing Code & Reading-Level Cross-Checks:** Complements neural NLP with deterministic audits for duplicate CPT procedure codes (e.g., repeated `99285`), CMS NCCI unbundled lab pairs (CMP `80053` + BMP `80048`), disputable dollar recovery sums, statutory deadline extraction (with `.ics` calendar exports), and Flesch-Kincaid reading-grade reduction.
6. **On-Device Neural Translation (`Xenova/opus-mt-en-*`) & Optional Redacted BYOK:** Lazy-loads MarianMT ONNX translation models in-browser for Spanish, Arabic (with automatic `dir="rtl"` mirroring), French, and Chinese. Users who want deeper conversational Q&A or custom letter refinement can optionally connect their own Google Gemini or OpenAI API key (`sessionStorage` only, with automatic PII redaction ON by default).

---

## 5. How the Solution Creates Real-World Impact

- **Immediate Financial & Legal Relief:** On our realistic ER statement scenario, ClearRights uncovers `$2,385` in disputable charges (out-of-network balance billing, duplicate CPT `99285`, unbundled lab panel, and an unexplained facility fee), flags a premature 14-day collections threat, surfaces *IRS § 501(r)* charity care rights, and drafts a complete certified-mail dispute letter in seconds.
- **Zero-Barrier Equity & Multilingual Access:** Simplifies dense Grade-13+ billing/legal prose into plain Grade-6–8 guidance across 5 languages (including native Arabic RTL), helping immigrant households, seniors, and uninsured patients advocate for themselves immediately.
- **Zero Infrastructure Cost for Community Scaling:** Because all neural models run client-side in WebAssembly, ClearRights hosts cleanly on free static **GitHub Pages** — allowing legal aid organizations, hospital patient advocates, and tenant unions to fork and deploy it for thousands of residents with zero server bills and zero risk of a central data breach.

---

## 6. Hackathon Greenfield Confirmation

**Built entirely from scratch during the hackathon.** Every component — the Vite/React/TypeScript application, Web Worker ONNX inference bridge (`all-MiniLM-L6-v2` + `nli-deberta-v3-xsmall` + `MarianMT`), OCR/PDF ingestion layer, PII redactor, statutory protection index, dispute letter studio, Vitest unit suite, Playwright E2E privacy audit, and automated 1080p demo video pipeline — was created fresh for ForgeHacks.

---

## 7. Pre-Submission Checklist

- [x] Source code & comprehensive [`README.md`](../README.md) ready for GitHub
- [x] GitHub Actions workflow (`.github/workflows/deploy.yml`) ready for GitHub Pages live testing link
- [x] 6 high-resolution screenshots saved in `docs/screenshots/`
- [x] Automated ≤ 3-minute narrated 1080p demo video generated at `demo/clearrights-demo.mp4`
- [ ] Push local git repository to GitHub (public, or shared privately with `team@forgehacks.dev`) and enable **Settings → Pages → GitHub Actions**
- [ ] Upload `demo/clearrights-demo.mp4` as a **Public** video on YouTube or Vimeo and paste the URL into the ForgeHacks submission form
