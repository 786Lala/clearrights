export type DocumentDomain = 'medical' | 'lease' | 'civic';

export type Severity = 'critical' | 'caution' | 'protected';

export type LanguageCode = 'en' | 'es' | 'ar' | 'fr' | 'zh';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
  marianModelId?: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  {
    code: 'es',
    label: 'Spanish',
    nativeLabel: 'Español',
    dir: 'ltr',
    marianModelId: 'Xenova/opus-mt-en-es',
  },
  {
    code: 'ar',
    label: 'Arabic',
    nativeLabel: 'العربية',
    dir: 'rtl',
    marianModelId: 'Xenova/opus-mt-en-ar',
  },
  {
    code: 'fr',
    label: 'French',
    nativeLabel: 'Français',
    dir: 'ltr',
    marianModelId: 'Xenova/opus-mt-en-fr',
  },
  {
    code: 'zh',
    label: 'Chinese',
    nativeLabel: '中文',
    dir: 'ltr',
    marianModelId: 'Xenova/opus-mt-en-zh',
  },
];

export interface ClauseSpan {
  id: string;
  text: string;
  start: number;
  end: number;
  lineNumber: number;
}

export type PiiType = 'ssn' | 'account' | 'email' | 'phone' | 'dob' | 'address';

export interface PiiEntity {
  id: string;
  type: PiiType;
  label: string;
  value: string;
  masked: string;
  start: number;
  end: number;
}

export type EvidenceSource =
  | 'semantic-embedding'
  | 'zero-shot-nli'
  | 'billing-code-audit'
  | 'deadline-parser';

export interface RuleDefinition {
  id: string;
  domain: DocumentDomain;
  severity: Severity;
  title: string;
  category: string;
  semanticAnchor: string;
  keywords: string[];
  nliHypothesis: string;
  plainExplanation: string;
  statutoryCitation: string;
  recommendedAction: string;
  actionPriority: 'immediate' | 'soon' | 'optional';
  letterParagraphTemplate: string;
  isDisputableCharge?: boolean;
}

export interface DetectedFlag {
  id: string;
  ruleId: string;
  domain: DocumentDomain;
  severity: Severity;
  category: string;
  title: string;
  clauseId: string;
  quotedText: string;
  start: number;
  end: number;
  plainExplanation: string;
  statutoryCitation: string;
  recommendedAction: string;
  letterParagraph: string;
  estimatedImpactUsd?: number;
  deadlineDays?: number;
  deadlineText?: string;
  semanticScore: number;
  nliScore: number;
  nliLabel: string;
  evidenceSources: EvidenceSource[];
  includedInLetter: boolean;
}

export interface ActionStep {
  id: string;
  order: number;
  title: string;
  detail: string;
  priority: 'immediate' | 'soon' | 'optional';
  deadlineDays?: number;
  statutoryCitation?: string;
  completed: boolean;
}

export interface DocumentMetadata {
  recipientOrg: string;
  accountOrCaseId: string;
  documentDate: string;
  totalBilledUsd?: number;
  senderName: string;
  senderAddress: string;
}

export interface ModelTelemetry {
  engineMode: 'on-device-neural' | 'on-device-hybrid' | 'byok-enhanced';
  embeddingModel: string;
  nliModel: string;
  ocrUsed: boolean;
  ocrConfidence?: number;
  ocrMs?: number;
  embeddingDims: number;
  clausesEmbedded: number;
  nliInferences: number;
  totalAnalysisMs: number;
  networkBytesUploaded: number;
  deviceBackend: 'webgpu' | 'wasm' | 'js-fallback';
}

export interface TranslatedFlagText {
  title: string;
  plainExplanation: string;
  recommendedAction: string;
}

export interface TranslatedActionText {
  title: string;
  detail: string;
}

export interface TranslatedBundle {
  language: LanguageCode;
  method: 'marian-mt-on-device' | 'byok-llm' | 'structured-offline';
  modelId: string;
  summaryHeadline: string;
  summaryBullets: string[];
  flags: Record<string, TranslatedFlagText>;
  actions: Record<string, TranslatedActionText>;
}

export interface AnalysisResult {
  documentId: string;
  title: string;
  sourceType: 'text' | 'image-ocr' | 'pdf' | 'sample';
  sourcePreviewUrl?: string;
  domain: DocumentDomain;
  domainConfidence: number;
  rawText: string;
  redactedText: string;
  clauses: ClauseSpan[];
  piiEntities: PiiEntity[];
  flags: DetectedFlag[];
  actions: ActionStep[];
  summaryHeadline: string;
  summaryBullets: string[];
  originalReadingGrade: number;
  plainReadingGrade: number;
  totalDisputableUsd: number;
  urgentDeadlineDays?: number;
  metadata: DocumentMetadata;
  telemetry: ModelTelemetry;
}

export interface AnalysisProgress {
  stage:
    | 'parsing'
    | 'ocr'
    | 'loading-models'
    | 'embedding'
    | 'nli-scoring'
    | 'synthesizing'
    | 'translating'
    | 'complete';
  message: string;
  percent: number;
  modelFile?: string;
}

export interface ByokConfig {
  enabled: boolean;
  provider: 'gemini' | 'openai';
  apiKey: string;
  redactPiiBeforeSend: boolean;
}

export interface QAItem {
  id: string;
  question: string;
  answer: string;
  citations: Array<{
    clauseId: string;
    quote: string;
    score: number;
  }>;
  mode: 'local-vector-rag' | 'byok-llm';
  timestamp: number;
}
