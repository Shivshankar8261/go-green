import {
  createElement,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  AreaChart,
  ArrowLeft,
  BadgeIndianRupee,
  BarChart3,
  Bell,
  BatteryCharging,
  Building2,
  Calculator,
  ChevronRight,
  Clock,
  Coins,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  Home,
  IndianRupee,
  Layers,
  Leaf,
  LineChart,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  Moon,
  PackagePlus,
  PanelTop,
  Percent,
  Phone,
  RefreshCw,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Target,
  TrendingUp,
  Upload,
  User,
  Wallet,
  Trophy,
  Lock,
  Copy,
  Sparkles,
  X,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart as ReLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts'

const BRICK_PRICE = 500
const STORAGE_KEY = 'sunfraction_user'
const THEME_STORAGE_KEY = 'sunfraction_theme'
const TOUR_COMPLETED_KEY = 'sunfraction_tour_completed'

const TOUR_STEPS = [
  {
    tabId: 'dashboard',
    title: 'Dashboard',
    body: 'Your home base: portfolio summary, Green Score, and quick actions — all in one place.',
  },
  {
    tabId: 'marketplace',
    title: 'Marketplace',
    body: 'Browse live solar projects across India and buy bricks in rooftops you believe in.',
  },
  {
    tabId: 'calculator',
    title: 'Returns Calculator',
    body: 'Model monthly investments and compare Sun-Fraction to FD and savings rates (indicative).',
  },
  {
    tabId: 'portfolio',
    title: 'Portfolio',
    body: 'Track holdings, earnings history, and estimated CO₂ impact over time.',
  },
  {
    tabId: 'wallet',
    title: 'Wallet',
    body: 'Manage Green Dividends, withdrawals, and your full transaction history.',
  },
]

const INITIAL_NOTIFICATIONS = [
  {
    id: 'n1',
    read: false,
    text: '☀️ Delhi Warehouse generated 142 kWh today — you earned ₹28.40',
  },
  {
    id: 'n2',
    read: false,
    text: '🎉 New project listed: Hyderabad Solar Farm',
  },
  {
    id: 'n3',
    read: false,
    text: '⚡ Your brick sale was completed — ₹1,500 added to wallet',
  },
  { id: 'n4', read: false, text: '📊 Monthly report for March is ready' },
]

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const u = JSON.parse(raw)
    if (u?.name && u?.email && typeof u?.pin === 'string') {
      return {
        ...u,
        bankMasked: u.bankMasked || 'HDFC ****4521',
        kycVerified: Boolean(u.kycVerified),
      }
    }
  } catch {
    /* ignore */
  }
  return null
}

function saveStoredUser(user) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
}

function clearStoredUser() {
  localStorage.removeItem(STORAGE_KEY)
}

function maskPanDisplay(pan) {
  const s = String(pan || '').toUpperCase().replace(/\s/g, '')
  if (s.length < 4) return '••••••••••'
  return `•••••${s.slice(-4)}`
}

function blurLeaderboardName(fullName) {
  const parts = String(fullName || 'Investor')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return '🫵 You'
  return parts.map((p) => (p[0] || '?') + '***').join(' ')
}

function computeGreenScore(lifetimeBricksPurchased, lifetimeEarnedINR) {
  const brickPts = lifetimeBricksPurchased * 10
  const earnPts = Math.floor(lifetimeEarnedINR / 100) * 5
  return Math.min(1000, brickPts + earnPts)
}

/** Future value of monthly SIP at end of `years` years, `annualRate` as decimal (e.g. 0.085). */
function futureValueSIP(monthly, annualRate, years) {
  const n = Math.round(years * 12)
  if (n <= 0) return 0
  const i = annualRate / 12
  if (i <= 0) return monthly * n
  return monthly * ((Math.pow(1 + i, n) - 1) / i)
}

function GreenScoreRing({ score, max = 1000 }) {
  const pct = clamp(score / max, 0, 1)
  const r = 46
  const c = 2 * Math.PI * r
  const offset = c * (1 - pct)
  return (
    <div className="relative inline-flex h-[7.5rem] w-[7.5rem] shrink-0 items-center justify-center">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120" aria-hidden>
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="rgba(17,24,39,0.08)"
          strokeWidth="10"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="#1a7a4a"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <div className="text-[0.65rem] font-semibold uppercase tracking-wide text-ink-500">
          Green Score
        </div>
        <div className="text-2xl font-bold tabular-nums text-ink-950">{Math.round(score)}</div>
        <div className="text-[0.65rem] font-semibold text-ink-500">/ {max}</div>
      </div>
    </div>
  )
}

function formatINR(value, { maximumFractionDigits = 0 } = {}) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits,
  }).format(value)
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

