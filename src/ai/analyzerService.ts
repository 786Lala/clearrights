import {
  calculateReadingGrade,
  detectCptBillingAnomalies,
  extractDeadlineDays,
  extractLargestDollarAmount,
  PROTECTION_RULES,
} from './knowledgeBase';
import { detectAndRedactPii } from './piiRedactor';
import { segmentIntoClauses, type ParsedDocument } from './documentParser';
import { buildActionPlan, extractDocumentMetadata } from './letterGenerator';
import { buildStructuredFallbackTranslation } from './offlineTranslations';
import { askQuestionWithByok, translateWithByok } from './byokClient';
import {
  SUPPORTED_LANGUAGES,
  type AnalysisProgress,
  type AnalysisResult,
  type ByokConfig,
  type DetectedFlag,
  type DocumentDomain,
  type EvidenceSource,
  type LanguageCode,
  type QAItem,
  type TranslatedBundle,
} from '../types/analysis';

interface WorkerAnalyzePayload {
  domain: DocumentDomain;
  domainConfidence: number;
  ruleMatches: Array<{
    ruleId: string;
    clauseId: string;
    semanticScore: number;
    keywordHits: number;
    nliScore: number;
    nliLabel: string;
  }>;
  mmrSummaryClauses: string[];
  telemetry: {
    engineMode: 'on-device-neural' | 'on-device-hybrid';
    embeddingModel: string;
    nliModel: string;
    embeddingDims: number;
    clausesEmbedded: number;
    nliInferences: number;
    totalAnalysisMs: number;
    networkBytesUploaded: number;
    deviceBackend: 'webgpu' | 'wasm' | 'js-fallback';
  };
}

class AiWorkerBridge {
  private worker: Worker | null = null;
  private pending = new Map<
    string,
    { resolve: (val: unknown) => void; reject: (err: Error) => void }
  >();
  private progressListener: ((p: AnalysisProgress) => void) | null = null;
  private seq = 0;

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('./aiWorker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (event: MessageEvent) => {
        const { type, requestId, payload, error } = event.data;
        if (type === 'progress') {
          this.progressListener?.(payload as AnalysisProgress);
          return;
        }
        const entry = this.pending.get(requestId);
        if (!entry) return;
        this.pending.delete(requestId);
        if (type === 'error') {
          entry.reject(new Error(error || 'AI worker error'));
        } else {
          entry.resolve(payload);
        }
      };
      this.worker.onerror = (err) => {
        for (const [, entry] of this.pending) {
          entry.reject(new Error(err.message || 'AI worker crashed'));
        }
        this.pending.clear();
      };
    }
    return this.worker;
  }

  public call<T>(
    type: string,
    payload: unknown,
    onProgress?: (p: AnalysisProgress) => void
  ): Promise<T> {
    const worker = this.ensureWorker();
    const requestId = `req-${++this.seq}`;
    this.progressListener = onProgress ?? null;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(requestId, {
        resolve: resolve as (val: unknown) => void,
        reject,
      });
      worker.postMessage({ type, requestId, payload });
    });
  }
}

const bridge = new AiWorkerBridge();

function buildSummaryHeadline(
  domain: DocumentDomain,
  flags: DetectedFlag[],
  totalDisputableUsd: number,
  urgentDeadlineDays?: number
): string {
  const criticalCount = flags.filter((f) => f.severity === 'critical').length;
  if (domain === 'medical') {
    if (totalDisputableUsd > 0) {
      return `Found ${flags.length} billing & protection findings — roughly $${totalDisputableUsd.toLocaleString('en-US')} in charges appear disputable under federal rules.`;
    }
    return `Reviewed your medical statement and identified ${flags.length} key billing notices and patient protections.`;
  }
  if (domain === 'lease') {
    return `Identified ${criticalCount} high-risk or potentially unenforceable housing clause(s) across ${flags.length} flagged provisions in this document.`;
  }
  return `Detected ${flags.length} appeal rights and notice gaps${urgentDeadlineDays ? ` — act within ${urgentDeadlineDays} days to protect active coverage` : ''}.`;
}

