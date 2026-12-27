/// <reference lib="webworker" />
import { env, pipeline } from '@huggingface/transformers';
import { DOMAIN_PROTOTYPES, PROTECTION_RULES } from './knowledgeBase';
import type { ClauseSpan, DocumentDomain, LanguageCode } from '../types/analysis';

env.allowLocalModels = false;
env.useBrowserCache = true;

const EMBEDDING_MODEL = 'Xenova/all-MiniLM-L6-v2';
const NLI_MODEL = 'Xenova/nli-deberta-v3-xsmall';

const MARIAN_MODELS: Partial<Record<LanguageCode, string>> = {
  es: 'Xenova/opus-mt-en-es',
  ar: 'Xenova/opus-mt-en-ar',
  fr: 'Xenova/opus-mt-en-fr',
  zh: 'Xenova/opus-mt-en-zh',
};

type FeaturePipeline = (
  text: string | string[],
  options?: { pooling?: 'mean' | 'cls' | 'none'; normalize?: boolean }
) => Promise<{ data: Float32Array; dims: number[] }>;

type ZeroShotPipeline = (
  text: string,
  labels: string[],
  options?: { multi_label?: boolean }
) => Promise<{ sequence: string; labels: string[]; scores: number[] }>;

type TranslationPipeline = (
  text: string,
  options?: { max_new_tokens?: number }
) => Promise<Array<{ translation_text: string }> | { translation_text: string }>;

let embedderPromise: Promise<FeaturePipeline> | null = null;
let nliPromise: Promise<ZeroShotPipeline> | null = null;
const translatorPromises = new Map<LanguageCode, Promise<TranslationPipeline>>();

let ruleEmbeddingsCache: Map<string, Float32Array> | null = null;
let domainEmbeddingsCache: Record<DocumentDomain, Float32Array> | null = null;
let lastClauseCache: Array<{ clause: ClauseSpan; vector: Float32Array }> = [];

function postProgress(stage: string, message: string, percent: number, modelFile?: string) {
  self.postMessage({
    type: 'progress',
    payload: { stage, message, percent, modelFile },
  });
}

function dotProduct(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    sum += a[i] * b[i];
  }
  return sum;
}

// Deterministic lexical/char-trigram fallback vector ONLY used if ONNX download is offline/blocked
function fallbackVector(text: string): Float32Array {
  const vec = new Float32Array(384);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  for (const tok of tokens) {
    let h = 2166136261;
    for (let i = 0; i < tok.length; i += 1) {
      h ^= tok.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const idx = Math.abs(h) % 384;
    vec[idx] += 1;
  }
  let norm = 0;
  for (let i = 0; i < 384; i += 1) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < 384; i += 1) vec[i] /= norm;
  return vec;
}

async function getEmbedder(): Promise<FeaturePipeline> {
  if (!embedderPromise) {
    embedderPromise = (async () => {
      postProgress('loading-models', `Loading neural embeddings (${EMBEDDING_MODEL})...`, 30, EMBEDDING_MODEL);
      const pipe = await pipeline('feature-extraction', EMBEDDING_MODEL, {
        dtype: 'q8',
        progress_callback: (info: { status?: string; file?: string; progress?: number }) => {
          if (info.status === 'progress' && typeof info.progress === 'number') {
            postProgress(
              'loading-models',
              `Downloading ${info.file ?? 'MiniLM weights'} (${Math.round(info.progress)}%)...`,
              30 + Math.round(info.progress * 0.18),
              info.file
            );
          }
        },
      });
      return pipe as unknown as FeaturePipeline;
    })();
  }
  return embedderPromise;
}

async function getNliClassifier(): Promise<ZeroShotPipeline> {
  if (!nliPromise) {
    nliPromise = (async () => {
      postProgress('loading-models', `Loading zero-shot risk model (${NLI_MODEL})...`, 50, NLI_MODEL);
      const pipe = await pipeline('zero-shot-classification', NLI_MODEL, {
        dtype: 'q8',
        progress_callback: (info: { status?: string; file?: string; progress?: number }) => {
          if (info.status === 'progress' && typeof info.progress === 'number') {
            postProgress(
              'loading-models',
              `Downloading ${info.file ?? 'DeBERTa NLI weights'} (${Math.round(info.progress)}%)...`,
              50 + Math.round(info.progress * 0.16),
              info.file
            );
          }
        },
      });
      return pipe as unknown as ZeroShotPipeline;
    })();
  }
  return nliPromise;
}

