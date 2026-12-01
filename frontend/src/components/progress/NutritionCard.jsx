import { Beef, Droplet, Flame, Nut, UtensilsCrossed, Wheat } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardTitle, CountUp, LinkButton, ProgressBar, fmt } from './ui'

function Row({ icon: Icon, label, value = 0, goal, unit, delay, warnOver }) {
  const dp = unit === 'L' ? 1 : 0
  const show = n => n.toLocaleString(undefined, { maximumFractionDigits: dp })
  const diff = goal - value
  const warn = warnOver && value > goal * 1.1
  const status = diff > 0 ? `${show(diff)} ${unit} left` : diff === 0 ? 'Goal reached' : `${show(-diff)} ${unit} over goal`
  const reached = !warnOver && diff <= 0
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-2 text-white/80"><Icon size={15} className="text-gold" />{label}</span>
        <span className="text-xs text-white/50"><span className="font-semibold text-white"><CountUp value={value} decimals={dp} /></span> / {show(goal)} {unit}</span>
      </div>
      <ProgressBar label={label} value={value} goal={goal} delay={delay} color={warn ? 'bg-red-500' : reached ? 'bg-emerald-400' : 'bg-gold'} />
      <p className={`mt-1 text-[11px] ${warn ? 'text-red-400' : reached ? 'text-emerald-400' : 'text-white/40'}`}>{status}</p>
    </div>
  )
}

export default function NutritionCard({ progress, onDetails, root }) {
  const { today, totals, targets, weekOffset } = progress
  const live = weekOffset === 0 && today
  const cal = live ? today.calories : totals.avgCalories
  const pro = live ? today.protein : totals.avgProtein
  const carbs = live ? today.carbs : totals.avgCarbs
  const fat = live ? today.fat : totals.avgFat
  const wat = live ? today.water : totals.avgWater
  const empty = !cal && !pro && !carbs && !fat && !wat
  return (
    <Card>
      <CardTitle icon={UtensilsCrossed} hint="Compared with your daily goals" action={<LinkButton onClick={onDetails}>See details</LinkButton>}>
        {live ? 'Nutrition today' : 'Daily average'}
      </CardTitle>
      {empty ? (
        <div className="rounded-xl border border-dashed border-white/15 p-6 text-center">
          <p className="text-sm text-white/60">No meals logged {live ? 'today' : 'this week'}.</p>
          <Link to={`${root}/nutrition`} className="mt-3 inline-block rounded-full bg-gold px-5 py-2 text-xs font-semibold text-black">Create meal plan</Link>
        </div>
      ) : (
        <div className="space-y-4">
          <Row icon={Flame} label="Calories" value={cal} goal={targets.calories} unit="kcal" delay={0} warnOver />
          <Row icon={Beef} label="Protein" value={pro} goal={targets.protein} unit="g" delay={100} />
          <Row icon={Wheat} label="Carbs" value={carbs} goal={targets.carbohydrates} unit="g" delay={200} />
          <Row icon={Nut} label="Fat" value={fat} goal={targets.fat} unit="g" delay={300} />
          <Row icon={Droplet} label="Water" value={wat} goal={targets.water} unit="L" delay={400} />
        </div>
      )}
    </Card>
  )
}
