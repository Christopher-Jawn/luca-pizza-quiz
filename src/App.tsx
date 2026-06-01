import { useState } from 'react'
import type { ReactNode } from 'react'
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

// ─── Shared UI primitives ─────────────────────────────────────────────────────

function Header() {
  return (
    <header className="bg-[#1a1612] border-b border-[#c8952a]/35 px-6 pt-5 pb-6 shrink-0">
      <p className="font-dm-mono text-[#c8952a]/75 text-[9px] uppercase tracking-[0.45em] mb-3">
        Lancaster, PA
      </p>
      <h1 className="font-playfair text-[#f5f0e8] text-[30px] leading-none">
        Pizzeria{' '}
        <em className="italic font-semibold">LUCA</em>
      </h1>
    </header>
  )
}

function Ornament() {
  return (
    <div className="flex items-center gap-3 py-1">
      <div className="flex-1 h-px bg-[#1a1612]/15" />
      <span className="font-playfair text-[#c8952a] text-sm leading-none select-none">✦</span>
      <div className="flex-1 h-px bg-[#1a1612]/15" />
    </div>
  )
}

function TypeBadge({ type }: { type: 'bianco' | 'rosso' }) {
  return (
    <span className={cn(
      'font-dm-mono text-[9px] uppercase tracking-[0.25em] px-2 py-1 border',
      type === 'bianco'
        ? 'text-[#c8952a] border-[#c8952a]/45 bg-[#c8952a]/8'
        : 'text-[#c44b2b] border-[#c44b2b]/45 bg-[#c44b2b]/8'
    )}>
      {type}
    </span>
  )
}