async function embedText(embedder: FeaturePipeline, text: string): Promise<Float32Array> {
  const out = await embedder(text, { pooling: 'mean', normalize: true });
  return new Float32Array(out.data);
}

async function ensurePrototypeVectors(embedder: FeaturePipeline) {
  if (!domainEmbeddingsCache) {
    const entries = await Promise.all(
      (Object.entries(DOMAIN_PROTOTYPES) as Array<[DocumentDomain, string]>).map(async ([domain, proto]) => {
        const vec = await embedText(embedder, proto);
        return [domain, vec] as const;
      })
    );
    domainEmbeddingsCache = Object.fromEntries(entries) as Record<DocumentDomain, Float32Array>;
  }

  if (!ruleEmbeddingsCache) {
    ruleEmbeddingsCache = new Map<string, Float32Array>();
    for (const rule of PROTECTION_RULES) {
      const vec = await embedText(embedder, `${rule.title}. ${rule.semanticAnchor}`);
      ruleEmbeddingsCache.set(rule.id, vec);
    }
  }
}

function selectMmrSummary(
  items: Array<{ clause: ClauseSpan; vector: Float32Array }>,
  docCentroid: Float32Array,
  k = 4
): ClauseSpan[] {
  const candidates = items.filter((item) => item.clause.text.length >= 36);
  const selected: Array<{ clause: ClauseSpan; vector: Float32Array }> = [];
  const used = new Set<string>();
  const lambda = 0.72;

  for (let step = 0; step < Math.min(k, candidates.length); step += 1) {
    let bestScore = -Infinity;
    let bestItem: { clause: ClauseSpan; vector: Float32Array } | null = null;

    for (const cand of candidates) {
      if (used.has(cand.clause.id)) continue;
      const rel = dotProduct(cand.vector, docCentroid);
      let maxSim = 0;
      for (const prev of selected) {
        const sim = dotProduct(cand.vector, prev.vector);
        if (sim > maxSim) maxSim = sim;
      }
      const mmr = lambda * rel - (1 - lambda) * maxSim;
      if (mmr > bestScore) {
        bestScore = mmr;
        bestItem = cand;
      }
    }

    if (bestItem) {
      selected.push(bestItem);
      used.add(bestItem.clause.id);
    }
  }

  return selected
    .sort((a, b) => a.clause.start - b.clause.start)
    .map((item) => item.clause);
}

