# Sun-Fraction — Fractional Solar Investment (Prototype)

Premium single-page web app prototype for **Sun-Fraction**, a fractional solar panel “brick” ownership experience for India.

**Tagline**: _Own the Sun. One Brick at a Time._

> **Disclaimer**: Sun-Fraction is a prototype. **Not a registered investment product.** No real transactions occur. All yields/returns/impact metrics are **indicative/simulated** and **not guaranteed**.

---

## Demo highlights

- **Beautiful India-fintech UI** (Zerodha/Groww-inspired): green + white, premium typography, mobile-first.
- **Mock authentication flow**: Sign up → KYC upload simulation → login → profile → logout (localStorage).
- **Marketplace** with project cards + modal purchase flow + success toasts.
- **Portfolio** table + earnings chart (Recharts) + CO₂ impact.
- **Live IoT dashboard**: daylight-only kWh simulation, weather card, weekly history, panel health + alert banner.
- **Wallet**: withdraw flow (amount → OTP → success) + transactions.
- **Secondary market**: buy/sell tabs + “complete sale” mock settlement.
- **Gamification**: Green Score ring, achievements, leaderboard, referrals.
- **Returns calculator**: sliders + comparison line chart (Sun-Fraction vs FD vs Savings).
- **UX polish**: notifications center, onboarding tour, dark mode, help FAQ modal, smooth transitions.

---

## Screens & navigation

Navigation adapts by device:

- **Mobile**: bottom tab bar (icons + labels)
- **Desktop**: left sidebar (expanded labels)

Key screens:

- Splash / Sign Up / KYC / Login
- Dashboard (Green Score + portfolio summary + ticker)
- Marketplace (projects + modal buy bricks)
- Returns Calculator
- Portfolio
- Live IoT
- Wallet & Transactions
- Secondary Market
- Leaderboard
- Profile (achievements + referrals + dark mode + logout)
- About (mission, how it works, team, legal notice)

---

## Tech stack

- **React** (functional components + hooks)
- **Vite** (dev/build)
- **Tailwind CSS** (styling, mobile-first)
- **Recharts** (line & bar charts)
- **Lucide React** (icons)
- **Local state + mock data** (no backend, no API calls)

---

## Design tokens (used across UI)

- **Primary Green**: `#1a7a4a`
- **Accent Gold**: `#f59e0b`
- **Light Background**: `#f9fafb`
- **Card Background**: `#ffffff`
- **Text Primary**: `#111827`
- **Text Secondary**: `#6b7280`
- **Success**: `#10b981`
- **Dark Mode**:
  - Background: `#0f172a`
  - Cards: `#1e293b`
  - Text: `#f8fafc`

---

## Getting started

### Prerequisites

- Node.js 18+ recommended
- npm (comes with Node)

### Install & run

```bash
npm install
npm run dev
```

Open the app at the URL shown in your terminal (usually `http://localhost:5173`).

### Build for production

```bash
npm run build
npm run preview
```

---

## Project structure

This prototype is intentionally simple and self-contained:

- `src/App.jsx`: **main app** (routing/state/screens)
- `src/index.css`: Tailwind + shared utility styles (cards, shimmer, dark mode helpers)
- `tailwind.config.js`: theme tokens + `darkMode: 'class'`

---

## Important notes

- **UPI / bank flows are mocked UI only**.
- **Charts use mock deterministic data** (seeded by selections where helpful).
- **localStorage keys** (for demo persistence):
  - `sunfraction_user` — mock user profile/session data
  - `sunfraction_theme` — `light` / `dark`
  - `sunfraction_tour_completed` — prevents repeat onboarding tour

---

## Scripts

- `npm run dev` — start dev server
- `npm run build` — production build
- `npm run preview` — preview production build locally
- `npm run lint` — run ESLint

---

## Legal / compliance (prototype)

Sun-Fraction is a **UI prototype** for demonstration and product exploration.

- Not a SEBI-registered investment product
- No solicitation or offer of securities
- All returns/impact data is **simulated**

