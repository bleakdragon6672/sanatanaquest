// ── Multi-Provider AI Configuration ──────────────────────────────────
// Defines all supported AI providers with their request/response formats.
// Add a new provider by adding one entry to createProviderConfigs().

export interface AIMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface CommonRequest {
  messages: AIMessage[]
  temperature: number
  max_tokens: number
}

export interface ProviderResponse {
  content: string
  model: string
}

export interface AIProviderConfig {
  name: string
  apiKey: string | undefined
  baseURL: string
  model: string
  /** Convert the common request into this provider's wire format. */
  prepareRequest: (
    req: CommonRequest,
    stream?: boolean,
  ) => { url: string; headers: Record<string, string>; body: unknown }
  /** Extract content and model name from a non-streaming response. */
  parseResponse: (rawBody: unknown) => ProviderResponse
  /** Extract a text delta from a parsed SSE chunk JSON object. */
  extractStreamDelta: (rawChunk: unknown) => string
  /** Check if this provider is properly configured (has API key). */
  isConfigured: boolean
  /** Request timeout in milliseconds. Default 30_000. */
  timeoutMs?: number
}

// ── Error Classification ────────────────────────────────────────────

export class NonRetryableError extends Error {
  constructor(
    public provider: string,
    public status: number,
    message: string,
  ) {
    super(message)
    this.name = 'NonRetryableError'
  }
}

export function isRetryableError(err: unknown): boolean {
  if (err instanceof NonRetryableError) return false
  // Network errors, timeouts, 429s, and 5xx are retryable
  return true
}

// ── Helper: format messages as a chat prompt for non-OpenAI providers ─

function messagesToPrompt(messages: AIMessage[]): string {
  return messages
    .map((m) => {
      switch (m.role) {
        case 'system':
          return `System: ${m.content}`
        case 'user':
          return `User: ${m.content}`
        case 'assistant':
          return `Assistant: ${m.content}`
      }
    })
    .join('\n\n')
}

// ── OpenAI-compatible provider helpers ───────────────────────────────

function parseOpenAICompatibleResponse(rawBody: unknown, fallbackModel: string): ProviderResponse {
  const body = rawBody as Record<string, unknown>
  const choices = body?.choices as Array<Record<string, unknown>> | undefined
  const message = choices?.[0]?.message as Record<string, unknown> | undefined
  return {
    content: (message?.content as string) ?? '',
    model: (body?.model as string) ?? fallbackModel,
  }
}

function extractOpenAICompatibleDelta(rawChunk: unknown): string {
  const chunk = rawChunk as Record<string, unknown>
  const choices = chunk?.choices as Array<Record<string, unknown>> | undefined
  const delta = choices?.[0]?.delta as Record<string, unknown> | undefined
  if (typeof delta?.content === 'string') return delta.content
  if (typeof delta?.text === 'string') return delta.text
  const message = choices?.[0]?.message as Record<string, unknown> | undefined
  if (typeof message?.content === 'string') return message.content
  if (typeof choices?.[0]?.text === 'string') return choices[0].text as string
  return ''
}

