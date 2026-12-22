// Client-side SSE helper for real-time AI streaming across GuideView & JournalView.

export interface StreamFoundVerse {
  source?: string
  id: string
  chapter: number
  verse: number
  sanskrit?: string
  transliteration?: string
  english: string
  text?: string
}

export interface StreamAIOptions {
  body: Record<string, unknown>
  signal?: AbortSignal
  onMeta?: (meta: { verses?: StreamFoundVerse[]; provider?: string; model?: string }) => void
  onDelta: (chunk: string, accumulated: string) => void
}

export async function streamAI({
  body,
  signal,
  onMeta,
  onDelta,
}: StreamAIOptions): Promise<{ content: string; verses?: StreamFoundVerse[] }> {
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({ ...body, stream: true }),
    signal,
  })

  const contentType = res.headers.get('content-type') ?? ''

  // Graceful fallback if the server responds with JSON (error or non-stream response)
  if (!res.ok || contentType.includes('application/json') || !res.body) {
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(data.error || 'AI request failed')
    }
    const content = typeof data.content === 'string' ? data.content : ''
    if (data.verses && onMeta) {
      onMeta({ verses: data.verses })
    }
    if (content) {
      onDelta(content, content)
    }
    return { content, verses: data.verses }
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let accumulated = ''
  let verses: StreamFoundVerse[] | undefined

  const processEventBlock = (block: string) => {
    const lines = block.split(/\r?\n/)
    let eventName = 'message'
    const dataLines: string[] = []

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim()
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim())
      }
    }

    if (dataLines.length === 0) return
    const rawData = dataLines.join('\n')

    let parsed: Record<string, unknown>
    try {
      parsed = JSON.parse(rawData) as Record<string, unknown>
    } catch {
      return
    }

    if (eventName === 'meta') {
      if (Array.isArray(parsed.verses)) {
        verses = parsed.verses as StreamFoundVerse[]
      }
      onMeta?.({
        verses,
        provider: typeof parsed.provider === 'string' ? parsed.provider : undefined,
        model: typeof parsed.model === 'string' ? parsed.model : undefined,
      })
    } else if (eventName === 'delta') {
      const chunk = typeof parsed.content === 'string' ? parsed.content : ''
      if (chunk) {
        accumulated += chunk
        onDelta(chunk, accumulated)
      }
    } else if (eventName === 'error') {
      throw new Error(
        typeof parsed.error === 'string' ? parsed.error : 'AI stream failed',
      )
    }
  }

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const blocks = buffer.split(/\r?\n\r?\n/)
      buffer = blocks.pop() ?? ''

      for (const block of blocks) {
        if (block.trim()) {
          processEventBlock(block)
        }
      }
    }

    if (buffer.trim()) {
      processEventBlock(buffer)
    }
  } finally {
    reader.releaseLock()
  }

  return { content: accumulated, verses }
}
