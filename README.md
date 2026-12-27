# ClearRights — Private On-Device AI Document Defender

> **ForgeHacks Submission · Track: AI for Social Good**
>
> Understand medical bills, residential leases, and benefits denials — spot hidden overcharges, unlawful clauses, and urgent appeal deadlines — **without uploading your private records to any server.**

- **Live Web App (GitHub Pages):** https://786lala.github.io/clearrights/ *(no account, no API key required)*
- **Source Repository:** https://github.com/786Lala/clearrights
- **Demo Video (≤ 3 min):** Included in [`demo/clearrights-demo.mp4`](./demo/clearrights-demo.mp4) (upload guide in [`demo/VIDEO_SCRIPT.md`](./demo/VIDEO_SCRIPT.md))
- **Written Submission Pack:** [`docs/SUBMISSION.md`](./docs/SUBMISSION.md)

---

## How to Use ClearRights

ClearRights works directly in any modern desktop or mobile browser — **no installation, sign-up, or API key is needed**.

### Option A: Use the Live Web App (Fastest — Recommended for Judges & Users)

1. **Open the live site:** Visit **https://786lala.github.io/clearrights/**.
2. **Choose a document to analyze:**
   - **One-Click Realistic Samples (Right Panel):** Click **Analyze Sample** on any of the three built-in scenarios:
     - *Emergency Room Statement ($4,820)* — tests duplicate CPT detection, unbundled labs, No Surprises Act balance billing, and IRS § 501(r) charity care. Click **Run Image OCR Scan** to run real in-browser Tesseract LSTM OCR on the scanned hospital bill image (`sample-medical-bill.png`).
     - *Residential Lease & 3-Day Notice* — tests unlawful habitability waivers, zero-notice entry, non-refundable deposit forfeiture, punitive late fees, and illegal lockout threats.
     - *Medicaid Termination & Appeal Notice* — tests boilerplate denials, urgent 30-day Fair Hearing deadlines, and 10-day *Aid Paid Pending* continuation rights.
   - **Upload Your Own Document (Left Panel):** Drag and drop (or click **Choose Document from Device**) to open a `.pdf` (text or scanned), `.png`/`.jpg`/`.webp` photo, or `.txt` file.
   - **Paste Text Directly:** Switch to the **Paste Text** tab, paste any billing statement, lease clause, or government letter (25+ characters), and click **Analyze On-Device**.
3. **Wait a few seconds for local AI inference:**
   - On your first visit, your browser downloads two compact quantized ONNX models (~46 MB total) and caches them locally in Browser Cache Storage. Subsequent analyses run in **~2 seconds**.
   - Check the **On-Device AI Audit Trace** bar at the bottom-left to inspect the exact models executed, vector count, latency, and confirmation that **`0 bytes`** of your document were uploaded.
4. **Navigate the Split-Pane Defense Workbench:**
   - **Left Pane — Annotated Source Document:**
     - Color-coded highlights mark **Critical** (crimson), **Caution** (amber), and **Protected Rights** (forest teal). Click any highlighted line to jump directly to its explanation.
     - If you uploaded an image or PDF, toggle **Annotated Text / Original Scan** at the top of the document pane.
     - Click **PII Shield On** in the top header to mask SSNs, account/case IDs, dates of birth, phone numbers, and emails inline (`[REDACTED-SSN]`, `[REDACTED-ACCOUNT-ID]`).
   - **Right Pane — 4 Actionable Tabs:**
     1. **Plain Summary:** View headline impact metrics (estimated disputable dollars, high-risk clauses, reading-grade drop, domain confidence), plain-English takeaways, and **Ask About This Document** — local Vector-RAG Q&A grounded in exact quoted clauses.
     2. **Red Flags:** Inspect every flagged clause with its plain-English explanation, applicable federal/state statute, MiniLM cosine score, and DeBERTa zero-shot NLI score. Use the **Include in dispute letter** checkbox on each card to customize which items you contest.
     3. **Action Plan:** Follow prioritized next steps, check off completed tasks, and click **Add Reminder (.ics)** on urgent deadline steps to import an alert straight into Google Calendar, Apple Calendar, or Outlook.
     4. **Dispute Letter:** Review the dynamically generated formal dispute or appeal letter. Edit your name, return address, recipient, or account/case ID inline, edit the letter text freely, then click **Copy**, **.TXT**, or **Print / Save PDF** (formatted cleanly as a printable formal letterhead).
5. **Switch Languages (Including Arabic RTL):**
   - Use the language selector in the top header (**English**, **Español**, **العربية**, **Français**, **中文**).
   - ClearRights lazy-loads the matching on-device MarianMT ONNX translator (`Xenova/opus-mt-en-*`) with localized statutory packs and automatically flips the workbench into native right-to-left (`dir="rtl"`) layout for Arabic.
6. **Optional Bring-Your-Own-Key (BYOK) Escalation:**
   - Click **AI Engine** in the top-right to inspect local ONNX models or optionally enable **Google Gemini** (`gemini-2.5-flash`) or **OpenAI** (`gpt-4o-mini`) for conversational Q&A, custom letter polishing, and extended translation.
   - Keys are kept strictly in browser `sessionStorage` (cleared when the tab closes) and **automatic PII redaction before cloud calls is enabled by default**.

---

### Option B: Run Locally on Your Machine

#### Prerequisites
- **Node.js 20+** and **npm**

#### Install & Start Dev Server
```bash
git clone https://github.com/786Lala/clearrights.git
cd clearrights
npm install
npm run dev
```
Open the printed local URL (typically `http://localhost:5173`).

> **Windows PowerShell note:** If `npm` is blocked by PowerShell script execution policy on your machine, use `npm.cmd` and `npx.cmd` instead (e.g., `npm.cmd install`, `npm.cmd run dev`).

#### Useful Commands
```bash
npm run test:run           # Run Vitest unit suite (PII redaction, CPT audit, deadlines, dispute letter)
npm run typecheck          # Run strict TypeScript typecheck
npm run build              # Build static production site into dist/
npm run preview            # Serve production dist/ locally on http://localhost:4173
npm run generate:samples   # Regenerate realistic scanned hospital bill PNG (public/samples/)
npm run e2e:verify         # Run live Playwright E2E verifying real Transformers.js, OCR, RTL & 0-byte upload privacy
npm run record:demo        # Regenerate the narrated 1080p <= 3-min MP4 demo (demo/clearrights-demo.mp4)
```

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

## Deploying to GitHub Pages

This repository includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). To enable live hosting on GitHub:
1. Open **https://github.com/786Lala/clearrights/settings/pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Every push to `main` automatically runs `npm run test:run`, builds `dist/`, and publishes to **https://786lala.github.io/clearrights/**.

---

## Educational Disclaimer

ClearRights provides plain-language billing and statutory information to help individuals understand documents and assert published consumer, patient, and tenant rights. It is not a law firm and does not provide formal legal representation.
