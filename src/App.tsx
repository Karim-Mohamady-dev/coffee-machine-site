import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Check,
  CheckCircle,
  Coffee,
  CoffeeBean,
  Globe,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Timer,
  Trash,
  X,
} from '@phosphor-icons/react'
import { detectLang, useDict, type Lang } from './i18n.ts'

type DrinkId = 'espresso' | 'latte' | 'cappuccino' | 'mocha'
type Strength = 'mild' | 'balanced' | 'bold'
type StageId = 'grinding' | 'pouring' | 'steaming'

const DRINK_IDS: DrinkId[] = ['espresso', 'latte', 'cappuccino', 'mocha']
const STRENGTHS: Strength[] = ['mild', 'balanced', 'bold']

const DRINK_STYLE: Record<DrinkId, { price: number; pour: string; milk: string | null; fill: number }> = {
  espresso: { price: 3.5, pour: '#2e1503', milk: null, fill: 45 },
  latte: { price: 4.5, pour: '#5a3a1a', milk: '#e8d5b0', fill: 88 },
  cappuccino: { price: 4.5, pour: '#4a2e12', milk: '#f2e6c8', fill: 82 },
  mocha: { price: 5.0, pour: '#3a2210', milk: '#e8d5b0', fill: 88 },
}

const BEANS: { id: string; price: number }[] = [
  { id: 'ethiopia', price: 18 },
  { id: 'colombia', price: 16 },
  { id: 'brazil', price: 14 },
  { id: 'kenya', price: 22 },
  { id: 'sumatra', price: 24 },
  { id: 'house', price: 12 },
]

const GRIND_MS: Record<Strength, number> = { mild: 2500, balanced: 3000, bold: 4000 }
const POUR_MS = 4000
const STEAM_MS = 3000

type CartItem = { id: string; qty: number }

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem('coffee-machine-site-cart')
    if (!raw) return []
    const parsed = JSON.parse(raw) as CartItem[]
    return Array.isArray(parsed) ? parsed.filter((i) => BEANS.some((b) => b.id === i.id) && i.qty > 0) : []
  } catch {
    return []
  }
}

function loadDrink(): DrinkId {
  try {
    const saved = localStorage.getItem('coffee-machine-site-drink')
    if (saved === 'espresso' || saved === 'latte' || saved === 'cappuccino' || saved === 'mocha') return saved
  } catch {
    // ignore
  }
  return 'latte'
}

function loadStrength(): Strength {
  try {
    const saved = localStorage.getItem('coffee-machine-site-strength')
    if (saved === 'mild' || saved === 'balanced' || saved === 'bold') return saved
  } catch {
    // ignore
  }
  return 'balanced'
}

const money = (n: number) => `$${n.toFixed(2)}`

