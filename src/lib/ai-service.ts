// ── Unified AI Service Layer ────────────────────────────────────────
// Provider-agnostic interface for AI completions with automatic failover.
// Falls through: NVIDIA → Groq → HuggingFace → OpenRouter → Google Gemini
// The frontend never depends on a specific provider.

import {
  createProviderConfigs,
  callProvider,
  openProviderStream,
  isRetryableError,
  type CommonRequest,
} from './ai-providers'

export type AIProvider = 'openai' | 'nvidia' | 'groq' | 'huggingface' | 'openrouter' | 'openrouter-alt' | 'google' | 'kira' | 'kira-qwen'

export interface AIMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface AICompletionRequest {
  messages: AIMessage[]
  model?: string
  temperature?: number
  max_tokens?: number
}

export interface AICompletionResponse {
  content: string
  model: string
  provider: AIProvider
  usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

export interface AIStreamResponse {
  provider: AIProvider
  model: string
  stream: AsyncGenerator<string>
}

function buildCommonRequest(request: AICompletionRequest): CommonRequest {
  const temperature = request.temperature ?? 0.7

  // Enforce a generous max_tokens cap to prevent cut-off responses while still protecting against infinite loops.
  // Defaults to 1500 tokens (~1100 words), customizable via process.env.AI_MAX_TOKENS.
  const defaultCap = 1500
  const envCap = process.env.AI_MAX_TOKENS ? parseInt(process.env.AI_MAX_TOKENS, 10) : defaultCap
  const tokenCap = isNaN(envCap) || envCap <= 0 ? defaultCap : envCap
  const maxTokens = Math.min(request.max_tokens ?? tokenCap, tokenCap)

  return { messages: request.messages, temperature, max_tokens: maxTokens }
}

// ── Main Service Function ───────────────────────────────────────────

export async function createChatCompletion(
  request: AICompletionRequest,
): Promise<AICompletionResponse> {
  const common = buildCommonRequest(request)
  const providers = createProviderConfigs()

  if (providers.length === 0) {
    throw new Error(
      'No AI providers configured on server. Set at least one API key in Vercel environment variables (e.g. KIRA_API_KEY, OPENROUTER_API_KEY, GEMINI_API_KEY, OPENAI_API_KEY, GROQ_API_KEY, or NVIDIA_API_KEY).',
    )
  }

  let lastError: Error | null = null

  for (const provider of providers) {
    const label = `${provider.name} (${provider.model})`

    try {
      const result = await callProvider(provider, common)

      return {
        content: result.content,
        model: result.model,
        provider: provider.name as AIProvider,
      }
    } catch (err: unknown) {
      lastError = err instanceof Error ? err : new Error(String(err))

      if (!isRetryableError(err)) {
        console.warn(`[AI] ${label} non-retryable error: ${lastError.message}`)
        continue
      }

      const isLast = provider === providers[providers.length - 1]
      if (!isLast) {
        console.warn(
          `[AI] ${label} failed (${lastError.message}). Switching to next provider...`,
        )
        continue
      }

      console.error(`[AI] All providers failed. Last error: ${lastError.message}`)
      throw new Error(
        'All AI providers are currently busy. Please try again in a minute.',
      )
    }
  }

  throw new Error(
    'All AI providers are currently busy. Please try again in a minute.',
  )
}

const DEFAULT_FIRST_TOKEN_TIMEOUT_MS = 12_000

export async function createChatCompletionStream(
  request: AICompletionRequest,
  signal?: AbortSignal,
): Promise<AIStreamResponse> {
  const common = buildCommonRequest(request)
  const providers = createProviderConfigs()

  if (providers.length === 0) {
    throw new Error(
      'No AI providers configured on server. Set at least one API key in Vercel environment variables (e.g. KIRA_API_KEY, OPENROUTER_API_KEY, GEMINI_API_KEY, OPENAI_API_KEY, GROQ_API_KEY, or NVIDIA_API_KEY).',
    )
  }

  let lastError: Error | null = null
  const nonRetryableProviders = new Set<string>()

  for (const provider of providers) {
    if (signal?.aborted) {
      throw new Error('Request aborted')
    }

    const label = `${provider.name} (${provider.model})`
    const attemptTimeoutMs = Math.min(
      provider.timeoutMs ?? DEFAULT_FIRST_TOKEN_TIMEOUT_MS,
      DEFAULT_FIRST_TOKEN_TIMEOUT_MS,
    )
    const attemptController = new AbortController()
    const onParentAbort = () => attemptController.abort()
    signal?.addEventListener('abort', onParentAbort, { once: true })

    let timedOut = false
    const firstTokenTimer = setTimeout(() => {
      timedOut = true
      console.warn(`[AI] ${label} did not emit first token within ${attemptTimeoutMs / 1000}s — failing over`)
      attemptController.abort()
    }, attemptTimeoutMs)

    try {
      const { model, stream } = await openProviderStream(provider, common, attemptController.signal)

      // Peek the first token under the first-token deadline so hung streams trigger failover
      let firstToken: string | null = null
      while (true) {
        const next = await stream.next()
        if (next.done) break
        if (next.value) {
          firstToken = next.value
          break
        }
      }

      clearTimeout(firstTokenTimer)

      if (!firstToken) {
        await stream.return(undefined).catch(() => {})
        throw new Error(`${provider.name} stream ended without content`)
      }

      async function* relay(): AsyncGenerator<string> {
        try {
          yield firstToken as string
          for await (const delta of stream) {
            if (delta) yield delta
          }
        } finally {
          signal?.removeEventListener('abort', onParentAbort)
          await stream.return(undefined).catch(() => {})
        }
      }

      console.log(`[AI] ${provider.name} streaming (model: ${model})`)
      return {
        provider: provider.name as AIProvider,
        model,
        stream: relay(),
      }
    } catch (err: unknown) {
      clearTimeout(firstTokenTimer)
      signal?.removeEventListener('abort', onParentAbort)
      if (signal?.aborted) throw err

      lastError = timedOut
        ? new Error(`${provider.name} timed out before first token`)
        : err instanceof Error
          ? err
          : new Error(String(err))

      if (!timedOut && !isRetryableError(err)) {
        nonRetryableProviders.add(provider.name)
        console.warn(`[AI] ${label} non-retryable error: ${lastError.message}`)
        continue
      }

      const isLast = provider === providers[providers.length - 1]
      if (!isLast) {
        console.warn(
          `[AI] ${label} stream failed (${lastError.message}). Switching to next provider...`,
        )
        continue
      }
    }
  }

  // Final safety net: try non-streaming ONLY for providers that did not fail with 400/401/403/404 or timeout
  for (const provider of providers) {
    if (signal?.aborted) break
    if (nonRetryableProviders.has(provider.name) || provider.name === 'kira' || provider.name === 'kira-qwen') {
      continue
    }
    try {
      const result = await callProvider(provider, common, signal)
      if (result.content) {
        async function* singleChunk(): AsyncGenerator<string> {
          yield result.content
        }
        return {
          provider: provider.name as AIProvider,
          model: result.model,
          stream: singleChunk(),
        }
      }
    } catch (fallbackErr) {
      lastError = fallbackErr instanceof Error ? fallbackErr : new Error(String(fallbackErr))
    }
  }

  console.error(`[AI] All stream providers failed. Last error: ${lastError?.message ?? 'unknown'}`)
  throw new Error(
    'All AI providers are currently busy. Please try again in a minute.',
  )
}

// ── Convenience Helpers ─────────────────────────────────────────────

export async function createSpiritualGuideCompletion(
  systemPrompt: string,
  userPrompt: string,
  options?: { model?: string; temperature?: number; max_tokens?: number },
): Promise<AICompletionResponse> {
  return createChatCompletion({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    model: options?.model,
    temperature: options?.temperature,
    max_tokens: options?.max_tokens,
  })
}

export async function createSpiritualGuideStream(
  messages: AIMessage[],
  options?: { model?: string; temperature?: number; max_tokens?: number },
  signal?: AbortSignal,
): Promise<AIStreamResponse> {
  return createChatCompletionStream(
    {
      messages,
      model: options?.model,
      temperature: options?.temperature,
      max_tokens: options?.max_tokens,
    },
    signal,
  )
}