function Label({ children }: { children: ReactNode }) {
  return (
    <p className="font-dm-mono text-[9px] uppercase tracking-[0.3em] text-[#6b4423]/70">
      {children}
    </p>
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

  const shell = (children: ReactNode) => (
    <div className="min-h-screen bg-[#f5f0e8]">
      <div className="max-w-[480px] mx-auto min-h-screen flex flex-col shadow-[0_0_60px_rgba(26,22,18,0.08)]">
        {children}
      </div>
    </div>
  )

  // ── Start ──────────────────────────────────────────────────────────────────

  if (phase === 'start') {
    const savedStruggles = loadStruggles()
    const topStruggles = Object.entries(savedStruggles)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, count]) => ({ p: PIZZAS.find(x => x.id === id), count }))
      .filter((x): x is { p: Pizza; count: number } => x.p !== undefined)

    return shell(
      <>
        <Header />

        <div className="flex-1 flex flex-col px-7 py-10 gap-8">

          {/* Hero text */}
          <div>
            <h2 className="font-playfair text-[#1a1612] text-[26px] leading-snug">
              Can you name every<br />ingredient?
            </h2>
            <p className="font-dm-sans text-[#6b4423] text-sm mt-2.5 leading-relaxed">
              72-hour fermented dough. 15 handmade pizzas.
              <br />Each one baked to order.
            </p>
          </div>

          <Ornament />

          {/* Rules */}
          <div className="space-y-4">
            <Label>How it works</Label>
            <ul className="space-y-3.5">
              {[
                ['01', 'A pizza name is shown'],
                ['02', 'Select every ingredient it contains'],
                ['03', 'Wrong picks deduct one point'],
              ].map(([num, rule]) => (
                <li key={num} className="flex items-baseline gap-3">
                  <span className="font-dm-mono text-[10px] text-[#c8952a]/60 shrink-0">{num}</span>
                  <span className="font-dm-sans text-sm text-[#1a1612]">{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Weak spots */}
          {topStruggles.length > 0 && (
            <>
              <Ornament />
              <div className="space-y-4">
                <Label>Your weak spots</Label>
                <div className="space-y-3">
                  {topStruggles.map(({ p, count }) => (
                    <div key={p.id} className="flex items-center justify-between">
                      <span className="font-playfair text-[#1a1612] text-[16px] italic">{p.name}</span>
                      <span className="font-dm-mono text-[10px] text-[#c44b2b]">{count}× missed</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* CTA */}
          <div className="mt-auto pt-4 space-y-3">
            <button
              type="button"
              onClick={startQuiz}
              className="w-full border border-[#1a1612]/70 text-[#1a1612] py-4 font-dm-mono text-[11px] uppercase tracking-[0.35em] hover:bg-[#1a1612] hover:text-[#f5f0e8] transition-all duration-300 cursor-pointer"
            >
              Begin Quiz
            </button>
            <p className="font-dm-mono text-[9px] text-center text-[#6b4423]/50 uppercase tracking-[0.2em]">
              {PIZZAS.length} pizzas · scored
            </p>
          </div>
        </div>
      </>
    )
  }

  // ── Question ───────────────────────────────────────────────────────────────

  if (phase === 'question' && pizza) {
    const progress = ((idx + 1) / order.length) * 100

    return shell(
      <>
        <Header />

        {/* Progress bar — gold fill on charcoal track */}
        <div className="bg-[#1a1612]/12 h-[2px] shrink-0">
          <div
            className="bg-[#c8952a] h-[2px] transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex-1 flex flex-col px-7 py-6 gap-6">

          {/* Meta row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <TypeBadge type={pizza.type} />
              <span className="font-dm-mono text-[10px] text-[#6b4423]/60">${pizza.price}</span>
            </div>
            <span className="font-dm-mono text-[10px] text-[#6b4423]/70">
              {idx + 1} <span className="opacity-40">/</span> {order.length}
              <span className="ml-3 text-[#1a1612]">{runningScore}<span className="opacity-40"> pts</span></span>
            </span>
          </div>

          {/* Pizza name — hero element */}
          <div className="border-b border-[#1a1612]/12 pb-6">
            <h2 className="font-playfair text-[#1a1612] text-[48px] leading-[1.05] -tracking-[0.01em]">
              {pizza.name}
            </h2>
            <p className="font-dm-sans text-[#6b4423]/70 text-[12px] mt-3 uppercase tracking-[0.12em]">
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
                  'border px-2.5 py-4 text-[11px] text-center leading-snug font-dm-sans',
                  'transition-all duration-150 cursor-pointer select-none',
                  selected.has(ing.name)
                    ? 'bg-[#1a1612] text-[#f5f0e8] border-[#1a1612]'
                    : 'bg-[#f5f0e8] text-[#1a1612] border-[#6b4423]/25 hover:border-[#6b4423]/55 hover:bg-white/50'
                )}
              >
                {ing.name}
              </button>
            ))}
          </div>

          {/* Submit */}
          <div className="mt-auto">
            <button
              type="button"
              onClick={submit}
              disabled={selected.size === 0}
              className={cn(
                'w-full py-4 font-dm-mono text-[11px] uppercase tracking-[0.35em] transition-all duration-200',
                selected.size > 0
                  ? 'bg-[#c44b2b] text-[#f5f0e8] cursor-pointer hover:bg-[#b03f21]'
                  : 'bg-[#1a1612]/8 text-[#1a1612]/25 cursor-not-allowed'
              )}
            >
              Submit Answer
            </button>
          </div>
        </div>
      </>
    )
  }

  // ── Review ─────────────────────────────────────────────────────────────────

  if (phase === 'review' && reviewResult) {
    const { correctHits, wrongHits, missed, points, maxPoints } = reviewResult
    const isPerfect = wrongHits.length === 0 && missed.length === 0

    function cardClass(name: string): string {
      if (correctHits.includes(name)) return 'bg-[#eef5e4] border-[#5a8a2e] text-[#3a5a1c]'
      if (wrongHits.includes(name))   return 'bg-[#c44b2b]/8 border-[#c44b2b] text-[#c44b2b]'
      if (missed.includes(name))      return 'bg-[#c8952a]/10 border-[#c8952a]/70 text-[#7a5510]'
      return 'bg-[#f5f0e8]/50 border-[#1a1612]/8 text-[#1a1612]/22 opacity-40'
    }

    return shell(
      <>
        <Header />

        <div className="flex-1 flex flex-col px-7 py-6 gap-6">

          {/* Result header */}
          <div className="border-b border-[#1a1612]/12 pb-6">
            <div className="flex items-start justify-between gap-2 mb-3">
              <TypeBadge type={reviewResult.pizza.type} />
              {isPerfect && (
                <span className="font-dm-mono text-[9px] uppercase tracking-[0.25em] text-[#5a8a2e]">
                  Perfect
                </span>
              )}
            </div>

            <h2 className="font-playfair text-[#1a1612] text-[48px] leading-[1.05] -tracking-[0.01em]">
              {reviewResult.pizza.name}
            </h2>

            <div className="flex items-baseline gap-2 mt-3">
              <span className="font-dm-mono text-[32px] leading-none text-[#1a1612]">{points}</span>
              <span className="font-dm-mono text-sm text-[#6b4423]/70">/ {maxPoints} points</span>
            </div>

            <div className="mt-2 space-y-0.5">
              {wrongHits.length > 0 && (
                <p className="font-dm-sans text-[11px] text-[#c44b2b]">
                  {wrongHits.length} wrong {wrongHits.length === 1 ? 'pick' : 'picks'} — {wrongHits.length} {wrongHits.length === 1 ? 'point' : 'points'} deducted
                </p>
              )}
              {missed.length > 0 && (
                <p className="font-dm-sans text-[11px] text-[#9a6a10]">
                  {missed.length} ingredient{missed.length !== 1 ? 's' : ''} not selected
                </p>
              )}
            </div>
          </div>

          {/* Color-coded grid */}
          <div className="grid grid-cols-3 gap-2">
            {options.map(ing => (
              <div
                key={ing.name}
                className={cn(
                  'border px-2.5 py-4 text-[11px] text-center leading-snug font-dm-sans transition-opacity',
                  cardClass(ing.name)
                )}
              >
                {ing.name}
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {([
              { dot: 'bg-[#5a8a2e]', label: 'Correct' },
              { dot: 'bg-[#c44b2b]', label: 'Wrong (−1)' },
              { dot: 'bg-[#c8952a]', label: 'Missed' },
              { dot: 'bg-[#1a1612]/20', label: 'Not on pizza' },
            ] as const).map(({ dot, label }) => (
              <span key={label} className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${dot} shrink-0`} />
                <span className="font-dm-mono text-[9px] uppercase tracking-[0.1em] text-[#6b4423]/70">
                  {label}
                </span>
              </span>
            ))}
          </div>

          {/* Next */}
          <div className="mt-auto">
            <button
              type="button"
              onClick={next}
              className="w-full bg-[#1a1612] text-[#f5f0e8] py-4 font-dm-mono text-[11px] uppercase tracking-[0.35em] hover:bg-[#2e2823] transition-colors cursor-pointer"
            >
              {idx + 1 >= order.length
                ? 'See Final Score'
                : `Next  ·  ${idx + 2} of ${order.length}`}
            </button>
          </div>
        </div>
      </>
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

    return shell(
      <>
        <Header />

        <div className="flex-1 flex flex-col px-7 py-10 gap-9">

          {/* Score hero */}
          <div className="border-b border-[#1a1612]/12 pb-8">
            <Label>Quiz Complete</Label>
            <h2 className="font-playfair text-[#1a1612] text-[42px] leading-tight mt-2">
              {grade}
            </h2>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-dm-mono text-[56px] leading-none text-[#c44b2b]">{pct}%</span>
            </div>
            <p className="font-dm-sans text-[#6b4423] text-sm mt-1">
              {totalScore} out of {maxScore} points
            </p>
            <div className="mt-5 bg-[#1a1612]/10 h-[2px]">
              <div
                className="bg-[#c44b2b] h-[2px] transition-all duration-700"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Session struggles */}
          {sessionStruggles.length > 0 && (
            <div className="space-y-5">
              <Label>Review These</Label>
              <div className="space-y-5">
                {sessionStruggles.map(r => (
                  <div key={r.pizza.id} className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-playfair text-[#1a1612] text-[19px] leading-snug italic">
                        {r.pizza.name}
                      </p>
                      {r.missed.length > 0 && (
                        <p className="font-dm-sans text-[11px] text-[#9a6a10] mt-1 leading-snug">
                          Missed: {r.missed.join(', ')}
                        </p>
                      )}
                      {r.wrongHits.length > 0 && (
                        <p className="font-dm-sans text-[11px] text-[#c44b2b] mt-0.5 leading-snug">
                          Wrong: {r.wrongHits.join(', ')}
                        </p>
                      )}
                    </div>
                    <span className="font-dm-mono text-xs text-[#6b4423]/70 shrink-0 mt-0.5">
                      {r.points}/{r.maxPoints}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* All-time struggles */}
          {topHistorical.length > 0 && (
            <>
              <Ornament />
              <div className="space-y-4">
                <Label>All-Time Weak Spots</Label>
                <div className="space-y-3">
                  {topHistorical.map(({ p, count }) => (
                    <div key={p.id} className="flex items-center justify-between">
                      <span className="font-playfair text-[#1a1612] text-[16px] italic">{p.name}</span>
                      <span className="font-dm-mono text-[10px] text-[#c44b2b]">{count}× missed</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Play again */}
          <div className="mt-auto space-y-3">
            <button
              type="button"
              onClick={startQuiz}
              className="w-full border border-[#1a1612]/70 text-[#1a1612] py-4 font-dm-mono text-[11px] uppercase tracking-[0.35em] hover:bg-[#1a1612] hover:text-[#f5f0e8] transition-all duration-300 cursor-pointer"
            >
              Play Again
            </button>
          </div>
        </div>
      </>
    )
  }

  return null
}
