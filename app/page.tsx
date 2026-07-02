"use client"

import { useEffect, useMemo, useState } from "react"
import { ConversationHistory } from "@/components/conversation-history"
import { ChatPanel } from "@/components/chat-panel"
import { TokenStats } from "@/components/token-stats"
import {
  STORAGE_KEYS,
  createEmptyConversation,
  defaultConversation,
  usageForConversation,
  type Conversation,
  type Message,
  type ResponseMeta,
} from "@/lib/chat-data"
import { GROQ_MODEL, GroqApiError, sendChatCompletion } from "@/lib/groq"

export default function Page() {
  const [conversations, setConversations] = useState<Conversation[]>([defaultConversation])
  const [activeId, setActiveId] = useState<string>(defaultConversation.id)
  const [query, setQuery] = useState("")
  const [isThinking, setIsThinking] = useState(false)
  const [lastTurnTokens, setLastTurnTokens] = useState(0)
  const [lastResponseMeta, setLastResponseMeta] = useState<ResponseMeta | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.conversations)
      const savedId = localStorage.getItem(STORAGE_KEYS.activeId)
      if (saved) {
        const parsed = JSON.parse(saved) as Conversation[]
        if (parsed.length > 0) {
          setConversations(parsed)
          if (savedId && parsed.some((c) => c.id === savedId)) {
            setActiveId(savedId)
          } else {
            setActiveId(parsed[0].id)
          }
        }
      }
    } catch {
      // Ignore corrupted localStorage data.
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    localStorage.setItem(STORAGE_KEYS.conversations, JSON.stringify(conversations))
    localStorage.setItem(STORAGE_KEYS.activeId, activeId)
  }, [conversations, activeId, hydrated])

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId),
    [conversations, activeId],
  )

  const usage = useMemo(() => usageForConversation(activeConversation), [activeConversation])

  function handleNewChat() {
    const conversation = createEmptyConversation(GROQ_MODEL)
    setConversations((prev) => [conversation, ...prev])
    setActiveId(conversation.id)
    setLastTurnTokens(0)
    setLastResponseMeta(null)
    setError(null)
    setQuery("")
  }

  function handleClear() {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeId
          ? { ...c, title: "New chat", updatedAt: Date.now(), messages: [], lastApiPromptTokens: 0 }
          : c,
      ),
    )
    setLastTurnTokens(0)
    setLastResponseMeta(null)
    setError(null)
  }

  async function handleSend(text: string) {
    const conversation = conversations.find((c) => c.id === activeId)
    if (!conversation) return

    const userMessage: Message = {
      id: `m-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: Date.now(),
      promptTokens: 0,
      completionTokens: 0,
    }

    const updatedMessages = [...conversation.messages, userMessage]

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeId
          ? {
              ...c,
              title: c.messages.length === 0 ? text.slice(0, 40) : c.title,
              updatedAt: Date.now(),
              messages: updatedMessages,
            }
          : c,
      ),
    )
    setIsThinking(true)
    setError(null)

    const apiMessages = updatedMessages.map((m) => ({
      role: m.role,
      content: m.content,
    }))

    try {
      const result = await sendChatCompletion(apiMessages)
      const tokensPerSecond =
        result.responseTimeMs > 0
          ? result.usage.completion_tokens / (result.responseTimeMs / 1000)
          : 0

      const priorPromptTotal = conversation.lastApiPromptTokens ?? 0
      const incrementalPrompt = result.usage.prompt_tokens - priorPromptTotal

      const assistantMessage: Message = {
        id: `m-${Date.now() + 1}`,
        role: "assistant",
        content: result.content,
        createdAt: Date.now(),
        promptTokens: 0,
        completionTokens: result.usage.completion_tokens,
      }

      const userMessageWithTokens: Message = {
        ...userMessage,
        promptTokens: incrementalPrompt,
      }

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== activeId) return c
          const messages = c.messages.map((m) => (m.id === userMessage.id ? userMessageWithTokens : m))
          return {
            ...c,
            model: result.model,
            updatedAt: Date.now(),
            lastApiPromptTokens: result.usage.prompt_tokens,
            messages: [...messages, assistantMessage],
          }
        }),
      )
      setLastTurnTokens(result.usage.total_tokens)
      setLastResponseMeta({
        model: result.model,
        responseTimeMs: result.responseTimeMs,
        tokensPerSecond,
      })
    } catch (err) {
      const message =
        err instanceof GroqApiError
          ? err.message
          : "Something went wrong while contacting the AI. Please try again."
      setError(message)
    } finally {
      setIsThinking(false)
    }
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <ConversationHistory
        conversations={conversations}
        activeId={activeId}
        onSelect={(id) => {
          setActiveId(id)
          setLastResponseMeta(null)
          setError(null)
        }}
        onNewChat={handleNewChat}
        query={query}
        onQueryChange={setQuery}
      />
      <ChatPanel
        conversation={activeConversation}
        isThinking={isThinking}
        onSend={handleSend}
        onClear={handleClear}
        error={error}
        onDismissError={() => setError(null)}
      />
      <TokenStats
        usage={usage}
        conversation={activeConversation}
        lastTurnTokens={lastTurnTokens}
        lastResponseMeta={lastResponseMeta}
      />
    </div>
  )
}