function uid(prefix = 't') {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`
}

function clsx(...parts) {
  return parts.filter(Boolean).join(' ')
}

function riskPill(risk) {
  if (risk === 'Low') return 'bg-emerald-50 text-emerald-700 ring-emerald-200'
  if (risk === 'Medium') return 'bg-amber-50 text-amber-700 ring-amber-200'
  return 'bg-rose-50 text-rose-700 ring-rose-200'
}

function ToastViewport({ toasts, dismiss }) {
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={clsx(
              'pointer-events-auto sf-card flex items-start gap-3 px-4 py-3 transition animate-[sfToastIn_200ms_ease-out] [@keyframes_sfToastIn]{from{opacity:0;transform:translateX(12px)translateY(-6px)}to{opacity:1;transform:translateX(0)translateY(0)}}',
              t.kind === 'success' && 'border-emerald-200',
            )}
          >
            <div className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full bg-success" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-ink-950">{t.title}</div>
              {t.message ? (
                <div className="mt-0.5 text-sm text-ink-500">{t.message}</div>
              ) : null}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="ml-auto inline-flex rounded-lg p-1 text-ink-500 hover:bg-black/5 dark:hover:bg-white/10"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
    </div>
  )
}

function Modal({ open, title, children, onClose }) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-40">
      <button
        type="button"
        className="absolute inset-0 bg-black/35 dark:bg-black/60"
        onClick={onClose}
        aria-label="Close modal"
      />
      <div className="sf-container relative z-10 flex h-full items-end pb-6 sm:items-center sm:pb-0">
        <div className="sf-card w-full overflow-hidden dark:border-white/10">
          <div className="flex items-center justify-between border-b border-black/5 px-5 py-4 dark:border-white/10">
            <div className="text-base font-semibold text-ink-950">{title}</div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex rounded-xl p-2 text-ink-500 hover:bg-black/5 dark:hover:bg-white/10"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="max-h-[80vh] overflow-auto px-5 py-5">{children}</div>
        </div>
      </div>
    </div>
  )
}

function LogoMark({ size = 44 }) {
  return (
    <div className="relative inline-flex items-center justify-center">
      <div
        className="rounded-2xl bg-gradient-to-br from-brand-green/12 to-brand-gold/10 ring-1 ring-black/5"
        style={{ width: size, height: size }}
      />
      <Sun
        className="absolute"
        style={{ width: size * 0.52, height: size * 0.52 }}
        color="#f59e0b"
      />
      <div className="absolute -right-1 -bottom-1 grid grid-cols-3 gap-0.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className={clsx(
              'h-1.5 w-1.5 rounded-[3px] ring-1 ring-black/5',
              i % 3 === 0 ? 'bg-brand-gold/80' : 'bg-brand-green/70',
            )}
          />
        ))}
      </div>
    </div>
  )
}

function Pill({ icon: Icon, children, tone = 'neutral' }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ring-1',
        tone === 'neutral' &&
          'bg-black/[0.03] text-ink-500 ring-black/5 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10',
        tone === 'brand' && 'bg-brand-green/10 text-brand-green ring-brand-green/20',
      )}
    >
      {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
      {children}
    </span>
  )
}

function PrimaryButton({ children, onClick, icon: Icon, className, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        'inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-green px-4 py-3 text-sm font-semibold text-white shadow-soft transition hover:brightness-110 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
    >
      {Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
    </button>
  )
}

function SecondaryButton({ children, onClick, icon: Icon, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        'inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-ink-950 transition hover:bg-black/5 active:scale-[0.97] dark:border-white/15 dark:bg-[#1e293b] dark:hover:bg-white/10',
        className,
      )}
    >
      {Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
    </button>
  )
}

function NavItem({ active, label, icon, onClick, tourId }) {
  return (
    <button
      type="button"
      data-tour={tourId}
      onClick={onClick}
      className={clsx(
        'group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold transition',
        active
          ? 'bg-brand-green text-white'
          : 'text-ink-950 hover:bg-black/5 dark:hover:bg-white/10',
      )}
    >
      <span
        className={clsx(
          'inline-flex h-9 w-9 items-center justify-center rounded-xl',
          active ? 'bg-white/15' : 'bg-black/[0.03] group-hover:bg-black/5 dark:bg-white/10',
        )}
      >
        {createElement(icon, {
          className: clsx('h-5 w-5', active ? 'text-white' : 'text-ink-950'),
        })}
      </span>
      <span className="truncate">{label}</span>
      <ChevronRight
        className={clsx(
          'ml-auto h-4 w-4 opacity-0 transition group-hover:opacity-60',
          active && 'opacity-60',
        )}
      />
    </button>
  )
}

function FooterDisclaimer() {
  return (
    <div className="mt-10 border-t border-black/5 py-6 dark:border-white/10">
      <div className="sf-container flex flex-col gap-2 text-xs text-ink-500 sm:flex-row sm:items-center sm:justify-between">
        <div>
          Sun-Fraction is a prototype. Not a registered investment product.
        </div>
        <div className="flex items-center gap-2">
          <Pill icon={ShieldCheck} tone="neutral">
            Indicative / simulated returns
          </Pill>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, icon: Icon }) {
  return (
    <div className="sf-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-ink-500">{label}</div>
          <div className="mt-1 text-lg font-semibold text-ink-950">{value}</div>
        </div>
        {Icon ? (
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-green/10 text-brand-green ring-1 ring-brand-green/15">
            <Icon className="h-5 w-5" />
          </span>
        ) : null}
      </div>
    </div>
  )
}

function Progress({ value }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-black/5">
      <div
        className="h-full rounded-full bg-brand-green transition-[width]"
        style={{ width: `${clamp(value, 0, 100)}%` }}
      />
    </div>
  )
}

function NotificationCenter({ open, onToggle, notifications, onMarkAllRead }) {
  const panelRef = useRef(null)
  const unread = notifications.filter((n) => !n.read).length

  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) onToggle(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open, onToggle])

  return (
    <div className="relative z-50" ref={panelRef}>
      <button
        type="button"
        onClick={() => onToggle(!open)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-white text-ink-950 transition hover:bg-black/5 dark:border-white/15 dark:bg-[#1e293b] dark:hover:bg-white/10"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 top-full mt-2 max-h-96 w-[min(22rem,calc(100vw-2rem))] overflow-hidden sf-card shadow-2xl">
          <div className="flex items-center justify-between border-b border-black/5 px-4 py-3 dark:border-white/10">
            <span className="text-sm font-semibold text-ink-950">Notifications</span>
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-semibold text-brand-green hover:underline"
            >
              Mark all as read
            </button>
          </div>
          <ul className="max-h-72 divide-y divide-black/5 overflow-y-auto dark:divide-white/10">
            {notifications.map((n) => (
              <li
                key={n.id}
                className={clsx(
                  'px-4 py-3 text-sm',
                  !n.read ? 'bg-brand-green/[0.08] font-medium text-ink-950' : 'text-ink-500',
                )}
              >
                {n.text}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

function OnboardingTour({ open, stepIndex, onStepIndex, onDismiss, setTab }) {
  const step = TOUR_STEPS[stepIndex]
  const [box, setBox] = useState({ top: 120, left: 16, width: 300 })

  useLayoutEffect(() => {
    if (!open) {
      document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'))
      return
    }
    if (!step) return undefined

    setTab(step.tabId)

    const timer = window.setTimeout(() => {
      document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'))
      const els = document.querySelectorAll(`[data-tour="${step.tabId}"]`)
      let target = null
      els.forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.width > 0 && r.height > 0) target = el
      })
      const width = 300
      if (target) {
        target.classList.add('tour-spotlight')
        const r = target.getBoundingClientRect()
        const left = Math.min(Math.max(8, r.left), window.innerWidth - width - 8)
        const top = Math.min(r.bottom + 10, window.innerHeight - 240)
        setBox({ top, left, width })
      } else {
        setBox({
          top: Math.max(80, window.innerHeight / 2 - 120),
          left: Math.max(8, (window.innerWidth - width) / 2),
          width,
        })
      }
    }, 120)

    return () => {
      clearTimeout(timer)
      document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'))
    }
  }, [open, stepIndex, step, setTab])

  if (!open || !step) return null

  const isLast = stepIndex >= TOUR_STEPS.length - 1

  return (
    <div
      className="fixed z-[85] sf-card max-w-[20rem] border border-black/10 p-4 shadow-2xl dark:border-white/10"
      style={{ top: box.top, left: box.left, width: box.width }}
      role="dialog"
      aria-labelledby="tour-title"
    >
        <div id="tour-title" className="text-sm font-semibold text-ink-950">
          {step.title}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-ink-500">{step.body}</p>
        <div className="mt-3 text-xs text-ink-400">
          Step {stepIndex + 1} of {TOUR_STEPS.length}
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <SecondaryButton className="sm:flex-1" onClick={onDismiss}>
            Skip Tour
          </SecondaryButton>
          <PrimaryButton
            className="sm:flex-1"
            onClick={() => {
              if (isLast) onDismiss()
              else onStepIndex(stepIndex + 1)
            }}
          >
            {isLast ? 'Done' : 'Next'}
          </PrimaryButton>
        </div>
      </div>
  )
}

function AuthLayout({ children, footerNote }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-surface-50 to-white dark:from-[#0f172a] dark:to-[#0f172a]">
      <div className="sf-container flex min-h-screen flex-col justify-between py-10">
        <div className="mx-auto w-full max-w-md">{children}</div>
        {footerNote ? (
          <p className="mx-auto mt-5 max-w-md text-center text-xs text-ink-500">{footerNote}</p>
        ) : null}
        <FooterDisclaimer />
      </div>
    </div>
  )
}

function SplashAuth({ onLogin, onSignUp }) {
  return (
    <div className="sf-card px-6 py-8">
      <div className="flex items-center justify-center">
        <LogoMark size={54} />
      </div>
      <div className="mt-5 text-center">
        <div className="text-xl font-semibold tracking-tight text-ink-950">Sun-Fraction</div>
        <div className="mt-2 text-sm text-ink-500">Own the Sun. One Brick at a Time.</div>
      </div>
      <div className="mt-7 grid gap-3">
        <PrimaryButton onClick={onSignUp} icon={PackagePlus}>
          Sign Up
        </PrimaryButton>
        <SecondaryButton onClick={onLogin} icon={LogIn}>
          Log In
        </SecondaryButton>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Pill icon={ShieldCheck} tone="neutral">
          Prototype
        </Pill>
        <Pill icon={Leaf} tone="brand">
          India-first solar investing
        </Pill>
      </div>
    </div>
  )
}

function SignUpAuth({ onBack, onContinue }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [pan, setPan] = useState('')
  const [pin, setPin] = useState('')
  const [showPan, setShowPan] = useState(false)
  const [showPin, setShowPin] = useState(false)

  const normalizedPan = pan.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)
  const pinOk = /^\d{4}$/.test(pin)

  const submit = () => {
    if (!fullName.trim() || !email.trim() || phone.replace(/\D/g, '').length < 10) return
    if (normalizedPan.length !== 10) return
    if (!pinOk) return
    onContinue({
      name: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone,
      pan: normalizedPan,
      pin,
    })
  }

  return (
    <div className="sf-card px-6 py-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-ink-950"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <div className="mt-4 text-lg font-semibold text-ink-950">Create account</div>
      <div className="mt-1 text-sm text-ink-500">All fields are mock — no real KYC or signup.</div>

      <div className="mt-6 grid gap-4">
        <div>
          <label className="text-xs font-semibold text-ink-500">Full Name</label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
            placeholder="Arjun Kumar"
            autoComplete="name"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-ink-500">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
            placeholder="you@example.com"
            autoComplete="email"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-ink-500">Phone</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
            placeholder="+91 98765 43210"
            autoComplete="tel"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-ink-500">PAN Number (masked)</label>
          <div className="relative mt-2">
            <input
              type={showPan ? 'text' : 'password'}
              value={normalizedPan}
              onChange={(e) =>
                setPan(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))
              }
              className="w-full rounded-2xl border border-black/10 bg-white py-3 pl-4 pr-12 font-mono text-sm font-semibold tracking-widest text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
              placeholder="ABCDE1234F"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="button"
              onClick={() => setShowPan((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-500 hover:bg-black/5"
              aria-label={showPan ? 'Hide PAN' : 'Show PAN'}
            >
              {showPan ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-ink-500">Create PIN (4-digit)</label>
          <div className="relative mt-2">
            <input
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full rounded-2xl border border-black/10 bg-white py-3 pl-4 pr-12 font-mono text-sm font-semibold tracking-[0.4em] text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
              placeholder="••••"
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowPin((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-500 hover:bg-black/5"
              aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
            >
              {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <PrimaryButton
          onClick={submit}
          disabled={
            !fullName.trim() ||
            !email.trim() ||
            phone.replace(/\D/g, '').length < 10 ||
            normalizedPan.length !== 10 ||
            !pinOk
          }
          icon={ShieldCheck}
        >
          Continue to KYC
        </PrimaryButton>
      </div>
    </div>
  )
}

function KycAuth({ pendingSignup, onBack, onVerifiedContinue }) {
  const [aadhaarFileName, setAadhaarFileName] = useState('')
  const [panFileName, setPanFileName] = useState('')
  const [progress, setProgress] = useState(0)
  const [verified, setVerified] = useState(false)
  const rafRef = useRef(null)

  const clearAnim = () => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }

  useEffect(() => () => clearAnim(), [])

  const runVerification = (aName, pName) => {
    clearAnim()
    if (!aName || !pName) {
      setProgress(0)
      setVerified(false)
      return
    }
    setProgress(0)
    setVerified(false)
    const start = Date.now()
    const tick = () => {
      const elapsed = Date.now() - start
      const pct = Math.min(100, Math.round((elapsed / 2000) * 100))
      setProgress(pct)
      if (elapsed < 2000) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        setProgress(100)
        setVerified(true)
        rafRef.current = null
      }
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  const onPickAadhaar = (e) => {
    const name = e.target.files?.[0]?.name || ''
    setAadhaarFileName(name)
    runVerification(name, panFileName)
  }

  const onPickPanDoc = (e) => {
    const name = e.target.files?.[0]?.name || ''
    setPanFileName(name)
    runVerification(aadhaarFileName, name)
  }

  const finish = () => {
    if (!pendingSignup || !verified) return
    const user = {
      ...pendingSignup,
      kycVerified: true,
      bankMasked: 'HDFC ****4521',
    }
    saveStoredUser(user)
    onVerifiedContinue(user)
  }

  return (
    <div className="sf-card px-6 py-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-ink-950"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <div className="mt-4 text-lg font-semibold text-ink-950">Verify your identity</div>
      <div className="mt-1 text-sm text-ink-500">
        Upload sample documents (mock). Progress completes in 2 seconds.
      </div>

      <div className="mt-6 grid gap-4">
        <label className="sf-card block cursor-pointer p-4 transition hover:bg-black/[0.02]">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-green/10 text-brand-green">
              <Upload className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-ink-950">Upload Aadhaar</div>
              <div className="mt-0.5 truncate text-xs text-ink-500">
                {aadhaarFileName || 'PDF or image (mock)'}
              </div>
            </div>
            <FileText className="ml-auto h-5 w-5 text-ink-400" />
          </div>
          <input
            type="file"
            accept="image/*,.pdf"
            className="hidden"
            onChange={onPickAadhaar}
          />
        </label>

        <label className="sf-card block cursor-pointer p-4 transition hover:bg-black/[0.02]">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-gold/15 text-amber-700">
              <Upload className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-ink-950">Upload PAN</div>
              <div className="mt-0.5 truncate text-xs text-ink-500">
                {panFileName || 'PDF or image (mock)'}
              </div>
            </div>
            <FileText className="ml-auto h-5 w-5 text-ink-400" />
          </div>
          <input
            type="file"
            accept="image/*,.pdf"
            className="hidden"
            onChange={onPickPanDoc}
          />
        </label>
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between text-xs font-semibold text-ink-500">
          <span>KYC progress</span>
          <span>{progress}%</span>
        </div>
        <div className="mt-2">
          <Progress value={progress} />
        </div>
        {verified ? (
          <div className="mt-3 text-sm font-semibold text-emerald-700">✅ KYC Verified</div>
        ) : aadhaarFileName && panFileName ? (
          <div className="mt-3 text-xs text-ink-500">Verifying documents…</div>
        ) : (
          <div className="mt-3 text-xs text-ink-500">Select both uploads to start verification.</div>
        )}
      </div>

      <div className="mt-6">
        <PrimaryButton onClick={finish} disabled={!verified} icon={ShieldCheck}>
          Go to dashboard
        </PrimaryButton>
      </div>
    </div>
  )
}

function LoginAuth({ onBack, onSuccess, toast }) {
  const [email, setEmail] = useState('')
  const [pin, setPin] = useState('')
  const [showPin, setShowPin] = useState(false)

  const submit = () => {
    const stored = loadStoredUser()
    if (!stored) {
      toast({
        kind: 'success',
        title: 'No account found',
        message: 'Sign up first — this is a mock session.',
      })
      return
    }
    if (stored.email !== email.trim().toLowerCase()) {
      toast({
        kind: 'success',
        title: 'Email mismatch',
        message: 'Use the email you signed up with (mock check).',
      })
      return
    }
    if (stored.pin !== pin) {
      toast({
        kind: 'success',
        title: 'Incorrect PIN',
        message: 'Try again — or use Sign Up to create a new profile.',
      })
      return
    }
    onSuccess(stored)
  }

  return (
    <div className="sf-card px-6 py-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-ink-950"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <div className="mt-4 text-lg font-semibold text-ink-950">Log In</div>
      <div className="mt-1 text-sm text-ink-500">Enter the email and PIN you used at sign up.</div>

      <div className="mt-6 grid gap-4">
        <div>
          <label className="text-xs font-semibold text-ink-500">Email</label>
          <div className="relative mt-2">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border border-black/10 bg-white py-3 pl-11 pr-4 text-sm font-semibold text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-ink-500">PIN</label>
            <button
              type="button"
              onClick={() =>
                toast({
                  kind: 'success',
                  title: 'Forgot PIN? (demo)',
                  message: 'Reminders are disabled in this prototype. Sign up again or use the same browser profile.',
                })
              }
              className="text-xs font-semibold text-brand-green hover:underline mb-1"
            >
              Forgot PIN?
            </button>
          </div>
          <div className="relative mt-2">
            <input
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full rounded-2xl border border-black/10 bg-white py-3 pl-4 pr-12 font-mono text-sm font-semibold tracking-[0.4em] text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
              placeholder="••••"
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPin((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-500 hover:bg-black/5"
              aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
            >
              {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <PrimaryButton
          onClick={submit}
          disabled={!email.trim() || pin.length !== 4}
          icon={LogIn}
        >
          Log In
        </PrimaryButton>
      </div>
    </div>
  )
}

function ProfileScreen({
  user,
  onLogout,
  achievements,
  referralLink,
  onCopyReferral,
  isDark,
  onToggleDark,
  onGoAbout,
}) {
  const badgeItems = [
    {
      id: 'first',
      title: 'First Brick',
      emoji: '🧱',
      desc: 'Bought your first brick',
      unlocked: achievements.firstBrick,
    },
    {
      id: 'starter',
      title: 'Solar Starter',
      emoji: '☀️',
      desc: 'Own 10+ bricks',
      unlocked: achievements.solarStarter,
    },
    {
      id: 'green',
      title: 'Green Investor',
      emoji: '🌿',
      desc: 'Saved 100 kg CO₂',
      unlocked: achievements.greenInvestor,
    },
    {
      id: 'trader',
      title: 'Power Trader',
      emoji: '⚡',
      desc: 'Completed a secondary sale',
      unlocked: achievements.powerTrader,
    },
  ]

  return (
    <div className="grid gap-4">
      <div className="sf-card p-5">
        <div className="flex items-start gap-4">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-green/10 text-brand-green ring-1 ring-brand-green/15">
            <User className="h-7 w-7" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-ink-950">{user.name}</div>
            <div className="mt-1 flex items-center gap-2 text-sm text-ink-500">
              <Mail className="h-4 w-4 shrink-0" />
              <span className="truncate">{user.email}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className={clsx(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1',
                  user.kycVerified
                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                    : 'bg-amber-50 text-amber-800 ring-amber-200',
                )}
              >
                {user.kycVerified ? '✅ KYC Verified' : 'KYC Pending'}
              </span>
              <Pill icon={Phone} tone="neutral">
                {user.phone || '—'}
              </Pill>
            </div>
          </div>
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-brand-gold" />
          <div className="text-sm font-semibold text-ink-950">Achievement shelf</div>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {badgeItems.map((b) => (
            <div
              key={b.id}
              className={clsx(
                'flex items-start gap-3 rounded-2xl border px-4 py-3 transition',
                b.unlocked
                  ? 'border-brand-green/25 bg-brand-green/[0.06]'
                  : 'border-black/5 bg-black/[0.02] grayscale opacity-70',
              )}
            >
              <span className="text-2xl" aria-hidden>
                {b.emoji}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink-950">{b.title}</span>
                  {!b.unlocked ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-ink-400" aria-label="Locked" />
                  ) : null}
                </div>
                <div className="mt-0.5 text-xs text-ink-500">{b.desc} (simulated)</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="text-sm font-semibold text-ink-950">Invite friends</div>
        <div className="mt-1 text-sm text-ink-500">
          Invite a friend, earn <span className="font-semibold text-ink-950">5 free Solar Bricks</span>{' '}
          (mock reward).
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1 truncate rounded-2xl border border-black/10 bg-white px-4 py-3 font-mono text-xs font-semibold text-ink-950 dark:border-white/15 dark:bg-[#0f172a]">
            {referralLink}
          </div>
          <SecondaryButton className="sm:w-44 sm:shrink-0" onClick={onCopyReferral} icon={Copy}>
            Copy Link
          </SecondaryButton>
        </div>
        <div className="mt-4 grid gap-2">
          <div className="text-xs font-semibold text-ink-500">Pending referrals (2)</div>
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 px-3 py-2 text-xs font-medium text-amber-900">
            • Ananya · invited 28 Mar 2026 — <span className="font-semibold">Pending</span>
          </div>
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 px-3 py-2 text-xs font-medium text-amber-900">
            • Rohit · invited 30 Mar 2026 — <span className="font-semibold">Pending</span>
          </div>
          <div className="text-xs font-semibold text-ink-500">Completed (1)</div>
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3 py-2 text-xs font-medium text-emerald-900">
            • Neha · joined 12 Mar 2026 —{' '}
            <span className="font-semibold">5 bricks credited (mock)</span>
          </div>
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5 text-brand-gold" />
          <div className="text-sm font-semibold text-ink-950">About Sun-Fraction</div>
        </div>
        <div className="mt-1 text-sm text-ink-500">
          Mission, how it works, team, and legal notice for the prototype.
        </div>
        <div className="mt-4">
          <SecondaryButton onClick={onGoAbout} icon={ChevronRight}>
            Open About Page
          </SecondaryButton>
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="flex items-center gap-2">
          <Moon className="h-5 w-5 text-brand-gold" />
          <div className="text-sm font-semibold text-ink-950">Appearance</div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-4 rounded-2xl border border-black/5 bg-black/[0.02] px-4 py-3 dark:border-white/10 dark:bg-white/5">
          <div>
            <div className="text-sm font-semibold text-ink-950">Dark mode</div>
            <div className="text-xs text-ink-500">
              #0f172a background · #1e293b cards (prototype)
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            onClick={() => onToggleDark(!isDark)}
            className={clsx(
              'relative h-8 w-14 shrink-0 rounded-full transition-colors focus-visible:outline focus-visible:ring-2 focus-visible:ring-brand-green',
              isDark ? 'bg-brand-green' : 'bg-black/15 dark:bg-white/20',
            )}
          >
            <span
              className={clsx(
                'absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-transform',
                isDark ? 'translate-x-7' : 'translate-x-1',
              )}
            />
          </button>
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="text-sm font-semibold text-ink-950">Linked bank account</div>
        <div className="mt-3 flex items-center justify-between rounded-2xl border border-black/5 bg-black/[0.02] px-4 py-3 dark:border-white/10 dark:bg-white/5">
          <div>
            <div className="text-sm font-semibold text-ink-950">
              {user.bankMasked || 'HDFC ****4521'}
            </div>
            <div className="mt-0.5 text-xs text-ink-500">Mock payout account (prototype)</div>
          </div>
          <ShieldCheck className="h-5 w-5 text-brand-green" />
        </div>
        {user.pan ? (
          <div className="mt-3 text-xs text-ink-500">
            PAN on file:{' '}
            <span className="font-mono font-semibold text-ink-950">{maskPanDisplay(user.pan)}</span>
          </div>
        ) : null}
      </div>

      <PrimaryButton onClick={onLogout} icon={LogOut}>
        Log Out
      </PrimaryButton>
    </div>
  )
}

function CalculatorScreen({ onGoMarketplace }) {
  const [monthly, setMonthly] = useState(2500)
  const [durationYears, setDurationYears] = useState(5)
  const [yieldPct, setYieldPct] = useState(8.5)

  const totalInvested = monthly * 12 * durationYears
  const yieldDec = yieldPct / 100
  const finalValue = futureValueSIP(monthly, yieldDec, durationYears)
  const totalReturns = Math.max(0, finalValue - totalInvested)
  const totalBricks = totalInvested / BRICK_PRICE
  const co2SavedKg = Math.round((totalInvested / BRICK_PRICE) * 5.68 * durationYears)

  const comparisonData = useMemo(() => {
    const rows = []
    for (let y = 0; y <= durationYears; y++) {
      rows.push({
        label: y === 0 ? 'Start' : `Year ${y}`,
        yearIndex: y,
        sunFraction: Math.round(futureValueSIP(monthly, yieldDec, y)),
        fixedDeposit: Math.round(futureValueSIP(monthly, 0.065, y)),
        savingsAccount: Math.round(futureValueSIP(monthly, 0.035, y)),
      })
    }
    return rows
  }, [monthly, durationYears, yieldDec])

  return (
    <div className="grid gap-4">
      <div className="sf-card p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-sm font-semibold text-ink-950">Solar Returns Calculator</div>
            <div className="mt-1 text-sm text-ink-500">
              Model monthly SIP-style contributions (indicative / simulated).
            </div>
          </div>
          <Pill icon={Percent} tone="neutral">
            Compare vs FD & savings
          </Pill>
        </div>

        <div className="mt-6 grid gap-6">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-ink-500">
              <span>Monthly investment</span>
              <span className="text-ink-950">{formatINR(monthly)}</span>
            </div>
            <input
              type="range"
              min={500}
              max={50000}
              step={100}
              value={monthly}
              onChange={(e) => setMonthly(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-black/10 accent-brand-green"
            />
            <div className="mt-1 flex justify-between text-[10px] font-semibold text-ink-400">
              <span>₹500</span>
              <span>₹50,000</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-ink-500">
              <span>Investment duration</span>
              <span className="text-ink-950">{durationYears} years</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={durationYears}
              onChange={(e) => setDurationYears(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-black/10 accent-brand-green"
            />
            <div className="mt-1 flex justify-between text-[10px] font-semibold text-ink-400">
              <span>1 yr</span>
              <span>10 yr</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-ink-500">
              <span>Expected annual yield</span>
              <span className="text-ink-950">{yieldPct.toFixed(1)}%</span>
            </div>
            <input
              type="range"
              min={60}
              max={120}
              step={1}
              value={Math.round(yieldPct * 10)}
              onChange={(e) => setYieldPct(Number(e.target.value) / 10)}
              className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-black/10 accent-brand-green"
            />
            <div className="mt-1 flex justify-between text-[10px] font-semibold text-ink-400">
              <span>6%</span>
              <span>12%</span>
            </div>
          </div>
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="text-sm font-semibold text-ink-950">Results</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Stat
            label="Total Bricks Owned"
            value={new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(totalBricks)}
            icon={Layers}
          />
          <Stat label="Total Invested" value={formatINR(totalInvested)} icon={IndianRupee} />
          <Stat label="Total Returns Earned" value={formatINR(totalReturns)} icon={TrendingUp} />
          <Stat label="Final Portfolio Value" value={formatINR(finalValue)} icon={Coins} />
          <Stat label="CO₂ Saved" value={`${new Intl.NumberFormat('en-IN').format(co2SavedKg)} kg`} icon={Leaf} />
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="text-sm font-semibold text-ink-950">Comparison</div>
        <div className="mt-1 text-xs text-ink-500">
          Sun-Fraction ({yieldPct.toFixed(1)}%) vs Fixed Deposit (6.5%) vs Savings (3.5%) — simulated curves.
        </div>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ReLineChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(17,24,39,0.08)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11 }}
                tickFormatter={(v) => `₹${new Intl.NumberFormat('en-IN', { notation: 'compact' }).format(v)}`}
              />
              <Tooltip
                formatter={(v) => formatINR(v)}
                contentStyle={{
                  borderRadius: 16,
                  border: '1px solid rgba(17,24,39,0.08)',
                }}
              />
              <Legend />
              <Line type="monotone" dataKey="sunFraction" name="Sun-Fraction" stroke="#1a7a4a" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="fixedDeposit" name="Fixed Deposit (6.5%)" stroke="#2563eb" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="savingsAccount" name="Savings (3.5%)" stroke="#d97706" strokeWidth={2} dot={false} />
            </ReLineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="sf-card border-amber-100 bg-amber-50/50 px-4 py-3">
        <p className="text-xs font-medium leading-relaxed text-amber-950">
          Returns are indicative and based on historical solar generation data. Not guaranteed.
        </p>
      </div>

      <PrimaryButton onClick={onGoMarketplace} icon={PackagePlus}>
        Start Investing with ₹500
      </PrimaryButton>
    </div>
  )
}

function BottomNav({ tab, setTab }) {
  const items = [
    { id: 'dashboard', icon: Home, label: 'Home' },
    { id: 'marketplace', icon: Search, label: 'Explore' },
    { id: 'calculator', icon: Calculator, label: 'Returns' },
    { id: 'wallet', icon: Wallet, label: 'Wallet' },
    { id: 'profile', icon: User, label: 'Profile' },
  ]
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-black/10 bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-[#1e293b]/98 md:hidden"
      aria-label="Primary"
    >
      <div
        className="mx-auto flex max-w-lg items-stretch justify-around gap-0.5 px-1 pt-1"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))' }}
      >
        {items.map((item) => {
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              data-tour={item.id}
              onClick={() => setTab(item.id)}
              className={clsx(
                'flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl py-2 text-[10px] font-semibold transition active:scale-[0.97]',
                active ? 'text-brand-green' : 'text-ink-500',
              )}
            >
              <span
                className={clsx(
                  'inline-flex h-9 w-9 items-center justify-center rounded-xl',
                  active ? 'bg-brand-green/15 text-brand-green' : 'bg-black/[0.03] text-ink-950',
                )}
              >
                {createElement(item.icon, { className: 'h-5 w-5' })}
              </span>
              <span className="truncate px-0.5">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

function AboutScreen() {
  const steps = [
    { icon: Search, title: 'Discover', body: 'Pick a partner rooftop project (simulated).' },
    { icon: Layers, title: 'Buy Bricks', body: 'Own fractional “bricks” at ₹500 each (mock).' },
    { icon: PanelTop, title: 'Generate', body: 'Energy generation is tracked via IoT (simulated).' },
    { icon: Wallet, title: 'Earn', body: 'Green Dividends accrue in your wallet (prototype only).' },
  ]
  const team = [
    { name: 'Aarav Mehta', role: 'Co-founder, Product', initials: 'AM' },
    { name: 'Nisha Rao', role: 'Co-founder, Ops', initials: 'NR' },
    { name: 'Kabir Singh', role: 'Co-founder, Engineering', initials: 'KS' },
  ]

  return (
    <div className="grid gap-4">
      <div className="sf-card p-5">
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5 text-brand-gold" />
          <div>
            <div className="text-sm font-semibold text-ink-950">About Sun-Fraction</div>
            <div className="mt-0.5 text-sm text-ink-500">
              Fractional solar investing — prototype experience.
            </div>
          </div>
        </div>
        <div className="mt-4 rounded-2xl bg-gradient-to-br from-brand-green/10 via-white to-brand-gold/10 p-4 ring-1 ring-black/5 dark:via-[#1e293b] dark:ring-white/10">
          <div className="text-sm font-semibold text-ink-950">Mission</div>
          <p className="mt-2 text-sm text-ink-500">
            Make solar participation accessible to people without a rooftop by enabling fractional ownership of large
            rooftop plants — with transparent impact and simulated dividends.
          </p>
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-brand-gold" />
          <div className="text-sm font-semibold text-ink-950">How it works</div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {steps.map((s) => (
            <div
              key={s.title}
              className="rounded-2xl border border-black/5 bg-black/[0.02] p-4 dark:border-white/10 dark:bg-white/5"
            >
              <div className="flex items-start gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-green/10 text-brand-green ring-1 ring-brand-green/15">
                  {createElement(s.icon, { className: 'h-5 w-5' })}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink-950">{s.title}</div>
                  <div className="mt-1 text-sm text-ink-500">{s.body}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-brand-gold" />
          <div className="text-sm font-semibold text-ink-950">Team</div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {team.map((m) => (
            <div
              key={m.name}
              className="rounded-2xl border border-black/5 bg-black/[0.02] p-4 dark:border-white/10 dark:bg-white/5"
            >
              <div className="flex items-center gap-3">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-green/25 to-brand-gold/25 text-sm font-bold text-ink-950 ring-1 ring-black/5 dark:text-slate-50 dark:ring-white/10">
                  {m.initials}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-ink-950">{m.name}</div>
                  <div className="mt-0.5 text-xs font-semibold text-ink-500">{m.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sf-card border-amber-100 bg-amber-50/50 p-5 dark:border-amber-200/20 dark:bg-amber-500/10">
        <div className="text-sm font-semibold text-ink-950">SEBI disclaimer & legal notice</div>
        <p className="mt-2 text-sm text-ink-500">
          Sun-Fraction is a prototype demo only. Not a registered investment product. No real transactions occur.
          Returns and impact metrics are indicative/simulated and not guaranteed.
        </p>
      </div>
    </div>
  )
}

function FaqModalContent() {
  const items = [
    {
      q: 'Is my money safe?',
      a: 'This is a prototype with mocked flows — no real money moves. In a real product, safety would depend on custody, partner contracts, and regulatory compliance.',
    },
    {
      q: 'How are returns calculated?',
      a: 'Returns shown are indicative/simulated and based on generation and yield assumptions. The calculator compares against FD and savings rates for context only.',
    },
    {
      q: 'Can I withdraw anytime?',
      a: 'In this prototype, withdrawals are instant and mocked. A real platform would have settlement windows and partner constraints.',
    },
    {
      q: 'What happens if the factory closes?',
      a: 'In this prototype, projects stay online. In reality, project risk could affect generation and payouts; risk controls may mitigate but not remove risk.',
    },
  ]
  const [openIdx, setOpenIdx] = useState(0)
  return (
    <div className="grid gap-3">
      {items.map((it, idx) => {
        const open = openIdx === idx
        return (
          <div
            key={it.q}
            className="rounded-2xl border border-black/5 bg-black/[0.02] dark:border-white/10 dark:bg-white/5"
          >
            <button
              type="button"
              onClick={() => setOpenIdx(open ? -1 : idx)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <span className="text-sm font-semibold text-ink-950">{it.q}</span>
              <ChevronRight
                className={clsx(
                  'h-4 w-4 text-ink-500 transition-transform',
                  open && 'rotate-90',
                )}
              />
            </button>
            {open ? (
              <div className="px-4 pb-4 text-sm text-ink-500">{it.a}</div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

function LeaderboardScreen({ rows }) {
  return (
    <div className="grid gap-4">
      <div className="sf-card p-5">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-brand-gold" />
          <div>
            <div className="text-sm font-semibold text-ink-950">Leaderboard</div>
            <div className="mt-0.5 text-sm text-ink-500">
              Top 10 investors this month · indicative / simulated
            </div>
          </div>
        </div>
      </div>

      <div className="sf-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-black/[0.02] text-xs font-semibold text-ink-500">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Bricks Owned</th>
                <th className="px-4 py-3">CO₂ Saved</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={`${r.rank}-${r.name}`}
                  className={clsx(
                    'border-t border-black/5',
                    r.isYou && 'bg-emerald-50/80 ring-1 ring-inset ring-brand-green/25',
                  )}
                >
                  <td className="px-4 py-3 font-semibold text-ink-950">{r.rank}</td>
                  <td className="px-4 py-3">
                    <span className={clsx('font-semibold', r.isYou ? 'text-brand-green' : 'text-ink-950')}>
                      {r.name}
                    </span>
                    {r.isYou ? (
                      <span className="ml-2 rounded-full bg-brand-green/15 px-2 py-0.5 text-[10px] font-bold text-brand-green">
                        You
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-ink-950">
                    {new Intl.NumberFormat('en-IN').format(r.bricks)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-ink-950">
                    {new Intl.NumberFormat('en-IN').format(r.co2)} kg
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function App() {
  const [appRoute, setAppRoute] = useState(() => {
    const u = loadStoredUser()
    return u ? 'app' : 'splash'
  })
  const [sessionUser, setSessionUser] = useState(() => loadStoredUser())
  const [tab, setTab] = useState('dashboard')

  const [toasts, setToasts] = useState([])
  const toast = (t) => {
    const id = uid('toast')
    setToasts((prev) => [{ id, ...t }, ...prev].slice(0, 3))
    window.setTimeout(() => setToasts((p) => p.filter((x) => x.id !== id)), 3000)
  }

  const [isDark, setIsDark] = useState(() => localStorage.getItem(THEME_STORAGE_KEY) === 'dark')
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS)
  const [notifOpen, setNotifOpen] = useState(false)
  const [faqOpen, setFaqOpen] = useState(false)
  const [tourDismissed, setTourDismissed] = useState(
    () => localStorage.getItem(TOUR_COMPLETED_KEY) === '1',
  )
  const [tourStep, setTourStep] = useState(0)
  const [dashboardRefreshing, setDashboardRefreshing] = useState(false)

  const showOnboardingTour = appRoute === 'app' && !tourDismissed

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light')
  }, [isDark])

  const [walletBalance, setWalletBalance] = useState(1840)
  const [earningsToday, setEarningsToday] = useState(12.6)

  const marketplaceProjects = useMemo(
    () => [
      {
        id: 'delhi-warehouse',
        name: 'Delhi Warehouse',
        location: 'Delhi',
        panels: 500,
        yieldPct: 8.2,
        fundedPct: 68,
        pricePerBrick: BRICK_PRICE,
        bricksAvailable: 420,
        risk: 'Low',
        partner: 'SunGrid Infra Pvt. Ltd.',
        roofSize: '22,000 sq ft',
        panelSpecs: 'Mono PERC 540W • Tier-1 modules',
        description:
          'A high-utilisation rooftop plant on a logistics warehouse. Returns are indicative and simulated for this prototype.',
      },
      {
        id: 'bengaluru-tech-park',
        name: 'Bengaluru Tech Park',
        location: 'Bengaluru',
        panels: 300,
        yieldPct: 7.8,
        fundedPct: 45,
        pricePerBrick: BRICK_PRICE,
        bricksAvailable: 610,
        risk: 'Medium',
        partner: 'GreenRoof Partners',
        roofSize: '14,500 sq ft',
        panelSpecs: 'Mono 500W • Anti-reflective glass',
        description:
          'A modern tech park installation with stable weekday generation. Returns are indicative and simulated for this prototype.',
      },
      {
        id: 'pune-factory',
        name: 'Pune Factory',
        location: 'Pune',
        panels: 800,
        yieldPct: 9.1,
        fundedPct: 22,
        pricePerBrick: BRICK_PRICE,
        bricksAvailable: 1200,
        risk: 'Medium',
        partner: 'Pragati Manufacturing Co.',
        roofSize: '36,000 sq ft',
        panelSpecs: 'Mono 545W • String inverters',
        description:
          'Large industrial roof with strong midday output. Returns are indicative and simulated for this prototype.',
      },
    ],
    [],
  )

  const [holdings, setHoldings] = useState([
    {
      projectId: 'delhi-warehouse',
      projectName: 'Delhi Warehouse',
      bricksOwned: 15,
      invested: 7500,
      earnedThisMonth: 420,
      totalEarned: 1240,
    },
    {
      projectId: 'bengaluru-mall',
      projectName: 'Bengaluru Mall',
      bricksOwned: 10,
      invested: 5000,
      earnedThisMonth: 310,
      totalEarned: 600,
    },
  ])

  const [co2SavedKg, setCo2SavedKg] = useState(142)
  const [lifetimeBricksPurchased, setLifetimeBricksPurchased] = useState(25)
  const [lifetimeEarnedINR, setLifetimeEarnedINR] = useState(1840)
  const [hasCompletedSecondarySale, setHasCompletedSecondarySale] = useState(false)

  const portfolioSummary = useMemo(() => {
    const totalInvested = holdings.reduce((a, h) => a + h.invested, 0)
    const totalBricks = holdings.reduce((a, h) => a + h.bricksOwned, 0)
    const totalEarned = holdings.reduce((a, h) => a + h.totalEarned, 0)
    return { totalInvested, totalBricks, totalEarned, co2SavedKg }
  }, [holdings, co2SavedKg])

  const greenScore = useMemo(
    () => computeGreenScore(lifetimeBricksPurchased, lifetimeEarnedINR),
    [lifetimeBricksPurchased, lifetimeEarnedINR],
  )

  const leaderboardRows = useMemo(() => {
    const mock = [
      { name: 'P*** S***', bricks: 2180, co2: 5120, isYou: false },
      { name: 'V*** R***', bricks: 1960, co2: 4680, isYou: false },
      { name: 'A*** M***', bricks: 1820, co2: 4310, isYou: false },
      { name: 'K*** D***', bricks: 1640, co2: 3890, isYou: false },
      { name: 'S*** N***', bricks: 1520, co2: 3550, isYou: false },
      { name: 'R*** G***', bricks: 1410, co2: 3260, isYou: false },
      { name: 'T*** K***', bricks: 1280, co2: 2980, isYou: false },
      { name: 'M*** L***', bricks: 1140, co2: 2650, isYou: false },
      { name: 'H*** B***', bricks: 980, co2: 2320, isYou: false },
    ]
    const you = {
      name: blurLeaderboardName(sessionUser?.name || 'Investor'),
      bricks: portfolioSummary.totalBricks,
      co2: portfolioSummary.co2SavedKg,
      isYou: true,
    }
    return [...mock, you]
      .sort((a, b) => b.bricks - a.bricks)
      .slice(0, 10)
      .map((r, i) => ({ ...r, rank: i + 1 }))
  }, [sessionUser, portfolioSummary.totalBricks, portfolioSummary.co2SavedKg])

  const referralLink = useMemo(() => {
    const slug = sessionUser?.email
      ? String(sessionUser.email)
          .split('@')[0]
          .replace(/[^a-zA-Z0-9]/g, '')
          .slice(0, 6)
          .toUpperCase() || 'MOCK'
      : 'MOCK'
    return `https://sunfraction.app/join?ref=SF-${slug}-7K2Q`
  }, [sessionUser])

  const [txns, setTxns] = useState([
    {
      id: uid('txn'),
      date: '31 Mar 2026',
      project: 'Delhi Warehouse',
      amount: 120,
      type: 'Dividend',
    },
    {
      id: uid('txn'),
      date: '28 Mar 2026',
      project: 'Bengaluru Mall',
      amount: 5000,
      type: 'Purchase',
    },
    {
      id: uid('txn'),
      date: '20 Mar 2026',
      project: 'Wallet',
      amount: 500,
      type: 'Withdrawal',
    },
  ])

  const [selectedProjectId, setSelectedProjectId] = useState('delhi-warehouse')

  const [projectModal, setProjectModal] = useState(null)
  const [buyQty, setBuyQty] = useState(10)
  const [kwhToday, setKwhToday] = useState(842.6)

  useEffect(() => {
    if (appRoute !== 'app') return
    const id = setInterval(() => {
      const delta = Math.round((0.1 + Math.random() * 0.4) * 100) / 100
      setEarningsToday((v) => Math.round((v + delta) * 100) / 100)
      setWalletBalance((v) => Math.round((v + delta) * 100) / 100)
      setLifetimeEarnedINR((e) => Math.round((e + delta) * 100) / 100)
    }, 3000)
    return () => clearInterval(id)
  }, [appRoute])

  useEffect(() => {
    if (appRoute !== 'app') return
    const id = setInterval(() => {
      const hr = new Date().getHours()
      const isDaylight = hr >= 6 && hr < 20
      if (!isDaylight) return
      const delta = 0.001 + Math.random() * 0.004
      setKwhToday((v) => Math.round((v + delta) * 1000) / 1000)
    }, 500)
    return () => clearInterval(id)
  }, [appRoute])

  const earningsSeries = useMemo(
    () => [
      { month: 'Oct', value: 260 },
      { month: 'Nov', value: 540 },
      { month: 'Dec', value: 820 },
      { month: 'Jan', value: 1120 },
      { month: 'Feb', value: 1480 },
      { month: 'Mar', value: 1840 },
    ],
    [],
  )

  const hourlyGeneration = useMemo(() => {
    const hashString = (str) => {
      let h = 2166136261
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i)
        h = Math.imul(h, 16777619)
      }
      return h >>> 0
    }

    const mulberry32 = (seed) => {
      return () => {
        let t = (seed += 0x6d2b79f5)
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
      }
    }

    const rnd = mulberry32(hashString(selectedProjectId))
    const data = []
    for (let h = 0; h < 24; h++) {
      const peak = Math.exp(-Math.pow((h - 13) / 4.2, 2))
      const noise = 0.08 + rnd() * 0.06
      const kwh = Math.max(0, Math.round((peak * 42 + noise * 3) * 10) / 10)
      data.push({ hour: `${h}`.padStart(2, '0'), kwh })
    }
    return data
  }, [selectedProjectId])

  const secondaryListings = useMemo(
    () => [
      {
        id: 'l1',
        seller: 'A****',
        project: 'Delhi Warehouse',
        qty: 8,
        price: 495,
      },
      { id: 'l2', seller: 'S****', project: 'Pune Factory', qty: 12, price: 505 },
      {
        id: 'l3',
        seller: 'R****',
        project: 'Bengaluru Tech Park',
        qty: 20,
        price: 490,
      },
      { id: 'l4', seller: 'N****', project: 'Delhi Warehouse', qty: 5, price: 510 },
      {
        id: 'l5',
        seller: 'K****',
        project: 'Pune Factory',
        qty: 15,
        price: 500,
      },
    ],
    [],
  )

  const [secondaryTab, setSecondaryTab] = useState('buy')
  const [sellForm, setSellForm] = useState({
    projectId: 'delhi-warehouse',
    qty: 5,
    price: 505,
  })
  const [sellListed, setSellListed] = useState(false)

  const [walletStep, setWalletStep] = useState('main') // main | withdraw | otp | success
  const [withdrawAmount, setWithdrawAmount] = useState(500)
  const [otp, setOtp] = useState('')

  const greeting = 'Good morning'

  const [pendingSignup, setPendingSignup] = useState(null)

  const completeTour = () => {
    localStorage.setItem(TOUR_COMPLETED_KEY, '1')
    setTourDismissed(true)
    setTourStep(0)
    document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'))
  }

  const markAllNotificationsRead = () =>
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))

  const refreshDashboardEarnings = () => {
    if (dashboardRefreshing) return
    setDashboardRefreshing(true)
    window.setTimeout(() => {
      setEarningsToday(Math.round((6 + Math.random() * 18) * 100) / 100)
      setDashboardRefreshing(false)
    }, 1000)
  }

  const enterApp = (user) => {
    setSessionUser(user)
    setAppRoute('app')
    setTab('dashboard')
    setPendingSignup(null)
  }

  const logout = () => {
    clearStoredUser()
    setSessionUser(null)
    setAppRoute('splash')
    setTab('dashboard')
    setPendingSignup(null)
  }

  const buyBricks = ({ projectId, projectName, qty, pricePerBrick }) => {
    const bricks = clamp(Number(qty || 0), 1, 100)
    const cost = bricks * pricePerBrick

    setHoldings((prev) => {
      const idx = prev.findIndex((h) => h.projectId === projectId)
      if (idx === -1) {
        return [
          ...prev,
          {
            projectId,
            projectName,
            bricksOwned: bricks,
            invested: cost,
            earnedThisMonth: 0,
            totalEarned: 0,
          },
        ]
      }
      const next = [...prev]
      next[idx] = {
        ...next[idx],
        bricksOwned: next[idx].bricksOwned + bricks,
        invested: next[idx].invested + cost,
      }
      return next
    })

    setLifetimeBricksPurchased((n) => n + bricks)
    setCo2SavedKg((c) => Math.round((c + bricks * 0.6) * 10) / 10)

    setTxns((prev) => [
      {
        id: uid('txn'),
        date: '31 Mar 2026',
        project: projectName,
        amount: cost,
        type: 'Purchase',
      },
      ...prev,
    ])

    toast({
      kind: 'success',
      title: '🎉 Purchase Successful!',
      message: `You now own ${bricks} bricks in ${projectName}.`,
    })
  }

  if (appRoute !== 'app') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-surface-50 to-white dark:from-[#0f172a] dark:to-[#0f172a]">
        <ToastViewport
          toasts={toasts}
          dismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
        <AuthLayout
          footerNote="By continuing, you agree this is a simulated demo — no real transactions."
        >
          {appRoute === 'splash' ? (
            <SplashAuth
              onLogin={() => setAppRoute('login')}
              onSignUp={() => setAppRoute('signup')}
            />
          ) : null}
          {appRoute === 'signup' ? (
            <SignUpAuth
              onBack={() => setAppRoute('splash')}
              onContinue={(draft) => {
                setPendingSignup(draft)
                setAppRoute('kyc')
              }}
            />
          ) : null}
          {appRoute === 'kyc' ? (
            <KycAuth
              pendingSignup={pendingSignup}
              onBack={() => setAppRoute('signup')}
              onVerifiedContinue={(user) => enterApp(user)}
            />
          ) : null}
          {appRoute === 'login' ? (
            <LoginAuth
              onBack={() => setAppRoute('splash')}
              toast={toast}
              onSuccess={(user) => enterApp(user)}
            />
          ) : null}
        </AuthLayout>
      </div>
    )
  }

  const userFirstName =
    sessionUser?.name?.trim()?.split(/\s+/)[0] || 'there'

  const nav = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'marketplace', label: 'Marketplace', icon: Search },
    { id: 'calculator', label: 'Returns Calculator', icon: Calculator },
    { id: 'portfolio', label: 'Portfolio', icon: LineChart },
    { id: 'live', label: 'Live IoT', icon: PanelTop },
    { id: 'wallet', label: 'Wallet', icon: Wallet },
    { id: 'secondary', label: 'Secondary Market', icon: ShoppingBag },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    { id: 'about', label: 'About', icon: Target },
    { id: 'profile', label: 'Profile', icon: User },
  ]

  return (
    <div className="min-h-screen bg-surface-50 pb-[4.5rem] transition-colors dark:bg-[#0f172a] md:pb-0">
      <ToastViewport
        toasts={toasts}
        dismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />

      <div className="sf-container py-4 sm:py-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LogoMark size={42} />
            <div>
              <div className="text-sm font-semibold text-ink-950">Sun-Fraction</div>
              <div className="text-xs text-ink-500">
                Fractional solar ownership • India (prototype)
              </div>
            </div>
          </div>
          <div className="flex flex-1 items-center justify-end gap-2 sm:gap-3">
            <NotificationCenter
              open={notifOpen}
              onToggle={setNotifOpen}
              notifications={notifications}
              onMarkAllRead={markAllNotificationsRead}
            />
            <div className="hidden items-center gap-2 sm:flex">
              <Pill icon={Coins} tone="neutral">
                Today: {formatINR(earningsToday, { maximumFractionDigits: 2 })}
              </Pill>
              <Pill icon={Leaf} tone="brand">
                CO₂ saved: {portfolioSummary.co2SavedKg} kg
              </Pill>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:mt-6 md:grid-cols-[280px_1fr]">
          <aside className="sf-card hidden p-3 md:sticky md:top-6 md:block md:h-fit">
            <div className="px-2 pb-2 pt-1">
              <div className="text-xs font-semibold text-ink-500">Navigation</div>
            </div>
            <div className="grid gap-1">
              {nav.map((item) => (
                <NavItem
                  key={item.id}
                  active={tab === item.id}
                  label={item.label}
                  icon={item.icon}
                  tourId={item.id}
                  onClick={() => setTab(item.id)}
                />
              ))}
            </div>

            <div className="mt-3 rounded-2xl bg-gradient-to-br from-brand-green/10 to-brand-gold/10 p-4 ring-1 ring-black/5 dark:from-brand-green/20 dark:to-brand-gold/15 dark:ring-white/10">
              <div className="text-xs font-semibold text-ink-500">Wallet</div>
              <div className="mt-1 text-lg font-semibold text-ink-950">
                {formatINR(walletBalance, { maximumFractionDigits: 2 })}
              </div>
              <div className="mt-1 text-xs text-ink-500">
                Green Dividends (simulated)
              </div>
              <button
                type="button"
                onClick={() => setTab('wallet')}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white/70 px-3 py-2 text-sm font-semibold text-ink-950 ring-1 ring-black/5 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20"
              >
                <IndianRupee className="h-4 w-4" /> Manage
              </button>
            </div>
          </aside>

          <main className="min-w-0">
            <div
              key={tab}
              className="animate-[sfFade_200ms_ease-out] [@keyframes_sfFade]{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}"
            >
              {tab === 'dashboard' ? (
                <DashboardScreen
                  greeting={greeting}
                  userFirstName={userFirstName}
                  portfolioSummary={portfolioSummary}
                  earningsToday={earningsToday}
                  holdings={holdings}
                  greenScore={greenScore}
                  lifetimeBricksPurchased={lifetimeBricksPurchased}
                  lifetimeEarnedINR={lifetimeEarnedINR}
                  isRefreshingToday={dashboardRefreshing}
                  onRefreshToday={refreshDashboardEarnings}
                  onQuickAction={(id) => {
                    if (id === 'buy') setTab('marketplace')
                    if (id === 'withdraw') setTab('wallet')
                    if (id === 'reinvest') setTab('wallet')
                    if (id === 'sell') setTab('secondary')
                  }}
                />
              ) : null}

              {tab === 'marketplace' ? (
                <MarketplaceScreen
                  projects={marketplaceProjects}
                  onOpenProject={(p) => {
                    setProjectModal(p)
                    setBuyQty(10)
                  }}
                />
              ) : null}

              {tab === 'calculator' ? (
                <CalculatorScreen onGoMarketplace={() => setTab('marketplace')} />
              ) : null}

              {tab === 'portfolio' ? (
                <PortfolioScreen
                  holdings={holdings}
                  earningsSeries={earningsSeries}
                  co2SavedKg={portfolioSummary.co2SavedKg}
                />
              ) : null}

              {tab === 'live' ? (
                <LiveIotScreen
                  projects={marketplaceProjects}
                  selectedProjectId={selectedProjectId}
                  onSelectProjectId={setSelectedProjectId}
                  kwhToday={kwhToday}
                  hourlyGeneration={hourlyGeneration}
                  earningsToday={earningsToday}
                />
              ) : null}

              {tab === 'wallet' ? (
                <WalletScreen
                  walletBalance={walletBalance}
                  step={walletStep}
                  setStep={setWalletStep}
                  withdrawAmount={withdrawAmount}
                  setWithdrawAmount={setWithdrawAmount}
                  otp={otp}
                  setOtp={setOtp}
                  onWithdrawSuccess={(amount) => {
                    setWalletBalance((v) => Math.max(0, Math.round((v - amount) * 100) / 100))
                    setTxns((prev) => [
                      {
                        id: uid('txn'),
                        date: '31 Mar 2026',
                        project: 'Wallet',
                        amount,
                        type: 'Withdrawal',
                      },
                      ...prev,
                    ])
                  }}
                  onReinvest={() => setTab('marketplace')}
                  txns={txns}
                />
              ) : null}

              {tab === 'leaderboard' ? <LeaderboardScreen rows={leaderboardRows} /> : null}

              {tab === 'about' ? <AboutScreen /> : null}

              {tab === 'profile' ? (
                <ProfileScreen
                  user={sessionUser}
                  isDark={isDark}
                  onToggleDark={setIsDark}
                  onGoAbout={() => setTab('about')}
                  onLogout={logout}
                  achievements={{
                    firstBrick: lifetimeBricksPurchased >= 1,
                    solarStarter: portfolioSummary.totalBricks >= 10,
                    greenInvestor: co2SavedKg >= 100,
                    powerTrader: hasCompletedSecondarySale,
                  }}
                  referralLink={referralLink}
                  onCopyReferral={() => {
                    void navigator.clipboard
                      ?.writeText(referralLink)
                      .then(() => {
                        toast({
                          kind: 'success',
                          title: 'Link copied',
                          message: 'Share it with a friend — rewards are simulated.',
                        })
                      })
                      .catch(() => {
                        toast({
                          kind: 'success',
                          title: 'Copy not available',
                          message: 'Please copy manually (browser permissions).',
                        })
                      })
                  }}
                />
              ) : null}

              {tab === 'secondary' ? (
                <SecondaryMarketScreen
                  tab={secondaryTab}
                  setTab={setSecondaryTab}
                  listings={secondaryListings}
                  sellForm={sellForm}
                  setSellForm={setSellForm}
                  sellListed={sellListed}
                  setSellListed={setSellListed}
                  hasCompletedSecondarySale={hasCompletedSecondarySale}
                  holdings={holdings}
                  projects={marketplaceProjects}
                  onBuyListing={(l) => {
                    buyBricks({
                      projectId:
                        marketplaceProjects.find((p) => p.name === l.project)?.id ??
                        'delhi-warehouse',
                      projectName: l.project,
                      qty: l.qty,
                      pricePerBrick: l.price,
                    })
                  }}
                  onListForSale={() => {
                    setSellListed(true)
                    toast({
                      kind: 'success',
                      title: 'Listed for sale',
                      message: 'Complete settlement below to unlock Power Trader (mock).',
                    })
                  }}
                  onCompleteSecondarySale={() => {
                    setHasCompletedSecondarySale(true)
                    setSellListed(false)
                    toast({
                      kind: 'success',
                      title: 'Sale completed',
                      message: 'Secondary market trade settled (simulated).',
                    })
                  }}
                />
              ) : null}
            </div>

            <FooterDisclaimer />
          </main>
        </div>
      </div>

      <BottomNav tab={tab} setTab={setTab} />

      <OnboardingTour
        open={showOnboardingTour}
        stepIndex={tourStep}
        onStepIndex={setTourStep}
        onDismiss={completeTour}
        setTab={setTab}
      />

      <button
        type="button"
        onClick={() => setFaqOpen(true)}
        className="fixed bottom-[5.25rem] right-4 z-30 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-green text-white shadow-soft transition hover:brightness-110 active:scale-[0.97] md:bottom-6"
        aria-label="Help"
      >
        <HelpCircle className="h-6 w-6" />
      </button>

      <Modal open={faqOpen} title="Help & FAQ" onClose={() => setFaqOpen(false)}>
        <FaqModalContent />
      </Modal>

      <Modal
        open={!!projectModal}
        title={projectModal ? projectModal.name : ''}
        onClose={() => setProjectModal(null)}
      >
        {projectModal ? (
          <ProjectDetail
            project={projectModal}
            kwhToday={kwhToday}
            buyQty={buyQty}
            setBuyQty={setBuyQty}
            onPay={() => {
              buyBricks({
                projectId: projectModal.id,
                projectName: projectModal.name,
                qty: buyQty,
                pricePerBrick: projectModal.pricePerBrick,
              })
              setProjectModal(null)
            }}
          />
        ) : (
          <div />
        )}
      </Modal>
    </div>
  )
}

