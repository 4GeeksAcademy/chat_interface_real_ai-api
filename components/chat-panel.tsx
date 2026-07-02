"use client"

import { useEffect, useRef, useState } from "react"
import { AlertCircle, Bot, SendHorizontal, Trash2, User, X } from "lucide-react"
import type { Conversation, Message } from "@/lib/chat-data"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface ChatPanelProps {
  conversation: Conversation | undefined
  isThinking: boolean
  onSend: (text: string) => void
  onClear: () => void
  error: string | null
  onDismissError: () => void
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user"
  const tokens = isUser ? message.promptTokens : message.completionTokens
  return (
    <div className={cn("flex gap-3", isUser ? "flex-row-reverse" : "flex-row")}>
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          isUser ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
        )}
        aria-hidden
      >
        {isUser ? <User className="size-4" /> : <Bot className="size-4" />}
      </div>
      <div className={cn("flex max-w-[75%] flex-col gap-1", isUser ? "items-end" : "items-start")}>
        <div
          className={cn(
            "whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
            isUser
              ? "rounded-tr-sm bg-primary text-primary-foreground"
              : "rounded-tl-sm border border-border bg-card text-card-foreground",
          )}
        >
          {message.content}
        </div>
        {tokens > 0 && (
          <span className="px-1 text-[10px] text-muted-foreground tabular-nums">
            {tokens} {isUser ? "input" : "output"} tokens
          </span>
        )}
      </div>
    </div>
  )
}

export function ChatPanel({
  conversation,
  isThinking,
  onSend,
  onClear,
  error,
  onDismissError,
}: ChatPanelProps) {
  const [input, setInput] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }, [conversation?.messages.length, isThinking])

  function submit() {
    const text = input.trim()
    if (!text || isThinking) return
    onSend(text)
    setInput("")
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      if (e.nativeEvent.isComposing || e.keyCode === 229) return
      e.preventDefault()
      submit()
    }
  }

  const hasMessages = (conversation?.messages.length ?? 0) > 0

  return (
    <main className="flex h-full flex-1 flex-col bg-background">
      <header className="flex items-center justify-between border-b border-border px-6 py-3.5">
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-foreground">
            {conversation ? conversation.title : "New chat"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {conversation?.messages.length ?? 0} messages
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasMessages && (
            <Button
              variant="outline"
              size="sm"
              onClick={onClear}
              disabled={isThinking}
              className="text-xs"
            >
              <Trash2 className="size-3.5" />
              Clear conversation
            </Button>
          )}
          {conversation && (
            <Badge variant="secondary" className="font-mono text-xs">
              {conversation.model}
            </Badge>
          )}
        </div>
      </header>

      {error && (
        <div className="flex items-start gap-2 border-b border-destructive/30 bg-destructive/10 px-6 py-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p className="flex-1">{error}</p>
          <button
            type="button"
            onClick={onDismissError}
            className="shrink-0 rounded p-0.5 hover:bg-destructive/20"
            aria-label="Dismiss error"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-6">
          {conversation?.messages.map((m) => (
            <MessageBubble key={m.id} message={m} />
          ))}
          {isThinking && (
            <div className="flex gap-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
                <Bot className="size-4" />
              </div>
              <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3">
                <span className="size-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                <span className="size-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                <span className="size-2 animate-bounce rounded-full bg-muted-foreground" />
              </div>
            </div>
          )}
          {conversation && conversation.messages.length === 0 && !isThinking && (
            <div className="py-20 text-center text-sm text-muted-foreground">
              Send a message to start the conversation.
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-border p-4">
        <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-border bg-card p-2 focus-within:ring-2 focus-within:ring-ring">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="Send a message..."
            aria-label="Message input"
            className="max-h-40 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <Button size="icon" onClick={submit} disabled={!input.trim() || isThinking} aria-label="Send message">
            <SendHorizontal className="size-4" />
          </Button>
        </div>
        <p className="mx-auto mt-2 max-w-3xl px-1 text-center text-[11px] text-muted-foreground">
          Press Enter to send · Shift+Enter for a new line
        </p>
      </div>
    </main>
  )
}