function openAICompatible(
  name: string,
  apiKey: string | undefined,
  baseURL: string,
  model: string,
): AIProviderConfig {
  return {
    name,
    apiKey,
    baseURL,
    model,
    isConfigured: !!apiKey,
    prepareRequest(req: CommonRequest, stream = false) {
      return {
        url: `${baseURL}/chat/completions`,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey ?? ''}`,
        },
        body: {
          model,
          messages: req.messages,
          temperature: req.temperature,
          max_tokens: req.max_tokens,
          ...(stream ? { stream: true } : {}),
        },
      }
    },
    parseResponse(rawBody: unknown): ProviderResponse {
      return parseOpenAICompatibleResponse(rawBody, model)
    },
    extractStreamDelta: extractOpenAICompatibleDelta,
  }
}

// ── Provider Definitions ────────────────────────────────────────────

export function createProviderConfigs(): AIProviderConfig[] {
  const nvidiaKey =
    process.env.NVIDIA_API_KEY ??
    process.env.NVIDIA_NIM_API_KEY ??
    process.env.NV_API_KEY
  const groqKey = process.env.GROQ_API_KEY
  const hfKey = process.env.HF_API_KEY ?? process.env.HUGGINGFACE_API_KEY
  const openrouterKey = process.env.OPENROUTER_API_KEY
  const googleKey =
    process.env.GOOGLE_API_KEY ??
    process.env.GEMINI_API_KEY ??
    process.env.GOOGLE_GENERATIVE_AI_API_KEY
  const openaiKey = process.env.OPENAI_API_KEY
  const kiraKey = process.env.KIRA_API_KEY

  const nvidiaBase =
    process.env.NVIDIA_BASE_URL ?? 'https://integrate.api.nvidia.com/v1'
  const openrouterBase =
    process.env.OPENROUTER_BASE_URL ?? 'https://openrouter.ai/api/v1'
  const nvidiaModel =
    process.env.NVIDIA_MODEL && process.env.NVIDIA_MODEL !== 'meta/llama-3.1-8b-instruct'
      ? process.env.NVIDIA_MODEL
      : 'google/gemma-3-12b-it'
  const kiraBase = process.env.KIRA_BASE_URL ?? 'https://kiraai.vn/api/v1'
  const kiraModel = process.env.KIRA_MODEL ?? 'kira-mini-1.0'
  const kiraFallbackModel = process.env.KIRA_FALLBACK_MODEL ?? 'qwen3.8-flash'
  const groqModel = process.env.GROQ_MODEL ?? 'llama-3.1-8b-instant'
  const geminiModel = process.env.GEMINI_MODEL ?? 'gemini-3.8-flash'

  return [
    // 1. OpenRouter primary (multi-model fallback across active non-reasoning free models)
    {
      name: 'openrouter',
      apiKey: openrouterKey,
      baseURL: openrouterBase,
      model:
        process.env.AI_MODEL &&
        !['qwen3-next', 'gemini-2.0-flash', 'lfm-2.5'].some((retired) =>
          process.env.AI_MODEL!.includes(retired),
        )
          ? process.env.AI_MODEL
          : 'google/gemma-4-26b-a4b-it:free',
      isConfigured: !!openrouterKey,
      timeoutMs: 12_000,
      prepareRequest(req: CommonRequest, stream = false) {
        return {
          url: `${openrouterBase}/chat/completions`,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openrouterKey ?? ''}`,
            'HTTP-Referer': process.env.SITE_URL ?? 'https://vedicquest.vercel.app',
            'X-Title': 'Vedic Quest Spiritual Guide',
          },
          body: {
            model: this.model,
            models: [
              this.model,
              'google/gemma-4-31b-it:free',
              'nvidia/nemotron-3.5-lightning:free',
            ],
            messages: req.messages,
            temperature: req.temperature,
            max_tokens: req.max_tokens,
            reasoning: { effort: 'none' },
            ...(stream ? { stream: true } : {}),
          },
        }
      },
      parseResponse(rawBody: unknown): ProviderResponse {
        return parseOpenAICompatibleResponse(rawBody, this.model)
      },
      extractStreamDelta: extractOpenAICompatibleDelta,
    },

    // 2. OpenRouter secondary free-tier pool (if primary Gemma/Nemotron models are rate-limited)
    {
      name: 'openrouter-alt',
      apiKey: openrouterKey,
      baseURL: openrouterBase,
      model: 'liquid/lfm-3-1.7b:free',
      isConfigured: !!openrouterKey,
      timeoutMs: 12_000,
      prepareRequest(req: CommonRequest, stream = false) {
        return {
          url: `${openrouterBase}/chat/completions`,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openrouterKey ?? ''}`,
            'HTTP-Referer': process.env.SITE_URL ?? 'https://vedicquest.vercel.app',
            'X-Title': 'Vedic Quest Spiritual Guide',
          },
          body: {
            model: this.model,
            models: [
              'liquid/lfm-3-1.7b:free',
              'z-ai/glm-5.3:free',
              'openrouter/free',
            ],
            messages: req.messages,
            temperature: req.temperature,
            max_tokens: Math.max(req.max_tokens, 3000),
            reasoning: { effort: 'low' },
            ...(stream ? { stream: true } : {}),
          },
        }
      },
      parseResponse(rawBody: unknown): ProviderResponse {
        return parseOpenAICompatibleResponse(rawBody, this.model)
      },
      extractStreamDelta: extractOpenAICompatibleDelta,
    },

    // 3. Google AI Studio / Gemini (key passed in header, LOW thinkingLevel for fast first token)
    {
      name: 'google',
      apiKey: googleKey,
      baseURL: 'https://generativelanguage.googleapis.com/v1beta',
      model: geminiModel,
      isConfigured: !!googleKey,
      timeoutMs: 15_000,
      prepareRequest(req: CommonRequest, stream = false) {
        const systemMessages = req.messages.filter((m) => m.role === 'system')
        const nonSystemMessages = req.messages.filter((m) => m.role !== 'system')
        const systemInstruction = systemMessages
          .map((m) => m.content)
          .join('\n')

        const endpoint = stream ? 'streamGenerateContent?alt=sse' : 'generateContent'

        return {
          url: `${this.baseURL}/models/${this.model}:${endpoint}`,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': this.apiKey ?? '',
          },
          body: {
            contents: nonSystemMessages.map((m) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }],
            })),
            ...(systemInstruction && {
              systemInstruction: { parts: [{ text: systemInstruction }] },
            }),
            generationConfig: {
              temperature: req.temperature,
              maxOutputTokens: req.max_tokens,
              thinkingConfig: {
                thinkingLevel: 'LOW',
              },
            },
          },
        }
      },
      parseResponse(rawBody: unknown): ProviderResponse {
        const body = rawBody as Record<string, unknown>
        const candidates = body?.candidates as Array<Record<string, unknown>> | undefined
        const content = candidates?.[0]?.content as Record<string, unknown> | undefined
        const parts = content?.parts as Array<Record<string, unknown>> | undefined
        return {
          content: parts?.map((p) => p.text as string).join('') ?? '',
          model: this.model,
        }
      },
      extractStreamDelta(rawChunk: unknown): string {
        const chunk = rawChunk as Record<string, unknown>
        const candidates = chunk?.candidates as Array<Record<string, unknown>> | undefined
        const content = candidates?.[0]?.content as Record<string, unknown> | undefined
        const parts = content?.parts as Array<Record<string, unknown>> | undefined
        return parts?.map((p) => (typeof p.text === 'string' ? p.text : '')).join('') ?? ''
      },
    },

    // 4. OpenAI (OpenAI-compatible)
    openAICompatible(
      'openai',
      openaiKey,
      'https://api.openai.com/v1',
      process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
    ),

    // 5a. Kira AI (kira-mini-1.0)
    {
      ...openAICompatible(
        'kira',
        kiraKey,
        kiraBase,
        kiraModel,
      ),
      timeoutMs: 6_000,
    },

    // 5b. Kira AI Qwen Fallback
    {
      ...openAICompatible(
        'kira-qwen',
        kiraKey,
        kiraBase,
        kiraFallbackModel,
      ),
      timeoutMs: 6_000,
    },

    // 6. NVIDIA NIM (OpenAI-compatible)
    {
      name: 'nvidia',
      apiKey: nvidiaKey,
      baseURL: nvidiaBase,
      model: nvidiaModel,
      isConfigured: !!nvidiaKey,
      timeoutMs: 20_000,
      prepareRequest(req: CommonRequest, stream = false) {
        return {
          url: `${nvidiaBase}/chat/completions`,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${nvidiaKey ?? ''}`,
          },
          body: {
            model: nvidiaModel,
            messages: req.messages,
            temperature: req.temperature,
            max_tokens: req.max_tokens,
            ...(stream ? { stream: true } : {}),
          },
        }
      },
      parseResponse(rawBody: unknown): ProviderResponse {
        return parseOpenAICompatibleResponse(rawBody, nvidiaModel)
      },
      extractStreamDelta: extractOpenAICompatibleDelta,
    },

    // 7. Groq (OpenAI-compatible)
    openAICompatible(
      'groq',
      groqKey,
      'https://api.groq.com/openai/v1',
      groqModel,
    ),

    // 8. Hugging Face Inference Router (OpenAI-compatible)
    openAICompatible(
      'huggingface',
      hfKey,
      'https://router.huggingface.co/v1',
      process.env.HF_MODEL ?? 'Qwen/Qwen2.5-7B-Instruct',
    ),
  ].filter((p) => p.isConfigured)
}

