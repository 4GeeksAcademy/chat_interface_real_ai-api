export type Role = "user" | "assistant"

export interface Message {
  id: string
  role: Role
  content: string
  createdAt: number
  promptTokens: number
  completionTokens: number
}

export interface Conversation {
  id: string
  title: string
  model: string
  updatedAt: number
  messages: Message[]
  /** Cumulative prompt tokens from the last API call (for incremental turn accounting). */
  lastApiPromptTokens?: number
}

export interface TokenUsage {
  promptTokens: number
  completionTokens: number
  totalTokens: number
}

export interface ResponseMeta {
  model: string
  responseTimeMs: number
  tokensPerSecond: number
}

export function usageForConversation(conversation: Conversation | undefined): TokenUsage {
  if (!conversation) {
    return { promptTokens: 0, completionTokens: 0, totalTokens: 0 }
  }
  const promptTokens = conversation.messages.reduce((sum, m) => sum + m.promptTokens, 0)
  const completionTokens = conversation.messages.reduce((sum, m) => sum + m.completionTokens, 0)
  return {
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
  }
}

// Pricing per 1K tokens (illustrative).
export const PRICE_PER_1K = { prompt: 0.005, completion: 0.015 }

export function estimateCost(usage: TokenUsage): number {
  return (usage.promptTokens / 1000) * PRICE_PER_1K.prompt + (usage.completionTokens / 1000) * PRICE_PER_1K.completion
}

export const CONTEXT_WINDOW = 128000

export const STORAGE_KEYS = {
  conversations: "chat-conversations",
  activeId: "chat-active-id",
} as const

export function createEmptyConversation(model: string): Conversation {
  return {
    id: `c-${Date.now()}`,
    title: "New chat",
    model,
    updatedAt: Date.now(),
    messages: [],
  }
}

export const defaultConversation = createEmptyConversation("llama-3.3-70b-versatile")