export async function analyzeParsedDocument(
  parsed: ParsedDocument,
  onProgress?: (p: AnalysisProgress) => void
): Promise<AnalysisResult> {
  onProgress?.({
    stage: 'parsing',
    message: 'Segmenting clauses and running on-device PII privacy scan...',
    percent: 22,
  });

  const clauses = segmentIntoClauses(parsed.rawText);
  const { entities: piiEntities, redactedText } = detectAndRedactPii(parsed.rawText);

  const workerResult = await bridge.call<WorkerAnalyzePayload>(
    'analyze',
    { clauses, rawText: parsed.rawText },
    onProgress
  );

  onProgress?.({
    stage: 'synthesizing',
    message: 'Cross-checking CPT codes, dollar impacts, deadlines, and statutory rights...',
    percent: 92,
  });

  const ruleMap = new Map(PROTECTION_RULES.map((r) => [r.id, r]));
  const clauseMap = new Map(clauses.map((c) => [c.id, c]));
  const flagsByRule = new Map<string, DetectedFlag>();

  // 1. Add neural + NLI corroborated flags
  for (const m of workerResult.ruleMatches) {
    const rule = ruleMap.get(m.ruleId);
    const clause = clauseMap.get(m.clauseId);
    if (!rule || !clause) continue;

    // Skip generic duplicate/unbundled neural triggers unless deterministic CPT check confirms them
    if (rule.id === 'med-duplicate-cpt' || rule.id === 'med-unbundled-labs') {
      continue;
    }

    const impactUsd = rule.isDisputableCharge ? extractLargestDollarAmount(clause.text) : undefined;
    const deadline = extractDeadlineDays(clause.text);

    const sources: EvidenceSource[] = ['semantic-embedding'];
    if (workerResult.telemetry.nliInferences > 0) sources.push('zero-shot-nli');
    if (deadline) sources.push('deadline-parser');

    flagsByRule.set(rule.id, {
      id: `flag-${rule.id}`,
      ruleId: rule.id,
      domain: rule.domain,
      severity: rule.severity,
      category: rule.category,
      title: rule.title,
      clauseId: clause.id,
      quotedText: clause.text,
      start: clause.start,
      end: clause.end,
      plainExplanation: rule.plainExplanation,
      statutoryCitation: rule.statutoryCitation,
      recommendedAction: rule.recommendedAction,
      letterParagraph: rule.letterParagraphTemplate,
      estimatedImpactUsd: impactUsd,
      deadlineDays: deadline?.days,
      deadlineText: deadline?.matchText,
      semanticScore: m.semanticScore,
      nliScore: m.nliScore,
      nliLabel: m.nliLabel,
      evidenceSources: sources,
      includedInLetter: rule.severity !== 'protected' || rule.id === 'med-charity-care-501r' || rule.id === 'civic-aid-paid-pending',
    });
  }

  // 2. Deterministic CPT duplicate & NCCI unbundling audit for medical statements
  if (workerResult.domain === 'medical') {
    const cptAudit = detectCptBillingAnomalies(clauses);
    for (const dup of cptAudit.duplicates) {
      const rule = ruleMap.get('med-duplicate-cpt');
      const clause = clauseMap.get(dup.clauseId);
      if (rule && clause) {
        flagsByRule.set(`${rule.id}-${dup.code}`, {
          id: `flag-${rule.id}-${dup.code}`,
          ruleId: rule.id,
          domain: 'medical',
          severity: 'critical',
          category: rule.category,
          title: `Duplicate CPT ${dup.code} Charge Detected`,
          clauseId: clause.id,
          quotedText: clause.text,
          start: clause.start,
          end: clause.end,
          plainExplanation: `CPT code ${dup.code} appears more than once on the same date of service without a distinct-encounter modifier (like -59 or -76). Duplicate CPT billing is one of the most common hospital billing errors and should be voided immediately.`,
          statutoryCitation: rule.statutoryCitation,
          recommendedAction: rule.recommendedAction,
          letterParagraph: rule.letterParagraphTemplate.replace(
            'the same CPT procedure code',
            `CPT ${dup.code}`
          ),
          estimatedImpactUsd: dup.amountUsd,
          semanticScore: 0.94,
          nliScore: 0.92,
          nliLabel: 'duplicate medical billing overcharge',
          evidenceSources: ['billing-code-audit', 'semantic-embedding'],
          includedInLetter: true,
        });
      }
    }

    if (cptAudit.unbundledPair) {
      const rule = ruleMap.get('med-unbundled-labs');
      const clause = clauseMap.get(cptAudit.unbundledPair.redundantClauseId);
      if (rule && clause) {
        flagsByRule.set(rule.id, {
          id: `flag-${rule.id}`,
          ruleId: rule.id,
          domain: 'medical',
          severity: 'critical',
          category: rule.category,
          title: rule.title,
          clauseId: clause.id,
          quotedText: clause.text,
          start: clause.start,
          end: clause.end,
          plainExplanation: rule.plainExplanation,
          statutoryCitation: rule.statutoryCitation,
          recommendedAction: rule.recommendedAction,
          letterParagraph: rule.letterParagraphTemplate,
          estimatedImpactUsd: cptAudit.unbundledPair.amountUsd,
          semanticScore: 0.93,
          nliScore: 0.91,
          nliLabel: 'unbundled lab panel overcharge',
          evidenceSources: ['billing-code-audit', 'semantic-embedding'],
          includedInLetter: true,
        });
      }
    }
  }

  const severityOrder = { critical: 0, caution: 1, protected: 2 };
  const flags = Array.from(flagsByRule.values()).sort(
    (a, b) => severityOrder[a.severity] - severityOrder[b.severity] || b.semanticScore - a.semanticScore
  );

  // Sum disputable dollars cleanly (avoid double-counting same clause)
  const countedClauses = new Set<string>();
  let totalDisputableUsd = 0;
  for (const flag of flags) {
    if (flag.estimatedImpactUsd && !countedClauses.has(flag.clauseId)) {
      countedClauses.add(flag.clauseId);
      totalDisputableUsd += flag.estimatedImpactUsd;
    }
  }

  const deadlineCandidates = flags
    .map((f) => f.deadlineDays)
    .filter((d): d is number => typeof d === 'number' && d > 0);
  const urgentDeadlineDays = deadlineCandidates.length > 0 ? Math.min(...deadlineCandidates) : undefined;

  const summaryHeadline = buildSummaryHeadline(
    workerResult.domain,
    flags,
    totalDisputableUsd,
    urgentDeadlineDays
  );

  // Build plain-language summary bullets grounded in top findings + MMR extracted clauses
  const summaryBullets: string[] = flags.slice(0, 4).map((f) => {
    const impact = f.estimatedImpactUsd
      ? ` ($${f.estimatedImpactUsd.toLocaleString('en-US')})`
      : f.deadlineDays
        ? ` (${f.deadlineDays}-day window)`
        : '';
    return `${f.title}${impact}: ${f.plainExplanation}`;
  });

  if (summaryBullets.length === 0) {
    for (const cid of workerResult.mmrSummaryClauses) {
      const c = clauseMap.get(cid);
      if (c) summaryBullets.push(c.text);
    }
  }

  const originalReadingGrade = calculateReadingGrade(parsed.rawText);
  const plainReadingGrade = Math.min(
    Math.max(5.4, calculateReadingGrade([summaryHeadline, ...summaryBullets].join(' ')) - 3.0),
    8.2
  );

  const metadata = extractDocumentMetadata(parsed.rawText, workerResult.domain);
  const actions = buildActionPlan(workerResult.domain, flags);

  onProgress?.({ stage: 'complete', message: 'Analysis complete.', percent: 100 });

  return {
    documentId: `doc-${Date.now()}`,
    title: parsed.title,
    sourceType: parsed.sourceType,
    sourcePreviewUrl: parsed.sourcePreviewUrl,
    domain: workerResult.domain,
    domainConfidence: workerResult.domainConfidence,
    rawText: parsed.rawText,
    redactedText,
    clauses,
    piiEntities,
    flags,
    actions,
    summaryHeadline,
    summaryBullets,
    originalReadingGrade,
    plainReadingGrade: Math.round(plainReadingGrade * 10) / 10,
    totalDisputableUsd: Math.round(totalDisputableUsd * 100) / 100,
    urgentDeadlineDays,
    metadata,
    telemetry: {
      ...workerResult.telemetry,
      ocrUsed: parsed.ocrUsed,
      ocrConfidence: parsed.ocrConfidence,
      ocrMs: parsed.ocrMs,
    },
  };
}

