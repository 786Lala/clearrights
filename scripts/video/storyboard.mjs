export const DEMO_SCENES = [
  {
    id: 'scene-01',
    kind: 'slide',
    slideNumber: 1,
    label: 'The Problem',
    narration:
      'Every year, millions of people receive hospital bills, residential leases, and benefits denials written in dense legal jargon. Studies estimate up to eighty percent of medical bills contain errors, yet uploading sensitive diagnoses, Social Security numbers, or eviction notices to cloud chatbots exposes private records. That is why we built ClearRights for the AI for Social Good track.',
    captions: [
      'Millions face dense medical bills, leases, and benefit denials every year.',
      'Up to 80% of hospital bills contain errors — yet cloud AI risks exposing sensitive records.',
      'Meet ClearRights: built for the ForgeHacks AI for Social Good track.',
    ],
  },
  {
    id: 'scene-02',
    kind: 'slide',
    slideNumber: 2,
    label: 'Privacy-First Architecture',
    narration:
      'ClearRights is a privacy-first AI document defender that runs completely inside your browser. It combines Tesseract neural OCR, client-side PDF parsing, MiniLM sentence embeddings, and a DeBERTa zero-shot NLI verifier inside local Web Workers — so zero bytes of your private documents ever leave your device unless you explicitly opt in with your own API key.',
    captions: [
      '100% browser-local AI: Tesseract OCR, PDF.js, MiniLM embeddings & DeBERTa zero-shot NLI.',
      'All neural inference executes in local Web Workers with 0 bytes uploaded.',
      'Optional Bring-Your-Own-Key escalation with automatic PII redaction.',
    ],
  },
  {
    id: 'scene-03',
    kind: 'app-medical',
    label: 'Live Demo · Medical Bill Audit',
    narration:
      'Let us see ClearRights live. Opening a four thousand eight hundred twenty dollar emergency room statement, the browser segments every line item and runs both transformer models locally. In seconds, ClearRights identifies over two thousand three hundred dollars in disputable charges: an illegal out-of-network anesthesiology balance bill under the federal No Surprises Act, a duplicate CPT nine-nine-two-eight-five charge, an unbundled metabolic lab panel, and an unexplained facility fee. Every finding links directly to the highlighted source line, statutory citation, and neural confidence score — while telemetry confirms zero bytes uploaded.',
    captions: [
      'Loading a $4,820 ER hospital bill — running MiniLM + DeBERTa locally in-browser.',
      'Detected $2,385 in disputable charges: No Surprises Act violation, duplicate CPT 99285 & unbundled labs.',
      'Every finding cites exact statutes & neural scores — telemetry confirms 0 bytes uploaded.',
    ],
  },
  {
    id: 'scene-04',
    kind: 'app-multilingual-letter',
    label: 'Live Demo · Multilingual & Dispute Letter',
    narration:
      'ClearRights is built for every community. With one click, plain-language findings translate into Spanish, French, Chinese, or Arabic with native right-to-left layout support. Next, the Action Plan lays out prioritized steps with downloadable calendar deadline reminders. Finally, the Dispute Letter Studio compiles a customized, law-citing billing dispute letter referencing the exact account number, contested charges, and IRS five-oh-one-r charity care rights — ready to copy, download, or print cleanly to PDF.',
    captions: [
      'One-click translation into Spanish, French, Chinese & Arabic (native RTL layout).',
      'Ordered Action Plan with downloadable .ics deadline calendar reminders.',
      'Dispute Letter Studio drafts a formal, statute-citing appeal ready to copy or print to PDF.',
    ],
  },
  {
    id: 'scene-05',
    kind: 'app-lease-privacy',
    label: 'Live Demo · Lease Defense & PII Shield',
    narration:
      'ClearRights protects tenants and benefit recipients too. Loading a residential lease with an attached three-day notice to quit, the on-device models immediately catch an unenforceable habitability waiver, an illegal zero-notice entry clause, a non-refundable security deposit trap, and an unlawful lockout threat. Toggling the PII Shield masks personal identifiers inline, and the AI Engine drawer lets power users inspect local models or enable redacted Gemini and OpenAI keys.',
    captions: [
      'Switching to a Residential Lease & 3-Day Notice to Quit.',
      'Flags unenforceable habitability waivers, zero-notice entry, deposit traps & illegal lockout threats.',
      'Inline PII Shield masks sensitive IDs; optional BYOK drawer supports redacted Gemini & OpenAI keys.',
    ],
  },
  {
    id: 'scene-06',
    kind: 'slide',
    slideNumber: 6,
    label: 'Real-World Impact',
    narration:
      'Because every model runs client-side in WebAssembly, ClearRights deploys as a free static web app on GitHub Pages with zero backend costs and zero server surveillance. Families, patients, tenants, and legal aid clinics can test it immediately with no account and no API key. ClearRights: read the fine print privately, and fight back with confidence.',
    captions: [
      'Zero backend servers · Free static deployment on GitHub Pages · Zero surveillance.',
      'Immediate protection for patients, tenants, benefits recipients & legal aid clinics.',
      'ClearRights — Read the fine print privately.',
    ],
  },
];
