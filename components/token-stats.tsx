"use client"

import { ArrowUp, ArrowDown, Coins, Clock, Gauge, Zap } from "lucide-react"
import {
  CONTEXT_WINDOW,
  PRICE_PER_1K,
  estimateCost,
  type Conversation,
  type ResponseMeta,
  type TokenUsage,
} from "@/lib/chat-data"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"

interface TokenStatsProps {
  usage: TokenUsage
  conversation: Conversation | undefined
  lastTurnTokens: number
  lastResponseMeta: ResponseMeta | null
}

function StatRow({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-1.5">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="text-foreground">{icon}</span>
        {label}
      </div>
      <div className="text-right">
        <div className="text-sm font-semibold tabular-nums text-foreground">{value}</div>
        {hint && <div className="text-[10px] text-muted-foreground">{hint}</div>}
      </div>
    </div>
  )
}

export function TokenStats({ usage, conversation, lastTurnTokens, lastResponseMeta }: TokenStatsProps) {
  const contextPct = Math.min(100, (usage.totalTokens / CONTEXT_WINDOW) * 100)
  const cost = estimateCost(usage)
  const promptShare = usage.totalTokens ? (usage.promptTokens / usage.totalTokens) * 100 : 0

  return (
    <aside className="flex h-full w-80 flex-col gap-4 overflow-y-auto border-l border-border bg-card p-4">
      <div>
        <div className="flex items-center gap-2">
          <Gauge className="size-4 text-primary" />
          <h2 className="text-sm font-semibold text-card-foreground">Token usage</h2>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {conversation ? conversation.model : "No model"} · this conversation
        </p>
      </div>

      <div className="rounded-xl border border-border bg-background p-4">
        <div className="text-xs uppercase tracking-wide text-muted-foreground">Total tokens</div>
        <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">
          {usage.totalTokens.toLocaleString()}
        </div>
        <div className="mt-1 text-xs text-muted-foreground">
          Last turn: <span className="font-medium text-foreground tabular-nums">+{lastTurnTokens}</span>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-background p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium text-foreground">Context window</span>
          <span className="text-xs text-muted-foreground tabular-nums">{contextPct.toFixed(1)}%</span>
        </div>
        <Progress value={contextPct} className="h-2" />
        <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
          <span>{usage.totalTokens.toLocaleString()} used</span>
          <span>{CONTEXT_WINDOW.toLocaleString()} max</span>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-background p-4">
        <div className="mb-1 text-xs font-medium text-foreground">Breakdown</div>
        <StatRow
          icon={<ArrowUp className="size-4" />}
          label="Prompt (input)"
          value={usage.promptTokens.toLocaleString()}
          hint={`${promptShare.toFixed(0)}% of total`}
        />
        <Separator />
        <StatRow
          icon={<ArrowDown className="size-4" />}
          label="Completion (output)"
          value={usage.completionTokens.toLocaleString()}
          hint={`${(100 - promptShare).toFixed(0)}% of total`}
        />
        <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-muted">
          <div className="bg-chart-2" style={{ width: `${promptShare}%` }} aria-hidden />
          <div className="bg-primary" style={{ width: `${100 - promptShare}%` }} aria-hidden />
        </div>
        <div className="mt-2 flex items-center gap-4 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-chart-2" /> Prompt
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-primary" /> Completion
          </span>
        </div>
      </div>

      {lastResponseMeta && (
        <div className="rounded-xl border border-border bg-background p-4">
          <div className="mb-1 text-xs font-medium text-foreground">Last response</div>
          <StatRow
            icon={<Clock className="size-4" />}
            label="Response time"
            value={`${lastResponseMeta.responseTimeMs} ms`}
          />
          <Separator />
          <StatRow
            icon={<Zap className="size-4" />}
            label="Tokens per second"
            value={lastResponseMeta.tokensPerSecond.toFixed(1)}
          />
          <Separator />
          <StatRow
            icon={<Gauge className="size-4" />}
            label="Model"
            value={lastResponseMeta.model}
          />
        </div>
      )}

      <div className="rounded-xl border border-border bg-background p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Coins className="size-4 text-foreground" />
            Estimated cost
          </div>
          <div className="text-lg font-semibold tabular-nums text-foreground">${cost.toFixed(4)}</div>
        </div>
        <div className="mt-2 text-[11px] text-muted-foreground">
          ${PRICE_PER_1K.prompt.toFixed(3)}/1K in · ${PRICE_PER_1K.completion.toFixed(3)}/1K out
        </div>
      </div>
    </aside>
  )
}
