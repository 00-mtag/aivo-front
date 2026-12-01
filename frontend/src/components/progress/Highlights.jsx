import { AlertTriangle, Award, CheckCircle2, Info, Lightbulb, Lock } from 'lucide-react'
import { Card, CardTitle, ProgressBar } from './ui'

const TONE = {
  good: { icon: CheckCircle2, cls: 'text-emerald-400' },
  warn: { icon: AlertTriangle, cls: 'text-amber-400' },
  info: { icon: Info, cls: 'text-gold' },
}

export function Insights({ progress }) {
  return (
    <Card delay={120}>
      <CardTitle icon={Lightbulb}>What this means</CardTitle>
      <ul className="space-y-2.5">
        {progress.insights.map((i, k) => {
          const t = TONE[i.tone] ?? TONE.info
          return (
            <li key={k} className="pg-rise flex items-start gap-2.5 rounded-xl bg-white/5 p-3 text-sm text-white/80" style={{ animationDelay: `${200 + k * 90}ms` }}>
              <t.icon size={18} className={`mt-0.5 shrink-0 ${t.cls}`} />{i.text}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

export function Badges({ progress }) {
  const earned = progress.badges.filter(b => b.earned).length
  const total = progress.badges.length
  return (
    <Card delay={80}>
      <CardTitle icon={Award} hint={`${earned} of ${total} earned`}>Milestones</CardTitle>
      <div className="mb-4"><ProgressBar label="Milestones earned" value={earned} goal={total} /></div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {progress.badges.map(b => (
          <div key={b.id} className={`flex items-center gap-3 rounded-xl border p-3 ${b.earned ? 'border-gold/50 bg-gold/10' : 'border-white/10 opacity-60'}`}>
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${b.earned ? 'bg-gold text-black' : 'bg-white/10 text-white/50'}`}>
              {b.earned ? <Award size={18} /> : <Lock size={16} />}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">{b.label}</p>
              <p className="text-[11px] text-white/50">{b.earned ? 'Earned' : b.hint}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}
