import { Card } from './Cards'

/* Base block: a pulsing grey shape. Uses Tailwind's built-in animate-pulse, so no config changes are needed. */
const Bar = ({ className = '' }) => <span className={`block animate-pulse rounded-md bg-white/10 ${className}`} />

/* Fades each card in one after another so the page builds up instead of popping in. */
const Rise = ({ delay = 0, children }) => (
  <div className="rise" style={{ animationDelay: `${delay}ms` }}>{children}</div>
)

function BmiSkeleton() {
  return (
    <section className="rounded-2xl border-2 border-gold/40 bg-[#101010] p-5" aria-hidden="true">
      <div className="flex items-start justify-between">
        <div className="space-y-2"><Bar className="h-4 w-24" /><Bar className="h-3 w-32" /></div>
        <Bar className="h-3 w-20" />
      </div>
      <Bar className="mx-auto mt-5 h-16 w-40 rounded-xl" />
      <Bar className="mx-auto mt-4 h-3 w-48" />
      <div className="mt-5 grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map((i) => <Bar key={i} className="h-1.5 rounded-full" />)}
      </div>
    </section>
  )
}

function SuggestionsSkeleton() {
  return (
    <Card className="border-gold/30" >
      <div aria-hidden="true">
        <div className="flex items-center gap-3 border-b border-white/10 pb-3">
          <Bar className="h-8 w-8 rounded-lg" />
          <div className="flex-1 space-y-2"><Bar className="h-3 w-36" /><Bar className="h-2.5 w-44" /></div>
        </div>
        <div className="mt-4 space-y-2">
          <Bar className="h-2.5 w-28" />
          <Bar className="h-5 w-48" />
          <div className="space-y-px overflow-hidden rounded-lg border border-white/10">
            {[0, 1, 2, 3].map((i) => <Bar key={i} className="h-8 rounded-none" />)}
          </div>
          <Bar className="h-10 w-full rounded-full" />
        </div>
      </div>
    </Card>
  )
}

function SummarySkeleton() {
  return (
    <Card>
      <div aria-hidden="true">
        <div className="flex items-center gap-3"><Bar className="h-8 w-8 rounded-lg" /><Bar className="h-3 w-36 flex-1" /></div>
        <Bar className="mt-3 h-16 w-full rounded-lg" />
        <div className="mt-3 flex gap-1.5">{[0, 1, 2, 3].map((i) => <Bar key={i} className="h-5 w-14 rounded-full" />)}</div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => <Bar key={i} className="h-24 rounded-lg" />)}
        </div>
      </div>
    </Card>
  )
}

function CalendarSkeleton() {
  return (
    <Card>
      <div aria-hidden="true">
        <div className="flex items-center gap-3"><Bar className="h-4 w-4" /><Bar className="h-3 w-40" /></div>
        <div className="mt-3 space-y-px overflow-hidden rounded-lg border border-white/10">
          {[0, 1, 2].map((i) => <Bar key={i} className="h-11 rounded-none" />)}
        </div>
      </div>
    </Card>
  )
}

function ChatSkeleton() {
  return (
    <Card className="flex min-h-[34rem] flex-col p-5">
      <div aria-hidden="true" className="flex h-full flex-1 flex-col">
        <div className="flex items-center gap-3">
          <Bar className="h-10 w-10 rounded-xl" />
          <div className="space-y-2"><Bar className="h-3 w-20" /><Bar className="h-2.5 w-32" /></div>
        </div>
        <Bar className="mt-5 h-12 w-[85%] rounded-2xl" />
        <div className="mt-6 space-y-2">{[0, 1, 2, 3].map((i) => <Bar key={i} className="h-9 w-full rounded-xl" />)}</div>
        <Bar className="mt-auto h-11 w-full rounded-xl" />
      </div>
    </Card>
  )
}

/* Same grid as the real dashboard so nothing jumps when the real cards replace it. */
export default function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-label="Loading your dashboard" className="mt-8 grid gap-5 xl:grid-cols-[1fr_21rem]">
      <div className="grid gap-5 md:grid-cols-[1fr_1.35fr] md:items-start">
        <div className="contents md:block md:space-y-5">
          <div className="order-1"><Rise><BmiSkeleton /></Rise></div>
          <div className="order-3"><Rise delay={160}><SuggestionsSkeleton /></Rise></div>
        </div>
        <div className="contents md:block md:space-y-5">
          <div className="order-2"><Rise delay={80}><SummarySkeleton /></Rise></div>
          <div className="order-4"><Rise delay={240}><CalendarSkeleton /></Rise></div>
        </div>
      </div>
      <Rise delay={320}><ChatSkeleton /></Rise>
      <span className="sr-only">Loading your dashboard</span>
    </div>
  )
}