async function handleAnalyze(requestId: string, clauses: ClauseSpan[], rawText: string) {
  const started = performance.now();
  let engineMode: 'on-device-neural' | 'on-device-hybrid' = 'on-device-neural';
  let deviceBackend: 'wasm' | 'js-fallback' = 'wasm';
  let nliInferences = 0;

  let embedder: FeaturePipeline | null = null;
  let nliClassifier: ZeroShotPipeline | null = null;

  try {
    embedder = await getEmbedder();
    await ensurePrototypeVectors(embedder);
  } catch (err) {
    console.warn('[ClearRights Worker] Neural embedder unavailable, falling back to local hybrid:', err);
    engineMode = 'on-device-hybrid';
    deviceBackend = 'js-fallback';
  }

  if (embedder) {
    try {
      nliClassifier = await getNliClassifier();
    } catch (err) {
      console.warn('[ClearRights Worker] NLI classifier unavailable, continuing with MiniLM embeddings:', err);
      engineMode = 'on-device-hybrid';
    }
  }

  postProgress('embedding', `Embedding ${clauses.length} clauses locally (384-dim vectors)...`, 68);

  const clauseVectors: Array<{ clause: ClauseSpan; vector: Float32Array }> = [];
  const docCentroid = new Float32Array(384);

  for (let i = 0; i < clauses.length; i += 1) {
    const clause = clauses[i];
    const vector = embedder ? await embedText(embedder, clause.text) : fallbackVector(clause.text);
    clauseVectors.push({ clause, vector });
    for (let d = 0; d < 384; d += 1) {
      docCentroid[d] += vector[d];
    }
  }

  let centroidNorm = 0;
  for (let d = 0; d < 384; d += 1) centroidNorm += docCentroid[d] * docCentroid[d];
  centroidNorm = Math.sqrt(centroidNorm) || 1;
  for (let d = 0; d < 384; d += 1) docCentroid[d] /= centroidNorm;

  lastClauseCache = clauseVectors;

  // 1. Classify document domain
  let bestDomain: DocumentDomain = 'medical';
  let bestDomainScore = -1;

  const docSample = rawText.slice(0, 1800);
  const docVec = embedder ? await embedText(embedder, docSample) : fallbackVector(docSample);

  const domainKeywordBoost: Record<DocumentDomain, RegExp> = {
    medical: /\b(CPT|hospital|medical|patient|anesthes|clinic|coinsurance|charity care|501\(r\))\b/gi,
    lease: /\b(landlord|tenant|lease|rent|security deposit|habitability|notice to quit|eviction)\b/gi,
    civic: /\b(medicaid|snap|beneficiary|fair hearing|human services|aid paid pending|medically necessary)\b/gi,
  };

  for (const domain of ['medical', 'lease', 'civic'] as DocumentDomain[]) {
    const protoVec = domainEmbeddingsCache?.[domain] ?? fallbackVector(DOMAIN_PROTOTYPES[domain]);
    const cosine = dotProduct(docVec, protoVec);
    const hits = (rawText.match(domainKeywordBoost[domain]) ?? []).length;
    const combined = cosine + Math.min(0.28, hits * 0.045);
    if (combined > bestDomainScore) {
      bestDomainScore = combined;
      bestDomain = domain;
    }
  }

  const domainConfidence = Math.min(0.99, Math.max(0.62, Number(bestDomainScore.toFixed(2))));

  // 2. Match clauses against domain protection rules via cosine similarity + keyword reinforcement
  const domainRules = PROTECTION_RULES.filter((r) => r.domain === bestDomain);
  const ruleMatches: Array<{
    ruleId: string;
    clauseId: string;
    semanticScore: number;
    keywordHits: number;
    nliScore: number;
    nliLabel: string;
  }> = [];

  for (const rule of domainRules) {
    const ruleVec =
      ruleEmbeddingsCache?.get(rule.id) ?? fallbackVector(`${rule.title}. ${rule.semanticAnchor}`);
    let bestClause: ClauseSpan | null = null;
    let bestRawCosine = -1;
    let bestCombined = -1;
    let bestKeywordHits = 0;

    for (const item of clauseVectors) {
      const cosine = dotProduct(item.vector, ruleVec);
      const lowerClause = item.clause.text.toLowerCase();
      const kwHits = rule.keywords.reduce(
        (acc, kw) => (lowerClause.includes(kw.toLowerCase()) ? acc + 1 : acc),
        0
      );
      const combined = cosine + Math.min(0.26, kwHits * 0.11);
      if (combined > bestCombined) {
        bestCombined = combined;
        bestRawCosine = cosine;
        bestClause = item.clause;
        bestKeywordHits = kwHits;
      }
    }

    const threshold = embedder ? 0.44 : 0.24;
    if (bestClause && (bestCombined >= threshold || bestKeywordHits >= 2)) {
      ruleMatches.push({
        ruleId: rule.id,
        clauseId: bestClause.id,
        semanticScore: Math.min(0.99, Math.max(0.45, Number(bestRawCosine.toFixed(2)))),
        keywordHits: bestKeywordHits,
        nliScore: Math.min(0.96, Math.max(0.55, Number(bestCombined.toFixed(2)))),
        nliLabel: rule.nliHypothesis,
      });
    }
  }

  // 3. Zero-Shot NLI verification on candidate matched clauses
  if (nliClassifier && ruleMatches.length > 0) {
    postProgress(
      'nli-scoring',
      `Verifying ${ruleMatches.length} candidate clauses with DeBERTa zero-shot NLI...`,
      82
    );

    const riskLabels = [
      'unfair financial charge or overcharge',
      'waiver of tenant or patient legal rights',
      'urgent legal or payment deadline threat',
      'patient or resident legal protection right',
      'routine administrative contact header',
    ];

    for (const match of ruleMatches) {
      const clause = clauses.find((c) => c.id === match.clauseId);
      const rule = domainRules.find((r) => r.id === match.ruleId);
      if (!clause || !rule) continue;
      try {
        const res = await nliClassifier(clause.text, riskLabels, { multi_label: true });
        nliInferences += 1;
        // Pick the highest relevant risk/right label score
        let topScore = 0;
        let topLabel = rule.nliHypothesis;
        for (let i = 0; i < res.labels.length; i += 1) {
          if (res.labels[i] === 'routine administrative contact header') continue;
          if (res.scores[i] > topScore) {
            topScore = res.scores[i];
            topLabel = res.labels[i];
          }
        }
        match.nliScore = Number(Math.max(0.51, topScore).toFixed(2));
        match.nliLabel = topLabel;
      } catch {
        // Keep semantic score fallback
      }
    }
  }

  // 4. Extractive MMR summary from neural embeddings
  const mmrClauses = selectMmrSummary(clauseVectors, docCentroid, 4);

  const totalAnalysisMs = Math.round(performance.now() - started);
  postProgress('complete', 'On-device AI analysis complete.', 100);

  self.postMessage({
    type: 'analyze-result',
    requestId,
    payload: {
      domain: bestDomain,
      domainConfidence,
      ruleMatches,
      mmrSummaryClauses: mmrClauses.map((c) => c.id),
      telemetry: {
        engineMode,
        embeddingModel: EMBEDDING_MODEL,
        nliModel: nliClassifier ? NLI_MODEL : 'disabled (semantic-only)',
        embeddingDims: 384,
        clausesEmbedded: clauses.length,
        nliInferences,
        totalAnalysisMs,
        networkBytesUploaded: 0,
        deviceBackend,
      },
    },
  });
}

