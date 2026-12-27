import { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { IntakeStudio } from './components/IntakeStudio';
import { DocumentViewer } from './components/DocumentViewer';
import { DefenseWorkbench } from './components/DefenseWorkbench';
import { SettingsModal } from './components/SettingsModal';
import { Toast } from './components/Toast';
import { parseImageUrlWithOcr, parseUploadedFile, type ParsedDocument } from './ai/documentParser';
import {
  analyzeParsedDocument,
  askDocumentQuestion,
  translateAnalysisBundle,
} from './ai/analyzerService';
import type { SampleDocument } from './data/sampleDocuments';
import type {
  AnalysisProgress,
  AnalysisResult,
  ByokConfig,
  DocumentMetadata,
  LanguageCode,
  QAItem,
  TranslatedBundle,
} from './types/analysis';

const SESSION_BYOK_KEY = 'clearrights_byok_session';

function loadInitialByok(): ByokConfig {
  try {
    const raw = sessionStorage.getItem(SESSION_BYOK_KEY);
    if (raw) return JSON.parse(raw) as ByokConfig;
  } catch {
    // Ignore storage read errors
  }
  return {
    enabled: false,
    provider: 'gemini',
    apiKey: '',
    redactPiiBeforeSend: true,
  };
}

export default function App() {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState<AnalysisProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [activeFlagId, setActiveFlagId] = useState<string | null>(null);
  const [piiMasked, setPiiMasked] = useState(false);
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [translated, setTranslated] = useState<TranslatedBundle | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [byok, setByok] = useState<ByokConfig>(loadInitialByok);

  const [qaHistory, setQaHistory] = useState<QAItem[]>([]);
  const [isAsking, setIsAsking] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const settingsButtonRef = useRef<HTMLButtonElement | null>(null);
  const workspaceRef = useRef<HTMLElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_BYOK_KEY, JSON.stringify(byok));
    } catch {
      // Ignore storage write errors
    }
  }, [byok]);

  const runAnalysisPipeline = async (loader: () => Promise<ParsedDocument>) => {
    setError(null);
    setIsAnalyzing(true);
    setProgress({ stage: 'parsing', message: 'Preparing document locally...', percent: 6 });

    try {
      const parsed = await loader();
      if (!parsed.rawText || parsed.rawText.trim().length < 20) {
        throw new Error(
          'Could not read enough text from this document. Try a clearer scan or paste the text directly.'
        );
      }
      const result = await analyzeParsedDocument(parsed, setProgress);
      setAnalysis(result);
      setActiveFlagId(result.flags[0]?.id ?? null);
      setLanguage('en');
      setTranslated(null);
      setQaHistory([]);
      setPiiMasked(false);
      requestAnimationFrame(() => {
        workspaceRef.current?.focus();
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze document.');
    } finally {
      setIsAnalyzing(false);
      setProgress(null);
    }
  };

  const handleSubmitFile = (file: File) => {
    void runAnalysisPipeline(() => parseUploadedFile(file, setProgress));
  };

  const handleSubmitText = (title: string, text: string) => {
    void runAnalysisPipeline(async () => ({
      title,
      rawText: text,
      sourceType: 'text',
      ocrUsed: false,
    }));
  };

  const handleSelectSample = (sample: SampleDocument, useImageOcr = false) => {
    if (useImageOcr && sample.imageSampleUrl) {
      void runAnalysisPipeline(() =>
        parseImageUrlWithOcr(sample.imageSampleUrl!, `${sample.title} (Scanned Image OCR)`, setProgress)
      );
      return;
    }

    void runAnalysisPipeline(async () => ({
      title: sample.title,
      rawText: sample.text,
      sourceType: 'sample',
      sourcePreviewUrl: sample.imageSampleUrl,
      ocrUsed: false,
    }));
  };

  const handleLanguageChange = async (nextLang: LanguageCode) => {
    setLanguage(nextLang);
    if (!analysis || nextLang === 'en') {
      setTranslated(null);
      return;
    }
    setIsTranslating(true);
    try {
      const bundle = await translateAnalysisBundle(analysis, nextLang, byok);
      setTranslated(bundle);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleTogglePii = () => {
    setPiiMasked((prev) => {
      const next = !prev;
      const count = analysis?.piiEntities.length ?? 0;
      if (next) {
        showToast(
          count > 0
            ? `PII Shield enabled — ${count} personal identifier(s) masked locally.`
            : 'PII Shield enabled — no sensitive IDs detected in this text.'
        );
      } else {
        showToast('PII Shield turned off.');
      }
      return next;
    });
  };

  const handleToggleFlagInLetter = (flagId: string) => {
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            flags: prev.flags.map((f) =>
              f.id === flagId ? { ...f, includedInLetter: !f.includedInLetter } : f
            ),
          }
        : prev
    );
  };

  const handleToggleActionDone = (actionId: string) => {
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            actions: prev.actions.map((a) =>
              a.id === actionId ? { ...a, completed: !a.completed } : a
            ),
          }
        : prev
    );
  };

  const handleUpdateMetadata = (patch: Partial<DocumentMetadata>) => {
    setAnalysis((prev) =>
      prev ? { ...prev, metadata: { ...prev.metadata, ...patch } } : prev
    );
  };

  const handleAskQuestion = async (question: string) => {
    if (!analysis) return;
    setIsAsking(true);
    try {
      const item = await askDocumentQuestion(analysis, question, byok);
      setQaHistory((prev) => [item, ...prev]);
    } finally {
      setIsAsking(false);
    }
  };

  const handleNewDocument = () => {
    setAnalysis(null);
    setActiveFlagId(null);
    setLanguage('en');
    setTranslated(null);
    setQaHistory([]);
    setError(null);
  };

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Header
        hasAnalysis={Boolean(analysis)}
        telemetry={analysis?.telemetry}
        language={language}
        isTranslating={isTranslating}
        piiMasked={piiMasked}
        piiCount={analysis?.piiEntities.length ?? 0}
        byok={byok}
        settingsButtonRef={settingsButtonRef}
        onLanguageChange={handleLanguageChange}
        onTogglePii={handleTogglePii}
        onOpenSettings={() => setSettingsOpen(true)}
        onNewDocument={handleNewDocument}
      />

      {!analysis ? (
        <IntakeStudio
          isAnalyzing={isAnalyzing}
          progress={progress}
          error={error}
          onSubmitFile={handleSubmitFile}
          onSubmitText={handleSubmitText}
          onSelectSample={handleSelectSample}
        />
      ) : (
        <main
          id="main-content"
          ref={workspaceRef}
          tabIndex={-1}
          aria-label="Document analysis workspace"
          className="mx-auto max-w-[1440px] px-4 py-6 outline-none sm:px-6"
        >
          <div className="grid items-start gap-6 lg:grid-cols-12">
            <div className="panel-enter min-w-0 lg:col-span-5">
              <DocumentViewer
                analysis={analysis}
                activeFlagId={activeFlagId}
                piiMasked={piiMasked}
                onSelectFlag={setActiveFlagId}
              />
            </div>
            <div className="panel-enter-delayed min-w-0 lg:col-span-7">
              <DefenseWorkbench
                analysis={analysis}
                activeFlagId={activeFlagId}
                language={language}
                translated={translated}
                isTranslating={isTranslating}
                byok={byok}
                qaHistory={qaHistory}
                isAsking={isAsking}
                onSelectFlag={setActiveFlagId}
                onToggleFlagInLetter={handleToggleFlagInLetter}
                onToggleActionDone={handleToggleActionDone}
                onUpdateMetadata={handleUpdateMetadata}
                onAskQuestion={handleAskQuestion}
                onNotify={showToast}
              />
            </div>
          </div>
        </main>
      )}

      <SettingsModal
        open={settingsOpen}
        byok={byok}
        telemetry={analysis?.telemetry}
        returnFocusRef={settingsButtonRef}
        onChangeByok={setByok}
        onClose={() => setSettingsOpen(false)}
      />

      <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />
    </div>
  );
}