export default function App() {
  const [lang, setLang] = useState<Lang>(() => detectLang())
  const { t, dict } = useDict(lang)
  const [drink, setDrink] = useState<DrinkId>(() => loadDrink())
  const [strength, setStrength] = useState<Strength>(() => loadStrength())
  const [cart, setCart] = useState<CartItem[]>(() => loadCart())
  const [cartOpen, setCartOpen] = useState(false)
  const [addedId, setAddedId] = useState<string | null>(null)

  // Brewing state
  const [brewing, setBrewing] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [ready, setReady] = useState(false)
  const totalMs = GRIND_MS[strength] + POUR_MS + STEAM_MS
  const timerRef = useRef<number | null>(null)

  const stage: StageId | 'idle' | 'done' = !brewing && !ready
    ? 'idle'
    : ready
      ? 'done'
      : elapsed < GRIND_MS[strength]
        ? 'grinding'
        : elapsed < GRIND_MS[strength] + POUR_MS
          ? 'pouring'
          : 'steaming'

  const progress = brewing || ready ? Math.min(100, (elapsed / totalMs) * 100) : 0
  const pourProgress = stage === 'pouring'
    ? (elapsed - GRIND_MS[strength]) / POUR_MS
    : stage === 'steaming' || stage === 'done'
      ? 1
      : 0
  const fillPct = Math.round(DRINK_STYLE[drink].fill * pourProgress)

  const steps = dict.drinks[drink].steps
  const stepFractions = useMemo(() => {
    const n = steps.length
    return steps.map((_, i) => Math.min(0.95, 0.08 + (i / n) * 0.85))
  }, [steps])
  const checkedCount = brewing || ready ? stepFractions.filter((f) => elapsed / totalMs >= f).length : 0

  useEffect(() => {
    if (!brewing) return
    timerRef.current = window.setInterval(() => {
      setElapsed((e) => {
        const next = e + 100
        if (next >= totalMs) {
          if (timerRef.current) window.clearInterval(timerRef.current)
          setBrewing(false)
          setReady(true)
          return totalMs
        }
        return next
      })
    }, 100)
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
    }
  }, [brewing, totalMs])

  useEffect(() => {
    try {
      localStorage.setItem('coffee-machine-site-lang', lang)
      document.documentElement.lang = lang
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    } catch {
      // ignore
    }
  }, [lang])

  useEffect(() => {
    try {
      localStorage.setItem('coffee-machine-site-cart', JSON.stringify(cart))
    } catch {
      // ignore
    }
  }, [cart])

  useEffect(() => {
    try {
      localStorage.setItem('coffee-machine-site-drink', drink)
      localStorage.setItem('coffee-machine-site-strength', strength)
    } catch {
      // ignore
    }
  }, [drink, strength])

  const startBrew = () => {
    setReady(false)
    setElapsed(0)
    setBrewing(true)
  }

  const resetBrew = () => {
    setReady(false)
    setElapsed(0)
    setBrewing(false)
  }

  const pickDrink = (d: DrinkId) => {
    if (brewing) return
    setDrink(d)
    setReady(false)
    setElapsed(0)
  }

  const addToCart = (id: string) => {
    setCart((c) => {
      const found = c.find((i) => i.id === id)
      if (found) return c.map((i) => (i.id === id ? { ...i, qty: i.qty + 1 } : i))
      return [...c, { id, qty: 1 }]
    })
    setAddedId(id)
    window.setTimeout(() => setAddedId((cur) => (cur === id ? null : cur)), 1500)
  }

  const setQty = (id: string, qty: number) => {
    setCart((c) => (qty <= 0 ? c.filter((i) => i.id !== id) : c.map((i) => (i.id === id ? { ...i, qty } : i))))
  }

  const subtotal = cart.reduce((sum, item) => {
    const bean = BEANS.find((b) => b.id === item.id)
    return sum + (bean ? bean.price * item.qty : 0)
  }, 0)
  const cartCount = cart.reduce((n, i) => n + i.qty, 0)
  const style = DRINK_STYLE[drink]

  return (
    <div className="min-h-screen bg-[#120c07] text-[#f5ead1]">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-[#d4af37]/25 bg-[#120c07]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <a href="#top" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#d4af37] text-[#120c07]">
              <Coffee size={20} weight="fill" />
            </span>
            <span className="font-display text-xl font-bold tracking-wide">Brewsmith</span>
            <span className="hidden rounded-full border border-[#d4af37]/50 px-2 py-0.5 text-[11px] font-semibold text-[#e8c97a] sm:inline">
              {t('common.demo')}
            </span>
          </a>
          <nav className="hidden items-center gap-5 text-sm font-semibold text-[#e8c97a] md:flex">
            <a href="#brewer" className="hover:text-[#f5ead1]">{t('nav.brewer')}</a>
            <a href="#beans" className="hover:text-[#f5ead1]">{t('nav.beans')}</a>
            <a href="#how" className="hover:text-[#f5ead1]">{t('nav.how')}</a>
          </nav>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="flex items-center gap-1.5 rounded-full border border-[#d4af37]/50 px-3 py-1.5 text-sm font-semibold text-[#e8c97a] hover:bg-[#d4af37]/10"
            >
              <Globe size={16} />
              {t('common.language')}
            </button>
            <button
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-1.5 rounded-full bg-[#d4af37] px-3 py-1.5 text-sm font-bold text-[#120c07] hover:bg-[#e8c97a]"
              aria-label={t('nav.cart')}
            >
              <ShoppingBag size={16} weight="fill" />
              <span className="hidden sm:inline">{t('nav.cart')}</span>
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -end-1.5 grid h-5 w-5 place-items-center rounded-full bg-[#f5ead1] text-[11px] font-extrabold text-[#120c07]">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="mx-auto max-w-6xl px-4 pt-12 pb-8 text-center">
        <p className="mx-auto inline-block rounded-full border border-[#d4af37]/40 bg-[#d4af37]/10 px-4 py-1 text-xs font-bold tracking-widest text-[#e8c97a] uppercase">
          {t('hero.badge')}
        </p>
        <h1 className="font-display mt-5 text-5xl leading-[1.05] font-extrabold sm:text-6xl">
          {t('hero.titleA')}
          <span className="block text-[#d4af37]">{t('hero.titleB')}</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#e8c97a]/90 sm:text-lg">
          {t('hero.sub')}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#brewer"
            className="rounded-full bg-[#d4af37] px-6 py-3 text-sm font-bold text-[#120c07] hover:bg-[#e8c97a]"
          >
            {t('hero.ctaBrew')}
          </a>
          <a
            href="#beans"
            className="rounded-full border border-[#d4af37]/60 px-6 py-3 text-sm font-bold text-[#e8c97a] hover:bg-[#d4af37]/10"
          >
            {t('hero.ctaBeans')}
          </a>
        </div>
        <p className="mt-4 text-xs text-[#e8c97a]/60">{t('hero.note')}</p>
      </section>

      {/* Brewer */}
      <section id="brewer" className="mx-auto max-w-6xl px-4 pb-14">
        <div className="text-center">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">{t('brew.title')}</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#e8c97a]/85 sm:text-base">{t('brew.sub')}</p>
        </div>

        {/* Drink selector */}
        <div className="mt-8">
          <h3 className="text-center text-lg font-bold">{t('drinks.title')}</h3>
          <p className="mt-1 text-center text-sm text-[#e8c97a]/75">{t('drinks.sub')}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {DRINK_IDS.map((id) => {
              const active = drink === id
              return (
                <button
                  key={id}
                  onClick={() => pickDrink(id)}
                  disabled={brewing}
                  className={`rounded-2xl border p-4 text-start transition disabled:opacity-60 ${
                    active
                      ? 'border-[#d4af37] bg-[#d4af37]/15 shadow-[0_0_0_1px_#d4af37]'
                      : 'border-[#d4af37]/25 bg-[#1a130b] hover:border-[#d4af37]/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Coffee size={22} className={active ? 'text-[#d4af37]' : 'text-[#e8c97a]/70'} weight="fill" />
                    <span className="text-sm font-extrabold text-[#d4af37]">{money(DRINK_STYLE[id].price)}</span>
                  </div>
                  <p className="mt-2 font-bold">{dict.drinks[id].name}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#e8c97a]/80">{dict.drinks[id].desc}</p>
                  {active && (
                    <p className="mt-2 flex items-center gap-1 text-xs font-bold text-[#d4af37]">
                      <Check size={13} weight="bold" />
                    </p>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          {/* Machine */}
          <div className="rounded-3xl border border-[#d4af37]/25 bg-[#1a130b] p-5 lg:col-span-3">
            {/* Display */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#120c07] px-4 py-3">
              <div>
                <p className="text-[11px] font-bold tracking-widest text-[#e8c97a]/70 uppercase">{t('brew.stage')}</p>
                <p className="font-display text-lg font-bold text-[#d4af37]">
                  {stage === 'idle' && dict.drinks[drink].name}
                  {stage === 'grinding' && t('brew.grinding')}
                  {stage === 'pouring' && t('brew.pouring')}
                  {stage === 'steaming' && t('brew.steaming')}
                  {stage === 'done' && t('brew.ready')}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[#e8c97a]">
                <Timer size={20} />
                <span className="font-mono text-xl font-bold tabular-nums">
                  {(elapsed / 1000).toFixed(1)}s
                </span>
                <span className="text-xs text-[#e8c97a]/60">/ {(totalMs / 1000).toFixed(1)}s</span>
              </div>
              <span
                className={`h-3 w-3 rounded-full ${brewing ? 'bg-[#d4af37] anim-glow' : ready ? 'bg-green-400' : 'bg-[#e8c97a]/30'}`}
                aria-hidden
              />
            </div>

            {/* Progress bar */}
            <div className="mt-4">
              <div className="h-2.5 overflow-hidden rounded-full bg-[#120c07]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#c49a2e] via-[#d4af37] to-[#e8c97a] transition-[width] duration-100"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs font-semibold text-[#e8c97a]/70">
                {t('brew.timer')}: {Math.round(progress)}%
              </p>
            </div>

            {/* Machine body */}
            <div className="relative mx-auto mt-6 w-full max-w-md rounded-t-[2rem] border border-[#d4af37]/30 bg-gradient-to-b from-[#332412] to-[#241a0e] px-6 pt-5 pb-0 shadow-2xl">
              {/* Hopper + grinder */}
              <div className="flex items-start justify-center gap-6">
                <div className="flex flex-col items-center">
                  <div className="flex h-12 w-20 items-end justify-center gap-1 overflow-hidden rounded-t-full border-2 border-[#d4af37]/60 bg-[#120c07] pb-1">
                    <span className={stage === 'grinding' ? 'anim-bean' : ''}><CoffeeBean size={20} className="text-[#d4af37]" weight="fill" /></span>
                    <span className={stage === 'grinding' ? 'anim-bean' : ''} style={{ animationDelay: '0.1s' }}><CoffeeBean size={20} className="text-[#e8c97a]" weight="fill" /></span>
                  </div>
                  <div className="h-2 w-20 bg-[#d4af37]/70" />
                  <div className={`mt-1 grid h-8 w-8 place-items-center rounded-full border-2 border-[#d4af37] bg-[#120c07] text-[#d4af37] ${stage === 'grinding' ? 'anim-grinder' : ''}`}>
                    <CoffeeBean size={16} weight="fill" />
                  </div>
                </div>
                {/* Brand plate */}
                <div className="mt-2 rounded-lg border border-[#d4af37]/40 bg-[#120c07] px-3 py-2 text-center">
                  <p className="font-display text-sm font-bold tracking-widest text-[#d4af37]">BREWSMITH</p>
                  <p className="text-[10px] text-[#e8c97a]/70">{dict.drinks[drink].name} · {money(style.price)}</p>
                </div>
              </div>

              {/* Group head + spout */}
              <div className="relative mx-auto mt-3 flex w-56 flex-col items-center">
                <div className="h-4 w-40 rounded-md bg-[#d4af37]/80" />
                <div className="h-3 w-24 rounded-b-lg bg-[#120c07] ring-1 ring-[#d4af37]/40" />
                <div className="h-2 w-10 bg-[#d4af37]" />
                {/* Pour stream */}
                <div className="relative h-24 w-10">
                  {stage === 'pouring' && (
                    <div
                      className="anim-pour absolute top-0 left-1/2 h-full w-2 -translate-x-1/2 rounded-full"
                      style={{ background: style.pour }}
                    />
                  )}
                  {stage === 'pouring' && (
                    <div className="anim-drip absolute top-16 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full" style={{ background: style.pour }} />
                  )}
                </div>
                {/* Steam wand */}
                <div className="absolute top-6 -end-10 hidden items-start sm:flex">
                  <div className="h-14 w-1.5 rotate-12 rounded-full bg-[#d4af37]/80" />
                  {stage === 'steaming' && (
                    <div className="relative -ms-1 mt-10">
                      <span className="anim-steam absolute block h-6 w-2 rounded-full bg-white/70" style={{ animationDelay: '0s' }} />
                      <span className="anim-steam absolute -start-2 block h-5 w-2 rounded-full bg-white/50" style={{ animationDelay: '0.5s' }} />
                      <span className="anim-steam absolute start-2 block h-5 w-2 rounded-full bg-white/50" style={{ animationDelay: '1s' }} />
                    </div>
                  )}
                </div>
              </div>

              {/* Cup */}
              <div className="relative mx-auto -mt-1 flex w-40 flex-col items-center">
                <div className="relative h-24 w-32 overflow-hidden rounded-b-[2rem] rounded-t-md border-2 border-[#f5ead1] bg-[#f5ead1]/10">
                  {/* fill */}
                  <div
                    className="cup-fill absolute bottom-0 left-0 w-full"
                    style={{ height: `${fillPct}%`, background: style.pour }}
                  >
                    {style.milk && fillPct > 10 && (
                      <div className="absolute top-0 left-0 h-[28%] w-full" style={{ background: style.milk, opacity: 0.9 }} />
                    )}
                  </div>
                  {/* crema dots */}
                  {ready && (
                    <div className="absolute inset-x-0 bottom-1 flex justify-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#e8c97a]/80" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[#e8c97a]/60" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[#e8c97a]/80" />
                    </div>
                  )}
                  {/* steam over cup when ready */}
                  {ready && (
                    <div className="absolute -top-1 left-1/2">
                      <span className="anim-steam absolute block h-5 w-1.5 rounded-full bg-white/60" />
                      <span className="anim-steam absolute -start-2 block h-4 w-1.5 rounded-full bg-white/40" style={{ animationDelay: '0.6s' }} />
                    </div>
                  )}
                </div>
                <div className="absolute top-6 -end-3 h-8 w-5 rounded-e-full border-2 border-[#f5ead1]" />
                <div className="mt-2 h-1.5 w-44 rounded-full bg-[#d4af37]/50" />
                <p className="mt-1 mb-3 text-[11px] font-semibold text-[#e8c97a]/70">{t('brew.cupLabel')} · {fillPct}%</p>
              </div>
            </div>

            {/* Brew button + ready state */}
            <div className="mt-5 text-center">
              {ready ? (
                <div className="rounded-2xl border border-green-400/40 bg-green-400/10 p-4">
                  <p className="flex items-center justify-center gap-2 text-lg font-bold text-green-300">
                    <CheckCircle size={22} weight="fill" /> {t('brew.ready')}
                  </p>
                  <p className="mt-1 text-sm text-[#e8c97a]/85">{t('brew.readySub')}</p>
                  <button
                    onClick={resetBrew}
                    className="mt-3 rounded-full bg-[#d4af37] px-5 py-2 text-sm font-bold text-[#120c07] hover:bg-[#e8c97a]"
                  >
                    {t('brew.reset')}
                  </button>
                </div>
              ) : (
                <button
                  onClick={startBrew}
                  disabled={brewing}
                  className="rounded-full bg-[#d4af37] px-8 py-3.5 text-base font-extrabold text-[#120c07] shadow-lg shadow-[#d4af37]/20 hover:bg-[#e8c97a] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {brewing ? t('brew.brewing') : t('brew.brewBtn')}
                </button>
              )}
            </div>
          </div>

          {/* Steps + strength */}
          <div className="flex flex-col gap-6 lg:col-span-2">
            <div className="rounded-3xl border border-[#d4af37]/25 bg-[#1a130b] p-5">
              <h3 className="text-lg font-bold">{t('brew.stepsTitle')}</h3>
              <ol className="mt-3 space-y-2.5">
                {steps.map((step, i) => {
                  const done = i < checkedCount
                  const active = brewing && i === checkedCount
                  return (
                    <li
                      key={i}
                      className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 text-sm ${
                        done
                          ? 'border-green-400/40 bg-green-400/10'
                          : active
                            ? 'border-[#d4af37] bg-[#d4af37]/10'
                            : 'border-[#d4af37]/15 bg-[#120c07]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold ${
                          done ? 'bg-green-400 text-[#120c07]' : active ? 'bg-[#d4af37] text-[#120c07]' : 'bg-[#332412] text-[#e8c97a]'
                        }`}
                      >
                        {done ? <Check size={12} weight="bold" /> : i + 1}
                      </span>
                      <span className={done ? 'text-[#e8c97a]/90 line-through' : ''}>{step}</span>
                    </li>
                  )
                })}
              </ol>
            </div>

            <div className="rounded-3xl border border-[#d4af37]/25 bg-[#1a130b] p-5">
              <h3 className="text-lg font-bold">{t('brew.strength')}</h3>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {STRENGTHS.map((s) => {
                  const active = strength === s
                  return (
                    <button
                      key={s}
                      onClick={() => setStrength(s)}
                      disabled={brewing}
                      className={`rounded-xl border px-2 py-3 text-sm font-bold disabled:opacity-60 ${
                        active ? 'border-[#d4af37] bg-[#d4af37] text-[#120c07]' : 'border-[#d4af37]/30 text-[#e8c97a] hover:border-[#d4af37]/60'
                      }`}
                    >
                      {t(`brew.strength${s === 'mild' ? 'Mild' : s === 'balanced' ? 'Balanced' : 'Bold'}`)}
                      <span className="mt-1 flex justify-center gap-0.5">
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            size={12}
                            weight="fill"
                            className={
                              n <= (s === 'mild' ? 1 : s === 'balanced' ? 2 : 3)
                                ? active
                                  ? 'text-[#120c07]'
                                  : 'text-[#d4af37]'
                                : 'text-[#e8c97a]/25'
                            }
                          />
                        ))}
                      </span>
                    </button>
                  )
                })}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#e8c97a]/75">
                {t(`brew.strength${strength === 'mild' ? 'Mild' : strength === 'balanced' ? 'Balanced' : 'Bold'}Note`)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-4 pb-14">
        <div className="text-center">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">{t('how.title')}</h2>
          <p className="mt-2 text-sm text-[#e8c97a]/85 sm:text-base">{t('how.sub')}</p>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {(['s1', 's2', 's3'] as const).map((k) => (
            <div key={k} className="rounded-3xl border border-[#d4af37]/25 bg-[#1a130b] p-5">
              <Coffee size={26} className="text-[#d4af37]" weight="fill" />
              <h3 className="mt-3 font-bold">{dict.how[k].title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[#e8c97a]/85">{dict.how[k].desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Beans store */}
      <section id="beans" className="mx-auto max-w-6xl px-4 pb-16">
        <div className="text-center">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">{t('beans.title')}</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#e8c97a]/85 sm:text-base">{t('beans.sub')}</p>
          <p className="mt-2 text-xs text-[#e8c97a]/60">{t('beans.demoNote')}</p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BEANS.map((bean) => {
            const info = dict.beans.items[bean.id as keyof typeof dict.beans.items]
            const inCart = cart.find((i) => i.id === bean.id)?.qty ?? 0
            return (
              <article key={bean.id} className="flex flex-col rounded-3xl border border-[#d4af37]/25 bg-[#1a130b] p-5">
                <div className="flex items-start justify-between">
                  <div className="grid h-16 w-12 place-items-center rounded-lg bg-gradient-to-b from-[#8a5a2b] to-[#5a3a1a] shadow-inner">
                    <CoffeeBean size={26} className="text-[#e8c97a]" weight="fill" />
                  </div>
                  <span className="rounded-full border border-[#d4af37]/40 px-2.5 py-1 text-[11px] font-bold text-[#e8c97a]">
                    {info.roast}
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-bold">{info.name}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-[#e8c97a]/85">{info.desc}</p>
                <p className="mt-2 text-xs text-[#e8c97a]/60">{t('beans.bag')}</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="font-display text-xl font-bold text-[#d4af37]">{money(bean.price)}</span>
                  <button
                    onClick={() => addToCart(bean.id)}
                    className="flex items-center gap-1.5 rounded-full bg-[#d4af37] px-4 py-2 text-sm font-bold text-[#120c07] hover:bg-[#e8c97a]"
                  >
                    <Plus size={15} weight="bold" />
                    {addedId === bean.id ? t('beans.added') : t('beans.add')}
                  </button>
                </div>
                {inCart > 0 && (
                  <p className="mt-2 text-xs font-bold text-[#d4af37]">
                    {t('cart.qty')}: {inCart}
                  </p>
                )}
              </article>
            )
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#d4af37]/25 bg-[#1a130b]">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:grid-cols-3">
          <div>
            <p className="font-display text-xl font-bold">Brewsmith</p>
            <p className="mt-2 text-sm leading-relaxed text-[#e8c97a]/85">{t('footer.tagline')}</p>
          </div>
          <div>
            <p className="font-bold">{t('footer.hoursTitle')}</p>
            <p className="mt-2 text-sm leading-relaxed text-[#e8c97a]/85">{t('footer.hours')}</p>
          </div>
          <div>
            <p className="text-sm leading-relaxed text-[#e8c97a]/75">{t('footer.demo')}</p>
            <p className="mt-3 text-xs text-[#e8c97a]/60">{t('footer.rights')}</p>
          </div>
        </div>
      </footer>

      {/* Cart drawer */}
      {cartOpen && <CartDrawer t={t} dict={dict} cart={cart} setQty={setQty} setCart={setCart} subtotal={subtotal} onClose={() => setCartOpen(false)} />}
    </div>
  )
}

function CartDrawer({
  t,
  dict,
  cart,
  setQty,
  setCart,
  subtotal,
  onClose,
}: {
  t: (path: string) => string
  dict: unknown
  cart: CartItem[]
  setQty: (id: string, qty: number) => void
  setCart: (c: CartItem[]) => void
  subtotal: number
  onClose: () => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [nameError, setNameError] = useState('')
  const [emailError, setEmailError] = useState('')
  const [orderNo, setOrderNo] = useState<string | null>(null)
  const d = dict as typeof import('./i18n.ts').dicts.en

  const placeOrder = () => {
    let ok = true
    if (!name.trim()) {
      setNameError(t('cart.nameError'))
      ok = false
    } else setNameError('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError(t('cart.emailError'))
      ok = false
    } else setEmailError('')
    if (!ok || cart.length === 0) return
    setOrderNo(`BRW-${Math.floor(100000 + Math.random() * 900000)}`)
    setCart([])
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70" onClick={onClose}>
      <aside
        className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-[#1a130b] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">{t('cart.title')}</h2>
          <button onClick={onClose} className="rounded-full border border-[#d4af37]/40 p-2 text-[#e8c97a] hover:bg-[#d4af37]/10" aria-label={t('cart.close')}>
            <X size={18} />
          </button>
        </div>

        {orderNo ? (
          <div className="mt-6 rounded-2xl border border-green-400/40 bg-green-400/10 p-5 text-center">
            <CheckCircle size={44} className="mx-auto text-green-300" weight="fill" />
            <p className="mt-3 text-xl font-bold text-green-300">{t('cart.confirmTitle')}</p>
            <p className="mt-2 text-sm leading-relaxed text-[#e8c97a]/90">{t('cart.confirmBody')}</p>
            <p className="mt-4 rounded-full bg-[#120c07] px-4 py-2 text-sm font-bold text-[#d4af37]">
              {t('cart.orderNumber')}: {orderNo}
            </p>
            <button
              onClick={() => {
                setOrderNo(null)
                onClose()
              }}
              className="mt-5 rounded-full bg-[#d4af37] px-5 py-2.5 text-sm font-bold text-[#120c07] hover:bg-[#e8c97a]"
            >
              {t('cart.continue')}
            </button>
          </div>
        ) : cart.length === 0 ? (
          <div className="mt-10 text-center">
            <ShoppingBag size={40} className="mx-auto text-[#e8c97a]/50" />
            <p className="mt-3 font-bold">{t('cart.empty')}</p>
            <p className="mt-1 text-sm text-[#e8c97a]/75">{t('cart.emptyHint')}</p>
            <button
              onClick={onClose}
              className="mt-5 rounded-full bg-[#d4af37] px-5 py-2.5 text-sm font-bold text-[#120c07] hover:bg-[#e8c97a]"
            >
              {t('cart.continue')}
            </button>
          </div>
        ) : (
          <>
            <ul className="mt-5 space-y-3">
              {cart.map((item) => {
                const bean = BEANS.find((b) => b.id === item.id)!
                const info = d.beans.items[item.id as keyof typeof d.beans.items]
                return (
                  <li key={item.id} className="flex items-center gap-3 rounded-2xl border border-[#d4af37]/20 bg-[#120c07] p-3">
                    <span className="grid h-11 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-b from-[#8a5a2b] to-[#5a3a1a]">
                      <CoffeeBean size={18} className="text-[#e8c97a]" weight="fill" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{info.name}</p>
                      <p className="text-xs text-[#e8c97a]/70">{money(bean.price)} · {info.roast}</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <button onClick={() => setQty(item.id, item.qty - 1)} className="grid h-6 w-6 place-items-center rounded-full border border-[#d4af37]/40 text-[#e8c97a]" aria-label={t('cart.remove')}>
                          <Minus size={12} weight="bold" />
                        </button>
                        <span className="text-sm font-bold">{item.qty}</span>
                        <button onClick={() => setQty(item.id, item.qty + 1)} className="grid h-6 w-6 place-items-center rounded-full border border-[#d4af37]/40 text-[#e8c97a]" aria-label={t('cart.qty')}>
                          <Plus size={12} weight="bold" />
                        </button>
                      </div>
                    </div>
                    <div className="text-end">
                      <p className="text-sm font-bold text-[#d4af37]">{money(bean.price * item.qty)}</p>
                      <button onClick={() => setQty(item.id, 0)} className="mt-1 text-[#e8c97a]/60 hover:text-red-300" aria-label={t('cart.remove')}>
                        <Trash size={16} />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>

            <div className="mt-5 space-y-1 border-t border-[#d4af37]/20 pt-4 text-sm">
              <p className="flex justify-between"><span>{t('cart.subtotal')}</span><span className="font-bold">{money(subtotal)}</span></p>
              <p className="flex justify-between text-base"><span className="font-bold">{t('cart.total')}</span><span className="font-display text-lg font-bold text-[#d4af37]">{money(subtotal)}</span></p>
            </div>

            <button onClick={() => setCart([])} className="mt-3 self-start text-xs font-semibold text-[#e8c97a]/70 underline hover:text-[#e8c97a]">
              {t('cart.clear')}
            </button>

            <div className="mt-5 rounded-2xl border border-[#d4af37]/25 bg-[#120c07] p-4">
              <h3 className="font-bold">{t('cart.checkout')}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#e8c97a]/70">{t('cart.demoNote')}</p>
              <label className="mt-4 block text-sm font-semibold">
                {t('cart.name')}
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#d4af37]/40 bg-[#1a130b] px-3 py-2.5 text-sm text-[#f5ead1] outline-none focus:border-[#d4af37]"
                  placeholder="Karim Mohamady"
                />
              </label>
              {nameError && <p className="mt-1 text-xs font-semibold text-red-300">{nameError}</p>}
              <label className="mt-3 block text-sm font-semibold">
                {t('cart.email')}
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  className="mt-1 w-full rounded-xl border border-[#d4af37]/40 bg-[#1a130b] px-3 py-2.5 text-sm text-[#f5ead1] outline-none focus:border-[#d4af37]"
                  placeholder="you@example.com"
                />
              </label>
              {emailError && <p className="mt-1 text-xs font-semibold text-red-300">{emailError}</p>}
              <button
                onClick={placeOrder}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#d4af37] px-5 py-3 text-sm font-extrabold text-[#120c07] hover:bg-[#e8c97a]"
              >
                {t('cart.placeOrder')}
                <ArrowRight size={16} weight="bold" />
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
