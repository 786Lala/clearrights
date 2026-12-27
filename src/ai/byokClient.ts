import type {
  AnalysisResult,
  ByokConfig,
  LanguageCode,
  SUPPORTED_LANGUAGES,
  TranslatedBundle,
} from '../types/analysis';

async function callProvider(config: ByokConfig, systemPrompt: string, userPrompt: string): Promise<string> {
  if (!config.apiKey.trim()) {
    throw new Error('Please enter an API key in AI Engine Settings.');
  }

  if (config.provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(config.apiKey.trim())}`;
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.25, maxOutputTokens: 1200 },
      }),
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Gemini API error (${resp.status}): ${errText.slice(0, 180)}`);
    }
    const json = await resp.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned an empty response.');
    return text.trim();
  }

  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.25,
      max_tokens: 1200,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`OpenAI API error (${resp.status}): ${errText.slice(0, 180)}`);
  }
  const json = await resp.json();
  const text = json?.choices?.[0]?.message?.content;
  if (!text) throw new Error('OpenAI returned an empty response.');
  return text.trim();
}

export async function testByokConnection(config: ByokConfig): Promise<string> {
  return callProvider(
    config,
    'You are a concise connection check assistant.',
    'Reply with exactly: Connection verified.'
  );
}

export async function askQuestionWithByok(
  config: ByokConfig,
  analysis: AnalysisResult,
  question: string
): Promise<string> {
  const docText = config.redactPiiBeforeSend ? analysis.redactedText : analysis.rawText;
  const flagSummary = analysis.flags
    .map((f) => `- ${f.title} (${f.statutoryCitation}): ${f.plainExplanation}`)
    .join('\n');

  return callProvider(
    config,
    'You are ClearRights, an empathetic plain-language legal & medical billing advocate. Answer clearly at a 6th-grade reading level in 3–5 short sentences. Cite specific lines from the document. Remind the user this is educational information, not formal legal representation.',
    `DOCUMENT (${config.redactPiiBeforeSend ? 'PII REDACTED' : 'RAW'}):\n${docText.slice(0, 5000)}\n\nFLAGGED ISSUES:\n${flagSummary}\n\nUSER QUESTION: ${question}`
  );
}

export async function polishLetterWithByok(
  config: ByokConfig,
  draftLetter: string
): Promise<string> {
  return callProvider(
    config,
    'You are an experienced consumer-rights and healthcare billing advocate. Refine the following formal dispute/appeal letter so it is clear, authoritative, polite, and preserves every dollar amount, date, account placeholder, and statutory citation verbatim. Return only the finalized letter text.',
    draftLetter
  );
}

export async function translateWithByok(
  config: ByokConfig,
  targetLang: LanguageCode,
  languageLabel: (typeof SUPPORTED_LANGUAGES)[number]['label'],
  analysis: AnalysisResult
): Promise<TranslatedBundle> {
  const payload = {
    summaryHeadline: analysis.summaryHeadline,
    summaryBullets: analysis.summaryBullets,
    flags: Object.fromEntries(
      analysis.flags.map((f) => [
        f.id,
        {
          title: f.title,
          plainExplanation: f.plainExplanation,
          recommendedAction: f.recommendedAction,
        },
      ])
    ),
    actions: Object.fromEntries(
      analysis.actions.map((a) => [a.id, { title: a.title, detail: a.detail }])
    ),
  };

  const raw = await callProvider(
    config,
    `Translate all human-readable string values in the JSON object into clear, compassionate ${languageLabel}. Preserve all JSON keys, dollar numbers, and statute numbers accurately. Return ONLY valid JSON with no markdown fences.`,
    JSON.stringify(payload)
  );

  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned) as Omit<TranslatedBundle, 'language' | 'method' | 'modelId'>;

  return {
    language: targetLang,
    method: 'byok-llm',
    modelId: config.provider === 'gemini' ? 'gemini-2.5-flash (BYOK)' : 'gpt-4o-mini (BYOK)',
    ...parsed,
  };
}
