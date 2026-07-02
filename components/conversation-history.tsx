"use client"

import { MessageSquarePlus, Search } from "lucide-react"
import type { Conversation } from "@/lib/chat-data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"

function timeAgo(ts: number): string {
  const diff = Date.now() - ts
  const mins = Math.round(diff / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}

interface ConversationHistoryProps {
  conversations: Conversation[]
  activeId: string
  onSelect: (id: string) => void
  onNewChat: () => void
  query: string
  onQueryChange: (value: string) => void
}

export function ConversationHistory({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  query,
  onQueryChange,
}: ConversationHistoryProps) {
  const filtered = conversations.filter((c) => c.title.toLowerCase().includes(query.toLowerCase()))

  return (
    <aside className="flex h-full w-72 flex-col border-r border-border bg-sidebar">
      <div className="flex flex-col gap-3 p-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold text-sidebar-foreground">Conversations</h2>
          <span className="text-xs text-muted-foreground">{conversations.length}</span>
        </div>
        <Button onClick={onNewChat} className="w-full justify-start gap-2" size="sm">
          <MessageSquarePlus className="size-4" />
          New chat
        </Button>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search chats"
            className="pl-8"
            aria-label="Search conversations"
          />
        </div>
      </div>

      <ScrollArea className="flex-1 px-3 pb-3">
        <ul className="flex flex-col gap-1">
          {filtered.map((c) => {
            const last = c.messages[c.messages.length - 1]
            const isActive = c.id === activeId
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onSelect(c.id)}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "flex w-full flex-col gap-1 rounded-lg border border-transparent px-3 py-2 text-left transition-colors",
                    isActive
                      ? "border-border bg-sidebar-accent"
                      : "hover:bg-sidebar-accent/60",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-sidebar-foreground">{c.title}</span>
                    <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">
                      {timeAgo(c.updatedAt)}
                    </span>
                  </div>
                  <span className="truncate text-xs text-muted-foreground">
                    {last ? last.content.replace(/\n/g, " ") : "No messages yet"}
                  </span>
                </button>
              </li>
            )
          })}
          {filtered.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-muted-foreground">No conversations found</li>
          )}
        </ul>
      </ScrollArea>
    </aside>
  )
}