async function handleQuery(requestId: string, question: string) {
  let embedder: FeaturePipeline | null = null;
  try {
    embedder = await getEmbedder();
  } catch {
    embedder = null;
  }

  const qVec = embedder ? await embedText(embedder, question) : fallbackVector(question);
  const scored = lastClauseCache
    .map((item) => ({
      clauseId: item.clause.id,
      quote: item.clause.text,
      score: Number(Math.max(0, dotProduct(qVec, item.vector)).toFixed(2)),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  self.postMessage({
    type: 'query-result',
    requestId,
    payload: { matches: scored },
  });
}

async function getTranslator(lang: LanguageCode): Promise<TranslationPipeline> {
  const modelId = MARIAN_MODELS[lang];
  if (!modelId) throw new Error(`No on-device MarianMT model configured for ${lang}`);
  let existing = translatorPromises.get(lang);
  if (!existing) {
    existing = (async () => {
      postProgress('translating', `Loading on-device neural translator (${modelId})...`, 20, modelId);
      const pipe = await pipeline('translation', modelId, {
        dtype: 'q8',
        progress_callback: (info: { status?: string; file?: string; progress?: number }) => {
          if (info.status === 'progress' && typeof info.progress === 'number') {
            postProgress(
              'translating',
              `Downloading ${modelId} (${Math.round(info.progress)}%)...`,
              20 + Math.round(info.progress * 0.5),
              info.file
            );
          }
        },
      });
      return pipe as unknown as TranslationPipeline;
    })();
    translatorPromises.set(lang, existing);
  }
  return existing;
}

async function handleTranslate(requestId: string, language: LanguageCode, texts: string[]) {
  const modelId = MARIAN_MODELS[language] ?? 'none';
  try {
    const translator = await getTranslator(language);
    const outputs: string[] = [];
    for (let i = 0; i < texts.length; i += 1) {
      postProgress(
        'translating',
        `Translating on-device (${i + 1}/${texts.length})...`,
        72 + Math.round(((i + 1) / texts.length) * 26),
        modelId
      );
      const res = await translator(texts[i], { max_new_tokens: 180 });
      const translated = Array.isArray(res) ? res[0]?.translation_text : res?.translation_text;
      outputs.push(translated?.trim() || texts[i]);
    }
    self.postMessage({
      type: 'translate-result',
      requestId,
      payload: { ok: true, modelId, translations: outputs },
    });
  } catch (err) {
    self.postMessage({
      type: 'translate-result',
      requestId,
      payload: {
        ok: false,
        modelId,
        error: err instanceof Error ? err.message : 'On-device translation failed',
      },
    });
  }
}

self.onmessage = async (event: MessageEvent) => {
  const { type, requestId, payload } = event.data;
  try {
    if (type === 'analyze') {
      await handleAnalyze(requestId, payload.clauses, payload.rawText);
    } else if (type === 'query') {
      await handleQuery(requestId, payload.question);
    } else if (type === 'translate') {
      await handleTranslate(requestId, payload.language, payload.texts);
    }
  } catch (err) {
    self.postMessage({
      type: 'error',
      requestId,
      error: err instanceof Error ? err.message : 'Worker processing failed',
    });
  }
};