// ── Fallback Engine ──────────────────────────────────────────────────

async function fetchProvider(
  provider: AIProviderConfig,
  req: CommonRequest,
  stream: boolean,
  signal?: AbortSignal,
): Promise<Response> {
  const { url, headers, body } = provider.prepareRequest(req, stream)
  const timeoutMs = provider.timeoutMs ?? 30_000

  console.log(`[AI] Calling ${provider.name} (${provider.model})${stream ? ' [stream]' : ''}`)

  const controller = new AbortController()
  const timeout = setTimeout(() => {
    console.error(`[AI] ${provider.name} request timed out after ${timeoutMs / 1000}s`)
    controller.abort()
  }, timeoutMs)

  const onParentAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeout)
      controller.abort()
    } else {
      signal.addEventListener('abort', onParentAbort, { once: true })
    }
  }

  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    })
  } catch (err: unknown) {
    clearTimeout(timeout)
    if (signal) signal.removeEventListener('abort', onParentAbort)
    const errMsg = err instanceof Error ? err.message : 'Network error'
    console.error(`[AI] ${provider.name} fetch failed (${errMsg}) — falling through to next provider.`)
    throw err
  }

  clearTimeout(timeout)
  if (signal && !stream) {
    signal.removeEventListener('abort', onParentAbort)
  }

  console.log(`[AI] ${provider.name} ← ${response.status}`)

  if (!response.ok) {
    if (signal) signal.removeEventListener('abort', onParentAbort)
    const errorText = await response.text().catch(() => 'Unknown error')
    const status = response.status
    console.error(`[AI] ${provider.name} error (${status}): ${errorText.substring(0, 240)}`)

    if (status === 400 || status === 401 || status === 403 || status === 404) {
      throw new NonRetryableError(
        provider.name,
        status,
        `${provider.name} API error (${status})`,
      )
    }

    throw new Error(`${provider.name} API error (${status})`)
  }

  return response
}

