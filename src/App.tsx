import { useState } from 'react'
import { PIZZAS } from './data/pizzas'
import type { Pizza, Ingredient } from './data/pizzas'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

// ─── Types ──────────────────────────────────────────────────────────────────

type Phase = 'start' | 'question' | 'review' | 'final'

interface PizzaResult {
  pizza: Pizza
  correctHits: string[]   // correctly selected
  wrongHits: string[]     // incorrectly selected (penalty)
  missed: string[]        // correct but not selected
  points: number
  maxPoints: number
}

// ─── Constants ───────────────────────────────────────────────────────────────

const LS_KEY = 'luca_quiz_struggles'
const TARGET_OPTIONS = 12

// ─── Helpers ─────────────────────────────────────────────────────────────────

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

// ─── Component ───────────────────────────────────────────────────────────────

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

    const result: PizzaResult = {
      pizza,
      correctHits,
      wrongHits,
      missed,
      points,
      maxPoints: pizza.ingredients.length,
    }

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

  // ── Start ────────────────────────────────────────────────────────────────

  if (phase === 'start') {
    const savedStruggles = loadStruggles()
    const topStruggles = Object.entries(savedStruggles)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, count]) => ({ pizza: PIZZAS.find(p => p.id === id), count }))
      .filter((x): x is { pizza: Pizza; count: number } => x.pizza !== undefined)

    return (
      <div className="min-h-screen bg-amber-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-8 pb-8 space-y-6 text-center">
            <div>
              <div className="text-5xl mb-3">🍕</div>
              <h1 className="text-3xl font-bold tracking-tight">Pizzeria Luca</h1>
              <p className="text-muted-foreground mt-1 text-sm">How well do you know the menu?</p>
            </div>
            <p className="text-sm text-muted-foreground">
              15 pizzas · select every ingredient · wrong picks subtract points
            </p>

            {topStruggles.length > 0 && (
              <div className="text-left rounded-lg bg-amber-100 px-4 py-3 space-y-2">
                <p className="text-xs font-semibold text-amber-900 uppercase tracking-wide">
                  Your weak spots
                </p>
                {topStruggles.map(({ pizza: p, count }) => (
                  <div key={p.id} className="flex items-center justify-between">
                    <span className="text-sm text-amber-800">{p.name}</span>
                    <Badge variant="outline" className="text-xs border-amber-400 text-amber-700">
                      {count}× missed
                    </Badge>
                  </div>
                ))}
              </div>
            )}

            <Button size="lg" className="w-full" onClick={startQuiz}>
              Start Quiz
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Question ─────────────────────────────────────────────────────────────

  if (phase === 'question' && pizza) {
    const progress = ((idx + 1) / order.length) * 100

    return (
      <div className="min-h-screen bg-amber-50 p-4">
        <div className="max-w-2xl mx-auto space-y-4">

          {/* Progress bar */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground shrink-0">
              {idx + 1} / {order.length}
            </span>
            <div className="flex-1 bg-gray-200 rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-xs font-medium shrink-0 tabular-nums">
              {runningScore} / {runningMax} pts
            </span>
          </div>

          {/* Pizza header */}
          <Card>
            <CardContent className="py-6 text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Badge variant={pizza.type === 'bianco' ? 'secondary' : 'default'}>
                  {pizza.type === 'bianco' ? 'BIANCO' : 'ROSSO'}
                </Badge>
                <span className="text-sm text-muted-foreground">${pizza.price}</span>
              </div>
              <h2 className="text-2xl font-bold">{pizza.name}</h2>
              <p className="text-sm text-muted-foreground mt-2">
                Select every ingredient that belongs on this pizza
              </p>
            </CardContent>
          </Card>

          {/* Ingredient grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {options.map(ing => (
              <button
                key={ing.name}
                type="button"
                onClick={() => toggle(ing.name)}
                className={cn(
                  'rounded-lg border-2 px-2 py-3 text-xs text-center leading-snug',
                  'transition-all duration-150 cursor-pointer select-none',
                  selected.has(ing.name)
                    ? 'border-primary bg-primary/10 text-primary font-semibold'
                    : 'border-border bg-white text-foreground hover:border-primary/40 hover:bg-primary/5'
                )}
              >
                {ing.name}
              </button>
            ))}
          </div>

          <Button
            className="w-full"
            size="lg"
            onClick={submit}
            disabled={selected.size === 0}
          >
            Submit Answer
          </Button>
        </div>
      </div>
    )
  }

  // ── Review ───────────────────────────────────────────────────────────────

  if (phase === 'review' && reviewResult) {
    const { correctHits, wrongHits, missed, points, maxPoints } = reviewResult
    const isPerfect = wrongHits.length === 0 && missed.length === 0

    function cardClass(name: string): string {
      if (correctHits.includes(name)) return 'border-green-500 bg-green-50 text-green-800'
      if (wrongHits.includes(name))   return 'border-red-500 bg-red-50 text-red-800'
      if (missed.includes(name))      return 'border-amber-400 bg-amber-50 text-amber-800'
      return 'border-border bg-white/60 text-muted-foreground'
    }

    const resultIcon = isPerfect ? '🎉' : points === maxPoints ? '✅' : points > 0 ? '😅' : '😬'

    return (
      <div className="min-h-screen bg-amber-50 p-4">
        <div className="max-w-2xl mx-auto space-y-4">

          {/* Score card */}
          <Card>
            <CardContent className="py-6 text-center space-y-1">
              <div className="text-4xl mb-2">{resultIcon}</div>
              <h2 className="text-2xl font-bold">{reviewResult.pizza.name}</h2>
              <p className="text-lg font-semibold">
                {points} / {maxPoints}{' '}
                <span className="text-sm font-normal text-muted-foreground">points</span>
              </p>
              {wrongHits.length > 0 && (
                <p className="text-sm text-red-600">
                  {wrongHits.length} wrong {wrongHits.length === 1 ? 'pick' : 'picks'} —{' '}
                  {wrongHits.length} {wrongHits.length === 1 ? 'point' : 'points'} deducted
                </p>
              )}
              {missed.length > 0 && (
                <p className="text-sm text-amber-600">
                  {missed.length} ingredient{missed.length !== 1 ? 's' : ''} missed
                </p>
              )}
              {isPerfect && (
                <p className="text-sm text-green-600 font-medium">Perfect!</p>
              )}
            </CardContent>
          </Card>

          {/* Color-coded grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {options.map(ing => (
              <div
                key={ing.name}
                className={cn(
                  'rounded-lg border-2 px-2 py-3 text-xs text-center leading-snug',
                  cardClass(ing.name)
                )}
              >
                {ing.name}
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded border-2 border-green-500 bg-green-50 inline-block" />
              Correct pick
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded border-2 border-red-500 bg-red-50 inline-block" />
              Wrong pick (−1 pt)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded border-2 border-amber-400 bg-amber-50 inline-block" />
              Missed
            </span>
          </div>

          <Button className="w-full" size="lg" onClick={next}>
            {idx + 1 >= order.length ? 'See Final Results' : `Next Pizza → (${idx + 2}/${order.length})`}
          </Button>
        </div>
      </div>
    )
  }

  // ── Final ────────────────────────────────────────────────────────────────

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

    const gradeEmoji = pct >= 90 ? '👨‍🍳' : pct >= 75 ? '🍕' : pct >= 60 ? '😊' : pct >= 40 ? '📚' : '🫣'

    const sessionStruggles = results.filter(r => r.wrongHits.length > 0 || r.missed.length > 0)

    const savedStruggles = loadStruggles()
    const topHistorical = Object.entries(savedStruggles)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, count]) => ({ pizza: PIZZAS.find(p => p.id === id), count }))
      .filter((x): x is { pizza: Pizza; count: number } => x.pizza !== undefined)

    return (
      <div className="min-h-screen bg-amber-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-4">

          {/* Score summary */}
          <Card>
            <CardContent className="pt-8 pb-6 text-center space-y-3">
              <div className="text-5xl">{gradeEmoji}</div>
              <div>
                <h1 className="text-2xl font-bold">{grade}</h1>
                <p className="text-muted-foreground text-sm mt-0.5">Quiz Complete</p>
              </div>
              <div className="text-5xl font-bold tabular-nums">{pct}%</div>
              <p className="text-sm text-muted-foreground">
                {totalScore} out of {maxScore} points
              </p>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div
                  className="bg-primary h-2.5 rounded-full transition-all duration-700"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Session struggles */}
          {sessionStruggles.length > 0 && (
            <Card>
              <CardContent className="pt-4 pb-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                  Review these
                </p>
                <div className="space-y-3">
                  {sessionStruggles.map(r => (
                    <div key={r.pizza.id} className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{r.pizza.name}</p>
                        {r.missed.length > 0 && (
                          <p className="text-xs text-amber-600 leading-snug mt-0.5">
                            Missed: {r.missed.join(', ')}
                          </p>
                        )}
                        {r.wrongHits.length > 0 && (
                          <p className="text-xs text-red-600 leading-snug mt-0.5">
                            Wrong: {r.wrongHits.join(', ')}
                          </p>
                        )}
                      </div>
                      <span className="text-sm text-muted-foreground shrink-0 tabular-nums">
                        {r.points}/{r.maxPoints}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* All-time weak spots */}
          {topHistorical.length > 0 && (
            <Card>
              <CardContent className="pt-4 pb-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                  All-time weak spots
                </p>
                <div className="space-y-2">
                  {topHistorical.map(({ pizza: p, count }) => (
                    <div key={p.id} className="flex items-center justify-between">
                      <span className="text-sm">{p.name}</span>
                      <Badge variant="outline" className="text-xs">
                        struggled {count}×
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Button className="w-full" size="lg" onClick={startQuiz}>
            Play Again
          </Button>
        </div>
      </div>
    )
  }

  return null
}
