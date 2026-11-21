/**
 * Talks to any OpenAI-compatible chat API. Pick one in .env with AI_PROVIDER:
 *
 *   gemini      Google AI Studio — free tier   https://aistudio.google.com/apikey
 *   groq        Groq — free tier               https://console.groq.com/keys
 *   openrouter  OpenRouter — has free models   https://openrouter.ai/keys
 *
 * Returns null when no provider is configured, so callers can fall back to rule-based text.
 */
const PROVIDERS = {
  gemini: {
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    model: 'gemini-2.5-flash',
  },
  groq: {
    url: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'llama-3.3-70b-versatile',
  },
  openrouter: {
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'meta-llama/llama-3.3-70b-instruct:free',
  },
};

function resolveProvider() {
  // Backwards compatible: an old GROQ_API_KEY on its own still works.
  const name = (process.env.AI_PROVIDER || (process.env.GROQ_API_KEY ? 'groq' : '')).toLowerCase();
  const apiKey = process.env.AI_API_KEY || (name === 'groq' ? process.env.GROQ_API_KEY : '');
  const preset = PROVIDERS[name];
  if (!preset || !apiKey) return null;
  return { name, apiKey, url: preset.url, model: process.env.AI_MODEL || preset.model };
}

const provider = resolveProvider();

function isConfigured() {
  return Boolean(provider);
}

/** Sends chat messages and returns the reply text. Throws on any failure. */
async function complete(messages, { maxTokens = 600 } = {}) {
  if (!provider) throw new Error('No AI provider configured');
  const res = await fetch(provider.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${provider.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: provider.model, messages, temperature: 0.6, max_tokens: maxTokens }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`${provider.name} returned ${res.status}: ${body.slice(0, 200)}`);
  }
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error(`${provider.name} returned an empty reply`);
  return text;
}

module.exports = { isConfigured, complete, providerName: () => provider?.name ?? 'none' };