export async function callProvider(
  provider: AIProviderConfig,
  req: CommonRequest,
  signal?: AbortSignal,
): Promise<ProviderResponse> {
  const response = await fetchProvider(provider, req, false, signal)
  const rawBody = await response.json()
  const result = provider.parseResponse(rawBody)

  console.log(`[AI] ${provider.name} handled request (model: ${result.model})`)

  return result
}

async function* iterateSSEChunks(
  body: ReadableStream<Uint8Array>,
  provider: AIProviderConfig,
): AsyncGenerator<string> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let rawAll = ''
  let sawSSEData = false

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break

      const decoded = decoder.decode(value, { stream: true })
      buffer += decoded
      if (!sawSSEData && rawAll.length < 65_536) {
        rawAll += decoded
      }
      const lines = buffer.split(/\r?\n/)
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.startsWith(':') || !trimmed.startsWith('data:')) {
          continue
        }
        sawSSEData = true
        const data = trimmed.slice(5).trim()
        if (!data || data === '[DONE]') continue

        try {
          const parsed: unknown = JSON.parse(data)
          const parsedObj = parsed as Record<string, unknown>
          if (parsedObj?.error) {
            const errObj = parsedObj.error as Record<string, unknown>
            throw new Error(
              typeof errObj?.message === 'string' ? errObj.message : 'Upstream stream error',
            )
          }
          const delta = provider.extractStreamDelta(parsed)
          if (delta) {
            yield delta
          }
        } catch (err) {
          if (err instanceof SyntaxError) {
            continue
          }
          throw err
        }
      }
    }

    if (buffer.trim().startsWith('data:')) {
      sawSSEData = true
      const data = buffer.trim().slice(5).trim()
      if (data && data !== '[DONE]') {
        try {
          const delta = provider.extractStreamDelta(JSON.parse(data))
          if (delta) yield delta
        } catch {
          // ignore trailing partial frame
        }
      }
    } else if (!sawSSEData && rawAll.trim().startsWith('{')) {
      // Fallback: upstream sent non-SSE JSON despite text/event-stream or text/plain header
      try {
        const parsed = provider.parseResponse(JSON.parse(rawAll))
        if (parsed.content) yield parsed.content
      } catch {
        // ignore unparseable non-SSE text
      }
    }
  } finally {
    reader.releaseLock()
  }
}

export async function openProviderStream(
  provider: AIProviderConfig,
  req: CommonRequest,
  signal?: AbortSignal,
): Promise<{ model: string; stream: AsyncGenerator<string> }> {
  const response = await fetchProvider(provider, req, true, signal)
  if (!response.body) {
    throw new Error(`${provider.name} returned an empty response body`)
  }
  const contentType = response.headers.get('content-type') ?? ''

  // Some OpenAI-compatible proxies ignore stream=true and return a single JSON response
  if (contentType.includes('application/json')) {
    const rawBody = await response.json()
    const parsed = provider.parseResponse(rawBody)
    async function* singleChunk(): AsyncGenerator<string> {
      if (parsed.content) yield parsed.content
    }
    return { model: parsed.model, stream: singleChunk() }
  }

  return {
    model: provider.model,
    stream: iterateSSEChunks(response.body, provider),
  }
}
