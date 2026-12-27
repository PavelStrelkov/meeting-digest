export type ChatRole = 'system' | 'user' | 'assistant';

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export type LlmCompletion = {
  content: string;
  model: string;
};

export type LlmErrorKind = 'timeout' | 'network' | 'http' | 'bad_body';

/** Ошибка обращения к API модели. */
export class LlmError extends Error {
  constructor(
    readonly kind: LlmErrorKind,
    message: string,
  ) {
    super(message);
    this.name = 'LlmError';
  }
}

export type LlmConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
  authScheme: string;
  project: string | null;
  timeoutMs: number;
};

const DEFAULT_BASE_URL = 'https://api.deepseek.com/v1';
const DEFAULT_MODEL = 'deepseek-chat';
const DEFAULT_AUTH_SCHEME = 'Bearer';
const DEFAULT_TIMEOUT_MS = 45_000;
const MAX_OUTPUT_TOKENS = 2000;
/** Модель отвечает строгим JSON: случайность нам только вредит. */
const TEMPERATURE = 0;

function readPositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Читает настройки модели из окружения. Подходит любой OpenAI-совместимый
 * Chat Completions API: DeepSeek напрямую, Yandex AI Studio, OpenRouter.
 */
export function readLlmConfig(env: NodeJS.ProcessEnv = process.env): LlmConfig {
  const apiKey = env.LLM_API_KEY?.trim();
  if (!apiKey) {
    throw new LlmError('bad_body', 'Не задан ключ модели: переменная окружения LLM_API_KEY');
  }
  return {
    baseUrl: (env.LLM_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, ''),
    apiKey,
    model: env.LLM_MODEL?.trim() || DEFAULT_MODEL,
    authScheme: env.LLM_AUTH_SCHEME?.trim() || DEFAULT_AUTH_SCHEME,
    project: env.LLM_PROJECT?.trim() || null,
    timeoutMs: readPositiveInt(env.LLM_TIMEOUT_MS, DEFAULT_TIMEOUT_MS),
  };
}

function buildHeaders(config: LlmConfig): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `${config.authScheme} ${config.apiKey}`,
  };
  // Yandex AI Studio ждёт идентификатор каталога в заголовке OpenAI-Project.
  if (config.project) headers['OpenAI-Project'] = config.project;
  return headers;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError');
}

async function readErrorSnippet(response: Response): Promise<string> {
  const body = await response.text().catch(() => '');
  return body.replace(/\s+/g, ' ').trim().slice(0, 300);
}

/**
 * Отправляет сообщения модели и возвращает текст ответа.
 * Сетевые сбои, таймаут и неожиданный формат ответа превращаются в `LlmError`.
 */
export async function requestCompletion(
  messages: ChatMessage[],
  config: LlmConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<LlmCompletion> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const response = await fetchImpl(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: buildHeaders(config),
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: TEMPERATURE,
        max_tokens: MAX_OUTPUT_TOKENS,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const snippet = await readErrorSnippet(response);
      throw new LlmError('http', `API модели ответил ${response.status}: ${snippet}`);
    }

    const payload = (await response.json()) as {
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new LlmError('bad_body', 'API модели вернул пустой ответ');
    }
    return { content, model: payload.model || config.model };
  } catch (error) {
    if (error instanceof LlmError) throw error;
    if (isAbortError(error)) {
      throw new LlmError('timeout', `Модель не ответила за ${Math.round(config.timeoutMs / 1000)} с`);
    }
    const reason = error instanceof Error ? error.message : 'неизвестная ошибка';
    throw new LlmError('network', `Не получилось связаться с API модели: ${reason}`);
  } finally {
    clearTimeout(timer);
  }
}

/** Короткое имя модели для показа пользователю: `gpt://folder/deepseek-v4.1-flash/latest` → `deepseek-v4.1-flash`. */
export function displayModelName(model: string): string {
  const parts = model.split('/').filter(Boolean);
  const last = parts[parts.length - 1] ?? model;
  return last === 'latest' && parts.length > 1 ? parts[parts.length - 2] : last;
}
