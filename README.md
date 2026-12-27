# ClearRights — Private On-Device AI Document Defender

> **ForgeHacks Submission · Track: AI for Social Good**
>
> Understand medical bills, residential leases, and benefits denials — spot hidden overcharges, unlawful clauses, and urgent appeal deadlines — **without uploading your private records to any server.**

- **Live Demo (GitHub Pages):** `https://786lala.github.io/clearrights/` *(auto-deployed via GitHub Actions on push to `main`)*
- **Demo Video (≤ 3 min):** Included in [`demo/clearrights-demo.mp4`](./demo/clearrights-demo.mp4) (upload guide in [`demo/VIDEO_SCRIPT.md`](./demo/VIDEO_SCRIPT.md))
- **Written Submission Pack:** [`docs/SUBMISSION.md`](./docs/SUBMISSION.md)

---

## Why ClearRights?

Millions of patients, tenants, and benefit recipients receive high-stakes documents written in intimidating medical-billing codes and legal jargon:
- **Medical bills** frequently include duplicate CPT codes, unbundled lab panels, undocumented facility fees, or illegal out-of-network balance bills prohibited under the federal **No Surprises Act**.
- **Residential leases and eviction notices** routinely slip in unenforceable habitability waivers, zero-notice entry clauses, non-refundable deposit traps, and unlawful lockout threats.
- **Public benefits denials (Medicaid / SNAP)** bury strict **10-day "Aid Paid Pending"** continuation windows and **30-day Fair Hearing** deadlines inside boilerplate text.

Yet asking vulnerable individuals to upload HIPAA-sensitive hospital bills, SSNs, or eviction notices into cloud AI chatbots creates a severe privacy risk. **ClearRights solves both access and privacy** by running real neural OCR and transformer models **100% inside the browser** — with `0 bytes` of document content uploaded by default.

---

## Screenshots

| Intake Studio & On-Device Samples | Live Medical Bill Audit (`0 B` Uploaded) |
| --- | --- |
| ![Intake Studio](docs/screenshots/01-intake-home.png) | ![Medical Bill Summary](docs/screenshots/02-medical-summary.png) |

| Red Flags + Inline PII Privacy Shield | Multilingual Arabic (RTL) On-Device ONNX |
| --- | --- |
| ![Red Flags & PII Shield](docs/screenshots/03-red-flags-pii-shield.png) | ![Arabic RTL Translation](docs/screenshots/04-multilingual-arabic-rtl.png) |

| Formal Statute-Citing Dispute Letter | Residential Lease & Eviction Defense |
| --- | --- |
| ![Dispute Letter Studio](docs/screenshots/05-dispute-letter.png) | ![Lease Defense](docs/screenshots/06-lease-defense.png) |

---

## Architecture

```mermaid
flowchart TD
    subgraph Browser["Browser Client (React 19 + TypeScript + Tailwind CSS)"]
        Intake["Document Intake: PDF / PNG / JPG / Text + 3 Samples"]
        Viewer["Synchronized Annotated Viewer + Inline PII Redaction"]
        Workbench["Defense Workbench: Summary · Red Flags · Action Plan · Letter Studio · Doc Q&A"]
        Lang["Multilingual Selector (EN / ES / AR-RTL / FR / ZH)"]
        BYOK["Optional BYOK Settings (Gemini / OpenAI, sessionStorage only)"]
    end

    subgraph LocalAI["Isolated Browser Web Workers (0 Bytes Uploaded)"]
        PDF["pdfjs-dist (PDF Text + Canvas Rasterization)"]
        OCR["Tesseract.js (Neural LSTM OCR)"]
        PII["Client-Side PII Redactor (SSN, Account #, DOB, Phone, Email)"]
        MiniLM["Transformers.js: Xenova/all-MiniLM-L6-v2 (384-d Embeddings + MMR + RAG)"]
        DeBERTa["Transformers.js: Xenova/nli-deberta-v3-xsmall (Zero-Shot Risk NLI)"]
        Marian["Transformers.js: Xenova/opus-mt-en-* (Lazy-Loaded Neural Translation)"]
        Audit["CPT Code & Statutory Protection Index (No Surprises Act · IRS 501(r) · URLTA · 42 CFR)"]
    end

    subgraph Cloud["Optional Opt-In Escalation"]
        API["User-Supplied Gemini / OpenAI API (Receives PII-Redacted Text Only)"]
    end

    Intake --> PDF --> PII
    Intake --> OCR --> PII
    PII --> MiniLM <--> Audit
    MiniLM --> DeBERTa --> Viewer
    DeBERTa --> Workbench
    Lang --> Marian --> Workbench
    BYOK -. "Opt-in + Redacted" .-> API -.-> Workbench
```