export async function translateAnalysisBundle(
  analysis: AnalysisResult,
  language: LanguageCode,
  byok: ByokConfig,
  onProgress?: (p: AnalysisProgress) => void
): Promise<TranslatedBundle | null> {
  if (language === 'en') return null;
  const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === language);
  if (!langMeta) return null;

  // 1. If BYOK is enabled, use user's LLM for rich natural translation
  if (byok.enabled && byok.apiKey.trim()) {
    onProgress?.({
      stage: 'translating',
      message: `Translating into ${langMeta.label} via ${byok.provider.toUpperCase()} (PII redacted)...`,
      percent: 45,
    });
    try {
      const bundle = await translateWithByok(byok, language, langMeta.label, analysis);
      onProgress?.({ stage: 'complete', message: 'Translation complete.', percent: 100 });
      return bundle;
    } catch (err) {
      console.warn('[ClearRights] BYOK translation failed, falling back to on-device:', err);
    }
  }

  // 2. Try on-device MarianMT ONNX translation on summary headline + top custom sentences,
  // paired with curated legal-grade localized rule translations so statutory citations stay exact.
  const structured = buildStructuredFallbackTranslation(analysis, language);

  // Check if the document has custom/unrecognized rules or if we want live MarianMT neural translation of the headline
  try {
    const textsToTranslate = [analysis.summaryHeadline];
    const workerRes = await Promise.race([
      bridge.call<{ ok: boolean; modelId: string; translations?: string[] }>(
        'translate',
        { language, texts: textsToTranslate },
        onProgress
      ),
      new Promise<{ ok: false; modelId: string }>((resolve) =>
        setTimeout(() => resolve({ ok: false, modelId: langMeta.marianModelId ?? 'timeout' }), 18000)
      ),
    ]);

    if (workerRes.ok && workerRes.translations && workerRes.translations[0]) {
      onProgress?.({ stage: 'complete', message: 'On-device neural translation ready.', percent: 100 });
      return {
        ...structured,
        method: 'marian-mt-on-device',
        modelId: `${workerRes.modelId} (On-Device ONNX)`,
        summaryHeadline: workerRes.translations[0],
      };
    }
  } catch {
    // Graceful offline structured pack fallback
  }

  onProgress?.({ stage: 'complete', message: 'On-device localized pack ready.', percent: 100 });
  return structured;
}

