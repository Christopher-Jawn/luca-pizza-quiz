import { useState } from 'react'
import { PIZZAS } from './data/pizzas'
import type { Pizza, Ingredient } from './data/pizzas'
import { cn } from '@/lib/utils'

// ─── Types ────────────────────────────────────────────────────────────────────

type Phase = 'start' | 'question' | 'review' | 'final'

interface PizzaResult {
  pizza: Pizza
  correctHits: string[]
  wrongHits: string[]
  missed: string[]
  points: number
  maxPoints: number
}

// ─── Constants ────────────────────────────────────────────────────────────────

const LS_KEY = 'luca_quiz_struggles'
const TARGET_OPTIONS = 12

// ─── Helpers ──────────────────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5)
}

function buildOptions(pizza: Pizza): Ingredient[] {
  const correctNames = new Set(pizza.ingredients.map(i => i.name))
  const seen = new Set(correctNames)
  const distractors: Ingredient[] = []
  for (const p of PIZZAS) {
    if (p.id === pizza.id) continue
    for (const ing of p.ingredients) {
      if (!seen.has(ing.name)) {
        seen.add(ing.name)
        distractors.push(ing)
      }
    }
  }
  const needed = Math.max(0, TARGET_OPTIONS - pizza.ingredients.length)
  return shuffle([...pizza.ingredients, ...shuffle(distractors).slice(0, needed)])
}

function loadStruggles(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) ?? '{}') as Record<string, number>
  } catch {
    return {}
  }
}

function persistStruggles(results: PizzaResult[]) {
  const existing = loadStruggles()
  for (const r of results) {
    if (r.wrongHits.length > 0 || r.missed.length > 0) {
      existing[r.pizza.id] = (existing[r.pizza.id] ?? 0) + 1
    }
  }
  localStorage.setItem(LS_KEY, JSON.stringify(existing))
}

// ─── Shared UI ────────────────────────────────────────────────────────────────

function Header() {
  return (
    <header className="bg-charcoal px-6 py-5 shrink-0">
      <p className="font-dm-mono text-gold text-[10px] uppercase tracking-[0.3em] mb-1">
        Lancaster, PA
      </p>
      <h1 className="font-playfair text-cream text-[26px] leading-none">
        Pizzeria <em>LUCA</em>
      </h1>
    </header>
  )
}

function TypeBadge({ type }: { type: 'bianco' | 'rosso' }) {
  return (
    <span className={cn(
      'font-dm-mono text-[9px] uppercase tracking-[0.2em] px-2 py-0.5 border',
      type === 'bianco'
        ? 'text-gold border-gold/50 bg-gold/10'
        : 'text-rust border-rust/50 bg-rust/10'
    )}>
      {type}
    </span>
  )
}