function DashboardScreen({
  greeting,
  userFirstName,
  portfolioSummary,
  earningsToday,
  holdings,
  greenScore,
  lifetimeBricksPurchased,
  lifetimeEarnedINR,
  isRefreshingToday,
  onRefreshToday,
  onQuickAction,
}) {
  const brickPts = lifetimeBricksPurchased * 10
  const earnPts = Math.floor(lifetimeEarnedINR / 100) * 5

  return (
    <div className="grid gap-4">
      <div className="sf-card p-5">
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-8">
          <GreenScoreRing score={greenScore} />
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <Sparkles className="h-5 w-5 text-brand-gold" />
              <div className="text-sm font-semibold text-ink-950">Green Score</div>
              <Pill icon={Leaf} tone="brand">
                0–1000 pts (simulated)
              </Pill>
            </div>
            <p className="mt-2 text-sm text-ink-500">
              <span className="font-semibold text-ink-950">+10</span> points per brick purchased ·{' '}
              <span className="font-semibold text-ink-950">+5</span> points per ₹100 earned (lifetime
              dividends tracked in-app)
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              <span className="inline-flex rounded-xl bg-black/[0.03] px-3 py-1.5 text-xs font-semibold text-ink-600 ring-1 ring-black/5">
                Bricks (lifetime): {lifetimeBricksPurchased} → {brickPts} pts
              </span>
              <span className="inline-flex rounded-xl bg-black/[0.03] px-3 py-1.5 text-xs font-semibold text-ink-600 ring-1 ring-black/5">
                Earned (tracked): {formatINR(lifetimeEarnedINR, { maximumFractionDigits: 0 })} →{' '}
                {earnPts} pts
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-semibold text-ink-500">
              {greeting}, {userFirstName} ☀️
            </div>
            <div className="mt-1 text-xl font-semibold tracking-tight text-ink-950">
              Your solar portfolio (simulated)
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Pill icon={Coins} tone="neutral">
              Live earnings ticker
            </Pill>
            <Pill icon={ShieldCheck} tone="neutral">
              Indicative only
            </Pill>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <Stat
            label="Total Invested"
            value={formatINR(portfolioSummary.totalInvested)}
            icon={BadgeIndianRupee}
          />
          <Stat label="Total Bricks Owned" value={`${portfolioSummary.totalBricks}`} icon={Layers} />
          <Stat
            label="Green Dividends Earned (lifetime)"
            value={formatINR(portfolioSummary.totalEarned)}
            icon={Leaf}
          />
          <Stat label="CO₂ Saved" value={`${portfolioSummary.co2SavedKg} kg`} icon={BatteryCharging} />
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div>
              <div className="text-sm font-semibold text-ink-950">Today’s earnings</div>
              <div className="mt-1 text-2xl font-semibold text-ink-950">
                {formatINR(earningsToday, { maximumFractionDigits: 2 })}
              </div>
              <div className="mt-1 text-xs text-ink-500">
                Updates every 3 seconds (simulated)
              </div>
            </div>
            <button
              type="button"
              onClick={onRefreshToday}
              disabled={isRefreshingToday}
              className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-white text-ink-950 transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-[#1e293b] dark:hover:bg-white/10"
              aria-label="Refresh today’s earnings"
            >
              {isRefreshingToday ? (
                <Loader2 className="h-5 w-5 animate-spin text-brand-green" />
              ) : (
                <RefreshCw className="h-5 w-5" />
              )}
            </button>
          </div>
          <div className="hidden sm:flex">
            <div className="rounded-2xl bg-brand-green/10 px-4 py-3 text-brand-green ring-1 ring-brand-green/15">
              <div className="text-xs font-semibold">Live</div>
              <div className="mt-1 text-sm font-semibold">
                +₹0.10–₹0.50 / tick
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <SecondaryButton onClick={() => onQuickAction('buy')} icon={PackagePlus}>
            Buy Bricks
          </SecondaryButton>
          <SecondaryButton onClick={() => onQuickAction('withdraw')} icon={Wallet}>
            Withdraw
          </SecondaryButton>
          <SecondaryButton onClick={() => onQuickAction('reinvest')} icon={Plus}>
            Reinvest
          </SecondaryButton>
          <SecondaryButton onClick={() => onQuickAction('sell')} icon={ShoppingBag}>
            Sell Bricks
          </SecondaryButton>
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold text-ink-950">Your Projects</div>
          <div className="text-xs text-ink-500">{holdings.length} active</div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {holdings.slice(0, 2).map((h) => (
            <div
              key={h.projectId}
              className="rounded-2xl border border-black/5 bg-gradient-to-br from-brand-green/10 to-brand-gold/10 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-ink-950">{h.projectName}</div>
                  <div className="mt-1 text-xs text-ink-500">Active investment • simulated</div>
                </div>
                <Pill icon={Sun} tone="neutral">
                  {h.bricksOwned} bricks
                </Pill>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs font-semibold text-ink-500">Invested</div>
                  <div className="mt-1 text-sm font-semibold text-ink-950">{formatINR(h.invested)}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-ink-500">Total Earned</div>
                  <div className="mt-1 text-sm font-semibold text-ink-950">
                    {formatINR(h.totalEarned)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function MarketplaceScreen({ projects, onOpenProject }) {
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 1500)
    return () => window.clearTimeout(t)
  }, [])

  return (
    <div className="grid gap-4">
      <div className="sf-card p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-sm font-semibold text-ink-950">Discover Projects</div>
            <div className="mt-1 text-sm text-ink-500">
              Browse partner rooftops across India. Yields are indicative / simulated.
            </div>
          </div>
          <Pill icon={Percent} tone="neutral">
            Projected annual yields (indicative)
          </Pill>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="sf-card overflow-hidden text-left">
                <div className="sf-shimmer h-28" />
                <div className="p-4">
                  <div className="sf-shimmer h-4 w-2/3 rounded-lg" />
                  <div className="mt-3 sf-shimmer h-3 w-1/2 rounded-lg" />
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="sf-shimmer h-10 rounded-2xl" />
                    <div className="sf-shimmer h-10 rounded-2xl" />
                  </div>
                  <div className="mt-4">
                    <div className="sf-shimmer h-3 w-full rounded-lg" />
                    <div className="mt-3 sf-shimmer h-2 w-full rounded-full" />
                  </div>
                </div>
              </div>
            ))
          : projects.map((p) => (
              <button
                key={p.id}
                onClick={() => onOpenProject(p)}
                className="sf-card overflow-hidden text-left transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(17,24,39,0.10)]"
              >
                <div className="h-28 bg-gradient-to-br from-brand-green/25 via-white to-brand-gold/25" />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-ink-950">{p.name}</div>
                      <div className="mt-1 text-xs text-ink-500">
                        {p.location} • {p.panels} panels
                      </div>
                    </div>
                    <span
                      className={clsx(
                        'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1',
                        riskPill(p.risk),
                      )}
                    >
                      {p.risk} risk
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-xs font-semibold text-ink-500">Yield</div>
                      <div className="mt-1 text-sm font-semibold text-ink-950">{p.yieldPct}%</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-ink-500">Price / brick</div>
                      <div className="mt-1 text-sm font-semibold text-ink-950">
                        {formatINR(p.pricePerBrick)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-ink-500">
                      <span>Funding</span>
                      <span>{p.fundedPct}%</span>
                    </div>
                    <div className="mt-2">
                      <Progress value={p.fundedPct} />
                    </div>
                    <div className="mt-2 text-xs text-ink-500">
                      Bricks available:{' '}
                      <span className="font-semibold text-ink-950">{p.bricksAvailable}</span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
      </div>
    </div>
  )
}

function ProjectDetail({ project, kwhToday, buyQty, setBuyQty, onPay }) {
  const qty = clamp(Number(buyQty || 1), 1, 100)
  const total = qty * project.pricePerBrick
  return (
    <div className="grid gap-5">
      <div className="rounded-2xl border border-black/5 bg-gradient-to-br from-brand-green/10 via-white to-brand-gold/10 p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="text-sm font-semibold text-ink-950">
              {project.name} • {project.location}
            </div>
            <div className="mt-1 text-sm text-ink-500">{project.description}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Pill icon={Percent} tone="neutral">
              {project.yieldPct}% projected
            </Pill>
            <Pill icon={ShieldCheck} tone="neutral">
              {project.risk} risk
            </Pill>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="sf-card p-4">
            <div className="text-xs font-semibold text-ink-500">Partner</div>
            <div className="mt-1 text-sm font-semibold text-ink-950">{project.partner}</div>
          </div>
          <div className="sf-card p-4">
            <div className="text-xs font-semibold text-ink-500">Roof size</div>
            <div className="mt-1 text-sm font-semibold text-ink-950">{project.roofSize}</div>
          </div>
          <div className="sf-card p-4">
            <div className="text-xs font-semibold text-ink-500">Panel specs</div>
            <div className="mt-1 text-sm font-semibold text-ink-950">{project.panelSpecs}</div>
          </div>
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-ink-950">kWh generated today</div>
            <div className="mt-1 text-2xl font-semibold text-ink-950">{kwhToday.toFixed(1)} kWh</div>
            <div className="mt-1 text-xs text-ink-500">Live mock number (animated)</div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-2xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200">
            🟢 Online
            <span className="text-xs font-semibold text-emerald-700/80">Last synced 2 mins ago</span>
          </span>
        </div>
      </div>

      <div className="sf-card p-5">
        <div className="text-sm font-semibold text-ink-950">Buy Bricks</div>
        <div className="mt-1 text-sm text-ink-500">
          Price is fixed at {formatINR(project.pricePerBrick)} per brick (prototype).
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr]">
          <div>
            <label className="text-xs font-semibold text-ink-500">Bricks (1–100)</label>
            <input
              type="number"
              min={1}
              max={100}
              value={qty}
              onChange={(e) => setBuyQty(clamp(Number(e.target.value || 1), 1, 100))}
              className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
            />
          </div>
          <div>
            <div className="text-xs font-semibold text-ink-500">Total cost</div>
            <div className="mt-2 rounded-2xl border border-black/10 bg-white px-4 py-3">
              <div className="text-sm font-semibold text-ink-950">
                {qty} × {formatINR(project.pricePerBrick)} ={' '}
                <span className="text-brand-green">{formatINR(total)}</span>
              </div>
              <div className="mt-1 text-xs text-ink-500">UPI payment is fully mocked.</div>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <PrimaryButton onClick={onPay} icon={IndianRupee}>
            Pay {formatINR(total)} via UPI
          </PrimaryButton>
        </div>
      </div>
    </div>
  )
}

function PortfolioScreen({ holdings, earningsSeries, co2SavedKg }) {
  return (
    <div className="grid gap-4">
      <div className="sf-card p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-sm font-semibold text-ink-950">Portfolio</div>
            <div className="mt-1 text-sm text-ink-500">
              Holdings and earnings are simulated for this prototype.
            </div>
          </div>
          <Pill icon={Leaf} tone="brand">
            CO₂ impact
          </Pill>
        </div>
      </div>

      <div className="sf-card overflow-hidden">
        <div className="border-b border-black/5 px-5 py-4">
          <div className="text-sm font-semibold text-ink-950">Holdings</div>
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-black/[0.02] text-xs font-semibold text-ink-500">
              <tr>
                <th className="px-5 py-3">Project</th>
                <th className="px-5 py-3">Bricks Owned</th>
                <th className="px-5 py-3">Invested</th>
                <th className="px-5 py-3">Earned This Month</th>
                <th className="px-5 py-3">Total Earned</th>
              </tr>
            </thead>
            <tbody>
              {holdings.map((h) => (
                <tr key={h.projectId} className="border-t border-black/5">
                  <td className="px-5 py-3 font-semibold text-ink-950">{h.projectName}</td>
                  <td className="px-5 py-3 text-ink-950">{h.bricksOwned}</td>
                  <td className="px-5 py-3 text-ink-950">{formatINR(h.invested)}</td>
                  <td className="px-5 py-3 text-ink-950">{formatINR(h.earnedThisMonth)}</td>
                  <td className="px-5 py-3 text-ink-950">{formatINR(h.totalEarned)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sf-card p-5 sm:col-span-2">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-ink-950">Cumulative earnings</div>
            <Pill icon={AreaChart} tone="neutral">
              Last 6 months (mock)
            </Pill>
          </div>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <ReLineChart data={earningsSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(17,24,39,0.08)" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${new Intl.NumberFormat('en-IN').format(v)}`}
                />
                <Tooltip
                  formatter={(v) => formatINR(v)}
                  contentStyle={{
                    borderRadius: 16,
                    border: '1px solid rgba(17,24,39,0.08)',
                  }}
                />
                <Line type="monotone" dataKey="value" stroke="#1a7a4a" strokeWidth={3} dot={false} />
              </ReLineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 text-xs text-ink-500">Indicative only.</div>
        </div>

        <div className="sf-card p-5">
          <div className="text-sm font-semibold text-ink-950">CO₂ Impact</div>
          <div className="mt-2 text-sm text-ink-500">
            You’ve saved <span className="font-semibold text-ink-950">{co2SavedKg} kg</span> of CO₂ —
            equivalent to planting <span className="font-semibold text-ink-950">7 trees</span> 🌳
          </div>
          <div className="mt-4 rounded-2xl bg-brand-green/10 p-4 ring-1 ring-brand-green/15">
            <div className="flex items-center gap-2 text-sm font-semibold text-brand-green">
              <Leaf className="h-4 w-4" /> Climate-positive investing
            </div>
            <div className="mt-2 text-xs text-ink-500">
              Impact numbers are simulated for demonstration.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function LiveIotScreen({
  projects,
  selectedProjectId,
  onSelectProjectId,
  kwhToday,
  hourlyGeneration,
  earningsToday,
}) {
  const [weather] = useState(() =>
    Math.random() < 0.55
      ? { title: '☀️ Clear Sky — Optimal Generation', sub: 'Efficiency: 100% (simulated)' }
      : { title: '⛅ Partly Cloudy — 78% efficiency', sub: 'Efficiency: 78% (simulated)' },
  )

  const sunPosition = useMemo(() => {
    const hr = new Date().getHours()
    if (hr < 6 || hr >= 20) return { label: '🌙 Night', sub: 'No generation' }
    if (hr < 11) return { label: '🌅 Morning', sub: 'Ramping up' }
    if (hr < 16) return { label: '☀️ Peak Generation', sub: 'Midday peak' }
    return { label: '🌇 Evening', sub: 'Tapering down' }
  }, [])

  const weeklyHistory = useMemo(() => {
    const hashString = (str) => {
      let h = 2166136261
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i)
        h = Math.imul(h, 16777619)
      }
      return h >>> 0
    }
    const mulberry32 = (seed) => {
      return () => {
        let t = (seed += 0x6d2b79f5)
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
      }
    }
    const rnd = mulberry32(hashString(`${selectedProjectId}_week`))
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const todayIdx = (new Date().getDay() + 6) % 7 // convert Sun(0) -> 6
    const out = []
    for (let i = 6; i >= 0; i--) {
      const idx = (todayIdx - i + 7) % 7
      const base = 680 + rnd() * 240
      const variance = (rnd() - 0.5) * 90
      const kwh = Math.max(0, Math.round((base + variance) * 10) / 10)
      out.push({ day: days[idx], kwh })
    }
    return out
  }, [selectedProjectId])

  const panelHealth = useMemo(() => {
    const hashString = (str) => {
      let h = 2166136261
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i)
        h = Math.imul(h, 16777619)
      }
      return h >>> 0
    }
    const mulberry32 = (seed) => {
      return () => {
        let t = (seed += 0x6d2b79f5)
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
      }
    }
    const rnd = mulberry32(hashString(`${selectedProjectId}_panels`))
    const mk = (id, bias = 0) => {
      const tempC = Math.round(42 + rnd() * 16) // 42–58
      const efficiency = Math.round((78 + rnd() * 20 + bias) * 10) / 10 // ~78–98
      const status =
        efficiency >= 90 ? 'green' : efficiency >= 80 ? 'yellow' : 'red'
      return { id, tempC, efficiency, status }
    }
    return [mk('A-01', 2), mk('B-12', -4), mk('C-07', 1)]
  }, [selectedProjectId])

  const underperforming = panelHealth.find((p) => p.id === 'B-12' && p.efficiency < 80)

  return (
    <div className="grid gap-4">
      <div className="sf-card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-semibold text-ink-950">Live Dashboard / IoT Panel</div>
            <div className="mt-1 text-sm text-ink-500">
              Smart meter data is simulated (prototype).
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-2xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200">
              🟢 Online
              <span className="text-xs font-semibold text-emerald-700/80">
                Last synced 2 mins ago
              </span>
            </span>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_1fr]">
          <div className="sm:col-span-1">
            <label className="text-xs font-semibold text-ink-500">Select project</label>
            <select
              value={selectedProjectId}
              onChange={(e) => onSelectProjectId(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sf-card p-4">
            <div className="text-xs font-semibold text-ink-500">Live kWh generated today</div>
            <div className="mt-1 text-2xl font-semibold text-ink-950">{kwhToday.toFixed(3)} kWh</div>
            <div className="mt-1 text-xs text-ink-500">
              +0.001–0.005 every 500ms during daylight (6am–8pm)
            </div>
          </div>
          <div className="sf-card p-4">
            <div className="text-xs font-semibold text-ink-500">Your earnings today</div>
            <div className="mt-1 text-2xl font-semibold text-ink-950">
              {formatINR(earningsToday, { maximumFractionDigits: 2 })}
            </div>
            <div className="mt-1 text-xs text-ink-500">Updates with ticker</div>
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="sf-card p-4">
            <div className="text-xs font-semibold text-ink-500">Sun position</div>
            <div className="mt-1 text-sm font-semibold text-ink-950">{sunPosition.label}</div>
            <div className="mt-1 text-xs text-ink-500">{sunPosition.sub} (simulated)</div>
          </div>
          <div className="sf-card p-4">
            <div className="text-xs font-semibold text-ink-500">Weather simulation</div>
            <div className="mt-1 text-sm font-semibold text-ink-950">{weather.title}</div>
            <div className="mt-1 text-xs text-ink-500">{weather.sub}</div>
          </div>
        </div>
      </div>

      {underperforming ? (
        <div className="sf-card border-amber-200 bg-amber-50 p-4">
          <div className="text-sm font-semibold text-amber-900">
            ⚠️ Panel B-12 underperforming. Maintenance scheduled.
          </div>
          <div className="mt-1 text-xs text-amber-800/80">
            Efficiency: {underperforming.efficiency}% • Temp: {underperforming.tempC}°C (simulated)
          </div>
        </div>
      ) : null}

      <div className="sf-card p-5">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold text-ink-950">Hourly generation (today)</div>
          <Pill icon={BarChart3} tone="neutral">
            24 hours (mock)
          </Pill>
        </div>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={hourlyGeneration}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(17,24,39,0.08)" />
              <XAxis dataKey="hour" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} />
              <Tooltip
                formatter={(v) => [`${v} kWh`, 'Generated']}
                contentStyle={{
                  borderRadius: 16,
                  border: '1px solid rgba(17,24,39,0.08)',
                }}
              />
              <Bar dataKey="kwh" fill="#1a7a4a" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sf-card p-5">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-ink-950">7-day generation history</div>
            <Pill icon={BarChart3} tone="neutral">
              Past week (mock)
            </Pill>
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(17,24,39,0.08)" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(v) => [`${v} kWh`, 'Generated']}
                  contentStyle={{
                    borderRadius: 16,
                    border: '1px solid rgba(17,24,39,0.08)',
                  }}
                />
                <Bar dataKey="kwh" fill="#1a7a4a" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 text-xs text-ink-500">Indicative only.</div>
        </div>

        <div className="sf-card p-5">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-ink-950">Panel Health</div>
            <Pill icon={ShieldCheck} tone="neutral">
              3 panels (mock)
            </Pill>
          </div>
          <div className="mt-4 grid gap-3">
            {panelHealth.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-4 rounded-2xl border border-black/5 bg-black/[0.02] px-4 py-3"
              >
                <span
                  className={clsx(
                    'h-2.5 w-2.5 rounded-full',
                    p.status === 'green' && 'bg-emerald-500',
                    p.status === 'yellow' && 'bg-amber-500',
                    p.status === 'red' && 'bg-rose-500',
                  )}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink-950">Panel {p.id}</div>
                  <div className="mt-0.5 text-xs text-ink-500">
                    Temp: {p.tempC}°C • Efficiency: {p.efficiency}%
                  </div>
                </div>
                <div className="ml-auto text-xs font-semibold text-ink-500">
                  {p.status === 'green'
                    ? 'Healthy'
                    : p.status === 'yellow'
                      ? 'Watch'
                      : 'Critical'}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 text-xs text-ink-500">
            Alert triggers if efficiency drops below 80% (simulated).
          </div>
        </div>
      </div>
    </div>
  )
}

function WalletScreen({
  walletBalance,
  step,
  setStep,
  withdrawAmount,
  setWithdrawAmount,
  otp,
  setOtp,
  onWithdrawSuccess,
  onReinvest,
  txns,
}) {
  const amount = clamp(Number(withdrawAmount || 0), 1, Math.floor(walletBalance))

  return (
    <div className="grid gap-4">
      <div className="sf-card p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-sm font-semibold text-ink-950">Wallet & Transactions</div>
            <div className="mt-1 text-sm text-ink-500">
              Balance reflects Green Dividends (simulated).
            </div>
          </div>
          <Pill icon={Clock} tone="neutral">
            Mock flows only
          </Pill>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="sf-card p-4 sm:col-span-1">
            <div className="text-xs font-semibold text-ink-500">Wallet balance</div>
            <div className="mt-1 text-2xl font-semibold text-ink-950">
              {formatINR(walletBalance, { maximumFractionDigits: 2 })}
            </div>
            <div className="mt-1 text-xs text-ink-500">Green Dividends</div>
          </div>
          <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
            <PrimaryButton onClick={() => setStep('withdraw')} icon={Wallet}>
              Withdraw to Bank
            </PrimaryButton>
            <SecondaryButton onClick={onReinvest} icon={PackagePlus}>
              Reinvest in New Bricks
            </SecondaryButton>
          </div>
        </div>
      </div>

      {step === 'withdraw' ? (
        <div className="sf-card p-5">
          <div className="text-sm font-semibold text-ink-950">Withdraw</div>
          <div className="mt-1 text-sm text-ink-500">
            Enter an amount to withdraw to your linked bank account (mock).
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <label className="text-xs font-semibold text-ink-500">Amount</label>
              <input
                type="number"
                min={1}
                max={Math.floor(walletBalance)}
                value={amount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
              />
              <div className="mt-1 text-xs text-ink-500">
                Available: {formatINR(walletBalance, { maximumFractionDigits: 2 })}
              </div>
            </div>
            <PrimaryButton
              className="sm:w-auto"
              onClick={() => setStep('otp')}
              icon={IndianRupee}
            >
              Continue
            </PrimaryButton>
          </div>
        </div>
      ) : null}

      {step === 'otp' ? (
        <div className="sf-card p-5">
          <div className="text-sm font-semibold text-ink-950">OTP Verification</div>
          <div className="mt-1 text-sm text-ink-500">
            Enter the 6-digit OTP sent to your phone (mock).
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <label className="text-xs font-semibold text-ink-500">OTP</label>
              <input
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
              />
              <div className="mt-1 text-xs text-ink-500">Hint: any 6 digits work.</div>
            </div>
            <PrimaryButton
              className="sm:w-auto"
              onClick={() => {
                onWithdrawSuccess(amount)
                setStep('success')
              }}
              icon={ShieldCheck}
              disabled={(otp || '').length < 6}
            >
              Verify & Send
            </PrimaryButton>
          </div>
        </div>
      ) : null}

      {step === 'success' ? (
        <div className="sf-card p-5">
          <div className="text-sm font-semibold text-ink-950">✅ Withdrawal sent</div>
          <div className="mt-2 rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200">
            ✅ {formatINR(amount)} sent to HDFC ****4521
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <PrimaryButton onClick={() => setStep('main')} icon={Home}>
              Back to Wallet
            </PrimaryButton>
            <SecondaryButton onClick={onReinvest} icon={PackagePlus}>
              Reinvest
            </SecondaryButton>
          </div>
        </div>
      ) : null}

      <div className="sf-card overflow-hidden">
        <div className="border-b border-black/5 px-5 py-4">
          <div className="text-sm font-semibold text-ink-950">Transaction history</div>
        </div>
        <div className="divide-y divide-black/5">
          {txns.map((t) => (
            <div key={t.id} className="flex items-center gap-4 px-5 py-4">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-ink-950">{t.type}</div>
                <div className="mt-0.5 text-xs text-ink-500">
                  {t.date} • {t.project}
                </div>
              </div>
              <div className="ml-auto text-sm font-semibold text-ink-950">
                {t.type === 'Dividend' ? '+' : ''}
                {formatINR(t.amount)}
              </div>
              <span className="hidden text-xs font-semibold text-ink-500 sm:inline">
                {t.type === 'Dividend' ? 'Green Dividend' : t.type}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function SecondaryMarketScreen({
  tab,
  setTab,
  listings,
  sellForm,
  setSellForm,
  sellListed,
  setSellListed,
  hasCompletedSecondarySale,
  holdings,
  projects,
  onBuyListing,
  onListForSale,
  onCompleteSecondarySale,
}) {
  const ownedProjects = holdings.map((h) => ({
    id: h.projectId,
    name: h.projectName,
    bricksOwned: h.bricksOwned,
  }))

  const projectOptions = ownedProjects.length
    ? ownedProjects
    : projects.map((p) => ({ id: p.id, name: p.name, bricksOwned: 0 }))

  return (
    <div className="grid gap-4">
      <div className="sf-card p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-sm font-semibold text-ink-950">Secondary Market</div>
            <div className="mt-1 text-sm text-ink-500">
              Buy or sell bricks from other users (fully mocked).
            </div>
          </div>
          <div className="flex rounded-2xl bg-black/[0.03] p-1 ring-1 ring-black/5">
            <button
              onClick={() => setTab('buy')}
              className={clsx(
                'rounded-xl px-4 py-2 text-sm font-semibold transition',
                tab === 'buy' ? 'bg-white text-ink-950 shadow-soft' : 'text-ink-500',
              )}
            >
              Buy Bricks
            </button>
            <button
              onClick={() => setTab('sell')}
              className={clsx(
                'rounded-xl px-4 py-2 text-sm font-semibold transition',
                tab === 'sell' ? 'bg-white text-ink-950 shadow-soft' : 'text-ink-500',
              )}
            >
              Sell Your Bricks
            </button>
          </div>
        </div>
      </div>

      {tab === 'buy' ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <div key={l.id} className="sf-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-ink-950">{l.project}</div>
                  <div className="mt-1 text-xs text-ink-500">Seller: {l.seller}</div>
                </div>
                <Pill icon={Coins} tone="neutral">
                  {l.qty} bricks
                </Pill>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs font-semibold text-ink-500">Price / brick</div>
                  <div className="mt-1 text-sm font-semibold text-ink-950">{formatINR(l.price)}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-ink-500">Total</div>
                  <div className="mt-1 text-sm font-semibold text-ink-950">{formatINR(l.qty * l.price)}</div>
                </div>
              </div>
              <div className="mt-4">
                <PrimaryButton onClick={() => onBuyListing(l)} icon={ShoppingBag}>
                  Buy Now
                </PrimaryButton>
              </div>
              <div className="mt-2 text-xs text-ink-500">
                Secondary prices vary slightly (mock).
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {tab === 'sell' ? (
        <div className="sf-card p-5">
          <div className="text-sm font-semibold text-ink-950">List your bricks</div>
          <div className="mt-1 text-sm text-ink-500">
            Create a listing (mock). No real transfer occurs.
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-ink-500">Project</label>
              <select
                value={sellForm.projectId}
                onChange={(e) => setSellForm((s) => ({ ...s, projectId: e.target.value }))}
                className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
              >
                {projectOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <div className="mt-1 text-xs text-ink-500">
                Owned:{' '}
                {ownedProjects.find((p) => p.id === sellForm.projectId)?.bricksOwned ?? 0}{' '}
                bricks
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-ink-500">Quantity</label>
              <input
                type="number"
                min={1}
                max={100}
                value={sellForm.qty}
                onChange={(e) =>
                  setSellForm((s) => ({ ...s, qty: clamp(Number(e.target.value || 1), 1, 100) }))
                }
                className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-ink-500">Price per brick</label>
              <input
                type="number"
                min={450}
                max={650}
                value={sellForm.price}
                onChange={(e) =>
                  setSellForm((s) => ({ ...s, price: clamp(Number(e.target.value || 500), 450, 650) }))
                }
                className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-ink-950 outline-none ring-brand-green/30 focus:ring-4"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="rounded-2xl bg-black/[0.03] px-4 py-3 text-sm font-semibold text-ink-950 ring-1 ring-black/5">
              Listing total: {formatINR(Number(sellForm.qty) * Number(sellForm.price))}
              <div className="mt-1 text-xs text-ink-500">Indicative mock listing.</div>
            </div>
            <PrimaryButton
              className="sm:w-auto"
              onClick={onListForSale}
              icon={PackagePlus}
              disabled={sellListed}
            >
              {sellListed ? 'Listed — settle below' : 'List for Sale'}
            </PrimaryButton>
          </div>

          {sellListed ? (
            <div className="mt-4 rounded-2xl border border-brand-green/25 bg-brand-green/[0.06] p-4">
              <div className="text-sm font-semibold text-ink-950">Buyer matched (simulated)</div>
              <div className="mt-1 text-xs text-ink-500">
                Complete settlement to finish your secondary market sale
                {hasCompletedSecondarySale ? ' — you already have Power Trader unlocked.' : ''}
              </div>
              <div className="mt-3">
                <PrimaryButton onClick={onCompleteSecondarySale} icon={ShoppingBag}>
                  Complete sale (mock)
                </PrimaryButton>
              </div>
              <button
                type="button"
                onClick={() => setSellListed(false)}
                className="mt-2 text-xs font-semibold text-ink-500 hover:text-ink-950"
              >
                Cancel listing
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export default App