---

## AI / ML Models & Pipeline Breakdown

All inference executes locally via WebAssembly (`@huggingface/transformers` v3 + `onnxruntime-web`) inside a dedicated ES Module Web Worker:

| Stage | Model / Engine | Runtime | Purpose |
| --- | --- | --- | --- |
| **Document Vision / OCR** | `Tesseract.js` (LSTM `eng`) + `pdfjs-dist` | Browser WASM | Extracts text from scanned photos (`PNG/JPG/WEBP`) and native or scanned `PDF`s |
| **Semantic Clause Audit & RAG** | `Xenova/all-MiniLM-L6-v2` (`q8` ONNX, ~23 MB) | Web Worker WASM | Auto-classifies domain, embeds every clause into 384-d vectors for semantic rule matching, computes MMR extractive summaries, and powers local Vector-RAG Q&A |
| **Zero-Shot Risk Verification** | `Xenova/nli-deberta-v3-xsmall` (`q8` ONNX, ~23 MB) | Web Worker WASM | Verifies candidate clauses against risk entailment hypotheses (overcharges, rights waivers, deadlines) to reduce false positives and report transparent NLI confidence |
| **Deterministic Code Audit** | CPT / NCCI & Statutory Engine | Local JS | Detects duplicate CPT codes (e.g., repeated `99285`), NCCI unbundled lab pairs (`80053` + `80048`), dollar recovery totals, deadline windows, and Flesch-Kincaid reading grade drop |
| **Neural Translation** | `Xenova/opus-mt-en-{es,ar,fr,zh}` (lazy-loaded ONNX) | Web Worker WASM | Translates findings into Spanish, Arabic (with native `dir="rtl"` mirroring), French, and Chinese on-device, backed by curated legal-grade localized packs |
| **Optional BYOK Escalation** | Google Gemini `2.5-flash` or OpenAI `gpt-4o-mini` | Direct client `fetch` | Strictly opt-in with user-supplied key stored only in `sessionStorage` and automatic PII redaction enabled by default |

---

## Key Features

1. **Zero-Server Privacy & Inline PII Shield:** Detects and masks SSNs, account/case IDs, dates of birth, phone numbers, and emails locally — with live audit telemetry proving `0 bytes` uploaded.
2. **Three High-Impact Real-World Domains:** Medical bills (*No Surprises Act*, *CMS NCCI*, *IRS § 501(r)*), residential leases & evictions (*URLTA Habitability*, *Quiet Enjoyment*, *Security Deposits*, *Self-Help Eviction Ban*), and Medicaid/public benefits denials (*42 CFR § 431.210 / § 431.230 Aid Paid Pending*).
3. **Synchronized Document Highlights & Transparency:** Clicking any finding jumps directly to the source clause in the document and shows both semantic cosine similarity and DeBERTa zero-shot NLI scores.
4. **Actionable Defense Workbench:** Plain-language Grade-6–8 summary, prioritized checklist with downloadable `.ics` deadline calendar reminders, local Vector-RAG "Ask This Document" Q&A, and an editable **Dispute Letter Studio** with one-click Copy, `.txt` download, and formal letterhead Print/Save PDF.
5. **Multilingual & RTL Accessibility:** English, Spanish, Arabic (full RTL container support), French, and Chinese.

---

## Local Development & Verification

### Prerequisites
- Node.js 20+ and npm

### Install & Run
```bash
npm install
npm run dev
```

### Tests, Typecheck & Production Build
```bash
npm run test:run        # Vitest unit tests (PII redactor, CPT audit, deadline parser, letter generator)
npm run typecheck       # Strict TypeScript check
npm run build           # Production static bundle (dist/)
```

### End-to-End Verification & Demo Video Pipeline
```bash
npm run generate:samples   # Generates realistic scanned hospital bill PNG for OCR testing
npm run e2e:verify         # Live Playwright E2E verifying real Transformers.js models, OCR, RTL & 0-byte network privacy
npm run record:demo        # Regenerates narrated 1080p <= 3-min MP4 demo (demo/clearrights-demo.mp4)
```

---

## Deploying to GitHub Pages

This repository includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). To publish your live static AI app:
1. Push this repository to GitHub (`main` branch).
2. Open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. The workflow automatically runs tests, builds `dist/`, and publishes to `https://<your-username>.github.io/<repo-name>/`.

---

## Educational Disclaimer

ClearRights provides plain-language billing and statutory information to help individuals understand documents and assert published consumer, patient, and tenant rights. It is not a law firm and does not provide formal legal representation.
