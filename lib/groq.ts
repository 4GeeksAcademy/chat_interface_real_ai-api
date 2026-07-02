export const GROQ_MODEL = "llama-3.3-70b-versatile"

export interface GroqMessage {
  role: "user" | "assistant"
  content: string
}

export interface GroqUsage {
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
}

export interface ChatCompletionResult {
  content: string
  usage: GroqUsage
  model: string
  responseTimeMs: number
}

export class GroqApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "GroqApiError"
  }
}

export async function sendChatCompletion(messages: GroqMessage[]): Promise<ChatCompletionResult> {
  const apiKey = process.env.NEXT_PUBLIC_GROQ_API_KEY
  if (!apiKey) {
    throw new GroqApiError("Groq API key is missing. Add NEXT_PUBLIC_GROQ_API_KEY to .env.local.")
  }

  const start = performance.now()

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
    }),
  })

  const responseTimeMs = Math.round(performance.now() - start)

  if (!response.ok) {
    let message = `The API returned an error (${response.status}). Please try again.`
    try {
      const errorBody = (await response.json()) as { error?: { message?: string } }
      if (errorBody.error?.message) {
        message = errorBody.error.message
      }
    } catch {
      // Use default message when error body is not JSON.
    }
    throw new GroqApiError(message)
  }

  const data = (await response.json()) as {
    choices: { message: { content: string } }[]
    usage: GroqUsage
    model: string
  }

  const content = data.choices[0]?.message?.content
  if (!content) {
    throw new GroqApiError("The API returned an empty response. Please try again.")
  }

  return {
    content,
    usage: data.usage,
    model: data.model,
    responseTimeMs,
  }
}