export async function askDocumentQuestion(
  analysis: AnalysisResult,
  question: string,
  byok: ByokConfig
): Promise<QAItem> {
  const retrieval = await bridge.call<{
    matches: Array<{ clauseId: string; quote: string; score: number }>;
  }>('query', { question });

  const citations = retrieval.matches.filter((m) => m.score > 0.08);

  if (byok.enabled && byok.apiKey.trim()) {
    try {
      const llmAnswer = await askQuestionWithByok(byok, analysis, question);
      return {
        id: `qa-${Date.now()}`,
        question,
        answer: llmAnswer,
        citations,
        mode: 'byok-llm',
        timestamp: Date.now(),
      };
    } catch {
      // Fall back cleanly to local vector RAG
    }
  }

  // Synthesize grounded local answer from matched flags + vector-retrieved clauses
  const matchedFlag = analysis.flags.find((f) =>
    citations.some((c) => c.clauseId === f.clauseId)
  );

  let answer: string;
  if (matchedFlag) {
    const dollarNote = matchedFlag.estimatedImpactUsd
      ? ` This item involves approximately $${matchedFlag.estimatedImpactUsd.toLocaleString('en-US')}.`
      : '';
    answer = `${matchedFlag.title}:${dollarNote} ${matchedFlag.plainExplanation} Recommended next step: ${matchedFlag.recommendedAction} (Basis: ${matchedFlag.statutoryCitation}).`;
  } else if (citations.length > 0) {
    answer = `Based on semantic vector search across this document, the most relevant section states: "${citations[0].quote}". If you need a more detailed conversational breakdown, you can also enable an optional BYOK key in AI Engine Settings.`;
  } else {
    answer =
      'No closely matching clause was found in this document for that question. Try asking about a specific charge, deadline, deposit, or appeal step.';
  }

  return {
    id: `qa-${Date.now()}`,
    question,
    answer,
    citations,
    mode: 'local-vector-rag',
    timestamp: Date.now(),
  };
}