function PrimaryButton({
  onClick,
  disabled,
  children,
  variant = 'rust',
}: {
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
  variant?: 'rust' | 'charcoal'
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'w-full py-4 text-sm font-medium uppercase tracking-[0.15em] font-dm-sans transition-colors',
        disabled
          ? 'bg-charcoal/10 text-charcoal/30 cursor-not-allowed'
          : variant === 'rust'
            ? 'bg-rust text-cream hover:bg-[#b03f21] cursor-pointer'
            : 'bg-charcoal text-cream hover:bg-[#2d2823] cursor-pointer'
      )}
    >
      {children}
    </button>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [phase, setPhase] = useState<Phase>('start')
  const [order, setOrder] = useState<Pizza[]>([])
  const [idx, setIdx] = useState(0)
  const [options, setOptions] = useState<Ingredient[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [results, setResults] = useState<PizzaResult[]>([])
  const [reviewResult, setReviewResult] = useState<PizzaResult | null>(null)

  const pizza = order[idx]
  const runningScore = results.reduce((s, r) => s + r.points, 0)
  const runningMax = results.reduce((s, r) => s + r.maxPoints, 0)

  function startQuiz() {
    const pizzas = shuffle(PIZZAS)
    setOrder(pizzas)
    setIdx(0)
    setResults([])
    setReviewResult(null)
    setOptions(buildOptions(pizzas[0]))
    setSelected(new Set())
    setPhase('question')
  }

  function toggle(name: string) {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(name) ? next.delete(name) : next.add(name)
      return next
    })
  }

  function submit() {
    const correct = new Set(pizza.ingredients.map(i => i.name))
    const correctHits = [...selected].filter(n => correct.has(n))
    const wrongHits = [...selected].filter(n => !correct.has(n))
    const missed = [...correct].filter(n => !selected.has(n))
    const points = Math.max(0, correctHits.length - wrongHits.length)
    const result: PizzaResult = { pizza, correctHits, wrongHits, missed, points, maxPoints: pizza.ingredients.length }
    setResults(prev => [...prev, result])
    setReviewResult(result)
    setPhase('review')
  }

  function next() {
    const nextIdx = idx + 1
    if (nextIdx >= order.length) {
      persistStruggles(results)
      setPhase('final')
    } else {
      setIdx(nextIdx)
      setOptions(buildOptions(order[nextIdx]))
      setSelected(new Set())
      setPhase('question')
    }
  }

  // ── Start ──────────────────────────────────────────────────────────────────

  if (phase === 'start') {
    const savedStruggles = loadStruggles()
    const topStruggles = Object.entries(savedStruggles)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, count]) => ({ p: PIZZAS.find(x => x.id === id), count }))
      .filter((x): x is { p: Pizza; count: number } => x.p !== undefined)

    return (
      <div className="min-h-screen bg-cream">
        <div className="max-w-[480px] mx-auto min-h-screen flex flex-col">
          <Header />

          <div className="flex-1 flex flex-col px-6 py-8 gap-7">

            <div>
              <h2 className="font-playfair text-charcoal text-[22px] leading-snug">
                Can you name every<br />ingredient?
              </h2>
              <p className="font-dm-sans text-brown text-sm mt-2">
                72-hour fermented dough · 15 handmade pizzas
              </p>
            </div>

            <div className="border-t border-charcoal/15" />

            <div className="space-y-3">
              <p className="font-dm-mono text-[10px] uppercase tracking-[0.2em] text-brown">
                How it works
              </p>
              <ul className="space-y-2.5">
                {[
                  'A pizza name is shown',
                  'Select every ingredient it contains',
                  'Wrong picks deduct one point',
                ].map(rule => (
                  <li key={rule} className="flex items-start gap-3 font-dm-sans text-sm text-charcoal">
                    <span className="mt-[7px] w-1 h-1 rounded-full bg-rust shrink-0" />
                    {rule}
                  </li>
                ))}
              </ul>
            </div>

            {topStruggles.length > 0 && (
              <div className="border border-charcoal/20 p-4 space-y-3">
                <p className="font-dm-mono text-[10px] uppercase tracking-[0.2em] text-brown">
                  Your weak spots
                </p>
                {topStruggles.map(({ p, count }) => (
                  <div key={p.id} className="flex items-center justify-between">
                    <span className="font-dm-sans text-sm text-charcoal">{p.name}</span>
                    <span className="font-dm-mono text-xs text-rust">{count}× missed</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-auto">
              <PrimaryButton onClick={startQuiz} variant="rust">
                Begin Quiz
              </PrimaryButton>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── Question ───────────────────────────────────────────────────────────────

  if (phase === 'question' && pizza) {
    const progress = ((idx + 1) / order.length) * 100

    return (
      <div className="min-h-screen bg-cream">
        <div className="max-w-[480px] mx-auto min-h-screen flex flex-col">
          <Header />

          {/* Progress bar */}
          <div className="bg-charcoal/8 h-[3px] shrink-0">
            <div
              className="bg-rust h-[3px] transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex-1 flex flex-col px-6 py-5 gap-5">

            {/* Counter + running score */}
            <div className="flex items-center justify-between">
              <span className="font-dm-mono text-[11px] uppercase tracking-[0.15em] text-brown">
                Pizza {idx + 1} of {order.length}
              </span>
              <span className="font-dm-mono text-[11px] text-brown">
                {runningScore} / {runningMax} pts
              </span>
            </div>

            {/* Pizza title */}
            <div className="pb-4 border-b border-charcoal/15">
              <div className="flex items-center gap-2 mb-2">
                <TypeBadge type={pizza.type} />
                <span className="font-dm-mono text-[11px] text-brown">${pizza.price}</span>
              </div>
              <h2 className="font-playfair text-charcoal text-[32px] leading-none">
                {pizza.name}
              </h2>
              <p className="font-dm-sans text-brown text-xs mt-2">
                Select every ingredient on this pizza
              </p>
            </div>

            {/* Ingredient grid */}
            <div className="grid grid-cols-3 gap-2">
              {options.map(ing => (
                <button
                  key={ing.name}
                  type="button"
                  onClick={() => toggle(ing.name)}
                  className={cn(
                    'border px-2 py-3 text-[11px] text-center leading-tight font-dm-sans',
                    'transition-all duration-150 cursor-pointer select-none',
                    selected.has(ing.name)
                      ? 'bg-charcoal text-cream border-charcoal'
                      : 'bg-cream text-charcoal border-charcoal/25 hover:border-charcoal/55 hover:bg-white/60'
                  )}
                >
                  {ing.name}
                </button>
              ))}
            </div>

            <div className="mt-auto pt-2">
              <PrimaryButton onClick={submit} disabled={selected.size === 0} variant="rust">
                Submit Answer
              </PrimaryButton>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── Review ─────────────────────────────────────────────────────────────────

  if (phase === 'review' && reviewResult) {
    const { correctHits, wrongHits, missed, points, maxPoints } = reviewResult
    const isPerfect = wrongHits.length === 0 && missed.length === 0

    function cardClass(name: string): string {
      if (correctHits.includes(name)) return 'bg-[#edf5e1] border-[#5a8a2e] text-[#3a5a1c]'
      if (wrongHits.includes(name))   return 'bg-rust/8 border-rust text-rust'
      if (missed.includes(name))      return 'bg-gold/10 border-gold/70 text-[#7a5a10]'
      return 'bg-cream/60 border-charcoal/12 text-charcoal/35'
    }

    return (
      <div className="min-h-screen bg-cream">
        <div className="max-w-[480px] mx-auto min-h-screen flex flex-col">
          <Header />

          <div className="flex-1 flex flex-col px-6 py-5 gap-5">

            {/* Result header */}
            <div className="pb-4 border-b border-charcoal/15">
              <div className="flex items-center gap-2 mb-2">
                <TypeBadge type={reviewResult.pizza.type} />
              </div>
              <h2 className="font-playfair text-charcoal text-[32px] leading-none">
                {reviewResult.pizza.name}
              </h2>

              <div className="flex items-baseline gap-2 mt-3">
                <span className="font-dm-mono text-[28px] leading-none text-charcoal">{points}</span>
                <span className="font-dm-mono text-sm text-brown">/ {maxPoints} points</span>
                {isPerfect && (
                  <span className="font-dm-mono text-[9px] uppercase tracking-[0.2em] text-[#5a8a2e] ml-auto">
                    Perfect
                  </span>
                )}
              </div>

              {wrongHits.length > 0 && (
                <p className="font-dm-sans text-xs text-rust mt-1.5">
                  {wrongHits.length} wrong {wrongHits.length === 1 ? 'pick' : 'picks'} · {wrongHits.length} {wrongHits.length === 1 ? 'point' : 'points'} deducted
                </p>
              )}
              {missed.length > 0 && (
                <p className="font-dm-sans text-xs text-[#9a7520] mt-0.5">
                  {missed.length} ingredient{missed.length !== 1 ? 's' : ''} not selected
                </p>
              )}
            </div>

            {/* Color-coded grid */}
            <div className="grid grid-cols-3 gap-2">
              {options.map(ing => (
                <div
                  key={ing.name}
                  className={cn(
                    'border px-2 py-3 text-[11px] text-center leading-tight font-dm-sans',
                    cardClass(ing.name)
                  )}
                >
                  {ing.name}
                </div>
              ))}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-x-5 gap-y-1.5">
              {([
                { dot: 'bg-[#5a8a2e]', label: 'Correct' },
                { dot: 'bg-rust',       label: 'Wrong (−1 pt)' },
                { dot: 'bg-gold',       label: 'Missed' },
              ] as const).map(({ dot, label }) => (
                <span key={label} className="flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${dot} shrink-0`} />
                  <span className="font-dm-mono text-[9px] uppercase tracking-[0.12em] text-brown">
                    {label}
                  </span>
                </span>
              ))}
            </div>

            <div className="mt-auto pt-2">
              <PrimaryButton onClick={next} variant="charcoal">
                {idx + 1 >= order.length
                  ? 'See Final Score'
                  : `Next  ·  ${idx + 2} of ${order.length}`}
              </PrimaryButton>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── Final ──────────────────────────────────────────────────────────────────

  if (phase === 'final') {
    const totalScore = results.reduce((s, r) => s + r.points, 0)
    const maxScore = results.reduce((s, r) => s + r.maxPoints, 0)
    const pct = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0

    const grade =
      pct >= 90 ? 'Master Chef'        :
      pct >= 75 ? 'Sous Chef'          :
      pct >= 60 ? 'Line Cook'          :
      pct >= 40 ? 'Kitchen Apprentice' :
                  'Pizza Rookie'

    const sessionStruggles = results.filter(r => r.wrongHits.length > 0 || r.missed.length > 0)

    const savedStruggles = loadStruggles()
    const topHistorical = Object.entries(savedStruggles)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, count]) => ({ p: PIZZAS.find(x => x.id === id), count }))
      .filter((x): x is { p: Pizza; count: number } => x.p !== undefined)

    return (
      <div className="min-h-screen bg-cream">
        <div className="max-w-[480px] mx-auto min-h-screen flex flex-col">
          <Header />

          <div className="flex-1 flex flex-col px-6 py-8 gap-7">

            {/* Score block */}
            <div className="pb-6 border-b border-charcoal/15">
              <p className="font-dm-mono text-[10px] uppercase tracking-[0.2em] text-brown mb-3">
                Quiz Complete
              </p>
              <h2 className="font-playfair text-charcoal text-[36px] leading-none">
                {grade}
              </h2>
              <div className="flex items-baseline gap-3 mt-4">
                <span className="font-dm-mono text-[52px] leading-none text-rust">{pct}%</span>
              </div>
              <p className="font-dm-sans text-sm text-brown mt-1">
                {totalScore} out of {maxScore} points
              </p>
              <div className="mt-4 bg-charcoal/10 h-[3px]">
                <div
                  className="bg-rust h-[3px] transition-all duration-700"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            {/* Session struggles */}
            {sessionStruggles.length > 0 && (
              <div className="space-y-4">
                <p className="font-dm-mono text-[10px] uppercase tracking-[0.2em] text-brown">
                  Review These
                </p>
                {sessionStruggles.map(r => (
                  <div key={r.pizza.id} className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-playfair text-charcoal text-[17px]">{r.pizza.name}</p>
                      {r.missed.length > 0 && (
                        <p className="font-dm-sans text-[11px] text-[#9a7520] mt-0.5 leading-snug">
                          Missed: {r.missed.join(', ')}
                        </p>
                      )}
                      {r.wrongHits.length > 0 && (
                        <p className="font-dm-sans text-[11px] text-rust mt-0.5 leading-snug">
                          Wrong: {r.wrongHits.join(', ')}
                        </p>
                      )}
                    </div>
                    <span className="font-dm-mono text-xs text-brown shrink-0 mt-0.5">
                      {r.points}/{r.maxPoints}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* All-time struggles */}
            {topHistorical.length > 0 && (
              <div className="space-y-3">
                <p className="font-dm-mono text-[10px] uppercase tracking-[0.2em] text-brown">
                  All-Time Weak Spots
                </p>
                {topHistorical.map(({ p, count }) => (
                  <div key={p.id} className="flex items-center justify-between">
                    <span className="font-dm-sans text-sm text-charcoal">{p.name}</span>
                    <span className="font-dm-mono text-xs text-rust">{count}× missed</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-auto pt-2">
              <PrimaryButton onClick={startQuiz} variant="rust">
                Play Again
              </PrimaryButton>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}
