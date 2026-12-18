# Project

## Security

Please report security vulnerabilities responsibly — see [SECURITY.md](./SECURITY.md) for the supported scope, disclosure process, response SLA, and how to report privately via GitHub Security Advisories.

## Package Manager

This repository uses **pnpm** exclusively. Do not use npm or yarn.

```bash
pnpm install
pnpm dev
pnpm build
pnpm test
```

`package-lock.json` is intentionally ignored via `.gitignore`; only `pnpm-lock.yaml` should be committed.

Local development may omit it and uses `http://localhost:3000/api/v1`.

For state-changing API calls, the frontend reads the API-provided `csrf_token` cookie and sends its value in `X-CSRF-Token`. The API must validate that this header matches the cookie on every non-GET request. Use `SameSite=Strict; Secure` for the cookie and allow the header through CORS when the app and API use different origins.

## Local mock API development

Frontend developers can run the UI without the full backend stack using the built-in [MSW](https://mswjs.io/) mock server.

```sh
npm run dev:mock
```

This starts Next.js with `NEXT_PUBLIC_API_MOCKING=enabled`, which registers a browser service worker and serves realistic mock responses for API endpoints (auth, payments, settlements, merchant, webhooks, admin, and waitlist).

If you prefer to set the flag manually:

```sh
NEXT_PUBLIC_API_MOCKING=enabled npm run dev
```

## Why Stellar

The customer-facing payment flow here is built around Stellar, not a generic multi-chain wallet connector:

- **One asset, one chain to reason about** — the payment page only needs to handle Stellar/USDC, so there's no chain-switching UX, no gas-token juggling, and no per-network RPC config on the client.
- **Sub-second-feeling confirmations** — Stellar's ~5s ledger close means the "waiting for payment" state on `/pay/[paymentId]` resolves fast enough to keep a checkout flow feeling responsive.
- **Escrow, not a bare wallet transfer** — the customer flow is approve → deposit into the `payment_escrow` Soroban contract, not a raw transfer to a merchant address, so funds are held under contract logic until settlement conditions are met (see [`dupdapp_stellar`](../dupdapp_stellar)).
- **Fees low enough for small payments** — near-zero base fees keep the platform viable for low-ticket merchant transactions.

## Component Architecture

The codebase separates code by **responsibility**, not by feature folder. Knowing which bucket a new file belongs in keeps the app navigable as it grows.

### Page components (`src/app`)

Files under `src/app` are **route entry points** for the Next.js App Router. A `page.tsx` owns the route's data fetching, layout composition, and route-level state; a `layout.tsx` wraps a subtree (e.g. the dashboard shell). Page components:

- Are the only place that should call `useQuery` for a route's primary data.
- Compose shared components and hooks — they should stay thin and delegate real logic downward.
- Are **not** imported by other components. If something needs to be reused, it belongs in `src/components`.

### Shared components (`src/components`)

Reusable, presentational-or-lightly-stateful building blocks used across multiple pages (e.g. `ConfirmDialog`, status badges, tables, form fields). Shared components:

- Receive data via props and avoid reaching into global stores directly where a prop would do.
- Live in `src/components` and are imported by pages and other shared components.
- Should be generic — if a component is only ever used by one page, keep it colocated with that page until a second consumer appears.

### Hooks (`src/lib` / `use*` files)

Custom React hooks encapsulate reusable stateful behavior (e.g. `useFocusTrap`). A hook:

- Is named `useSomething` and lives alongside the code it supports (currently `src/lib`).
- Owns side effects, refs, and lifecycle logic so components stay declarative.
- Should not render UI — it returns values/handlers the component wires up.

### Utils (`src/lib`)

Pure, framework-agnostic helpers with no React dependency: formatting, `className` merging (`clsx` + `tailwind-merge`), error-message extraction, and shared constant maps (`STATUS_COLORS`, etc.). Utils:

- Are plain functions/constants — no hooks, no JSX.
- Are the canonical home for logic used in more than one place; extend the shared module rather than copying it per-page.

### File naming conventions

- **Files and directories: `kebab-case`** — e.g. `confirm-dialog.tsx`, `use-focus-trap.ts`, `payment-status-badge.tsx`. Route segments follow the same rule (`forgot-password`, `reset-password`).
- **React components: `PascalCase`** — the exported component is `ConfirmDialog`, `PaymentStatusBadge`, etc., even though the file is `confirm-dialog.tsx`.
- **Hooks: `camelCase` with a `use` prefix** — `useFocusTrap`, exported from a kebab-case file.
- **Utils/constants: `camelCase`** for functions (`getErrorMessage`) and `SCREAMING_SNAKE_CASE` for constants (`STATUS_COLORS`).

### State management patterns

- **Global client state → Zustand** (`src/lib/store.ts`). Auth (`token`, `merchant`) is the only global state, persisted to `localStorage` under `dupdub-auth`. Reach for Zustand only for state that genuinely spans routes (auth, theme, etc.) — not for per-page data.
- **Server state → `useQuery`** (TanStack Query). Payment lists, analytics, settlements, and any other backend data are fetched and cached per-page via `useQuery`, calling the grouped helpers in `src/lib/api.ts`. This gives caching, background refetch, and loading/error states without hand-rolled `useEffect` fetching.
- **Local UI state → `useState`/`useReducer`** inside the component that owns it (modals open/closed, form inputs).

Rule of thumb: if the data comes from the API, it's `useQuery`; if it must survive navigation and isn't server-owned, it's Zustand; otherwise keep it local.

## Architecture

### App structure (`src/app`, Next.js App Router)

```
/                       marketing/landing page
/waitlist               public waitlist signup
/auth/login             merchant login
/auth/register          merchant registration
/auth/forgot-password   request a password reset link
/auth/reset-password    set a new password from a reset link
/pay/[paymentId]        customer-facing payment page (approve → deposit → status → receipt)
/dashboard              merchant dashboard shell (layout.tsx wraps the routes below)
  /dashboard            overview
  /dashboard/payments   payment list/detail
  /dashboard/settlements merchant settlement tracking
  /dashboard/analytics  revenue/conversion analytics
  /dashboard/webhooks   webhook endpoint management
  /dashboard/settings   profile, API keys, notification prefs
  /dashboard/admin      internal/admin views
    /dashboard/admin/settlements
```

### State & data flow

- **`src/lib/api.ts`** — a single Axios instance (`NEXT_PUBLIC_API_URL`, default `http://localhost:3000/api/v1`) with:
  - a request interceptor that attaches `Authorization: Bearer <token>` from the Zustand auth store (single source of truth)
  - a

### `src/lib` overview

- **`src/lib/api.ts`** — the Axios instance and grouped API helpers described above.
- **`src/lib/store.ts`** — the Zustand auth store described above.
- **`src/lib/errors.ts`** — the app-wide error-message utility. Pages and components should extract user-facing error text via `getErrorMessage` from this module.
- **`src/lib/utils.ts`** — shared formatting/className helpers (`clsx` + `tailwind-merge`).

> **Error handling:** always import `getErrorMessage` from `src/lib/errors.ts`. It is the single app-wide helper — `utils.ts` deliberately does not export a same-named variant, so an import from the wrong module fails the type-check instead of silently changing behavior.

### Auth token security

To protect against XSS token theft (where scripts running in the browser could steal tokens stored in `localStorage`), session credentials are managed via secure `httpOnly` cookies:

- **HttpOnly Cookies** — The backend issues the JWT access token via `Set-Cookie: access_token=...; HttpOnly; Secure; SameSite=Strict`. JavaScript cannot read or write `HttpOnly` cookies, preventing XSS-based session hijacking.
- **Automatic Credentials** — Axios is configured with `withCredentials: true`, so the browser automatically attaches the cookie to API requests. Manual `Authorization` headers are omitted.
- **Session Termination** — Logging out triggers `POST /auth/logout`, instructing the backend to clear the cookie.
- **State Management** — Zustand stores only non-sensitive merchant profile metadata (ID, business name, status) for UI rendering.
- **CSP Headers** — `next.config.js` sets a restrictive Content-Security-Policy (plus `X-Frame-Options`, `Referrer-Policy`) to further reduce XSS blast radius.

Notes:
- `brand-500` and lighter shades are reserved for non-text UI accents (borders,
  icons, decorative fills) where the 3:1 non-text contrast requirement applies.
- Do not use `brand-400` or lighter as a text color on white backgrounds; these
  fail the 4.5:1 threshold for normal text.
- When introducing new brand tokens, verify contrast with a WCAG contrast checker
  before use in text/background pairings.

## Handsoff notes

<!-- handsoff-issue-1050 -->
- #1050: testing: no accessibility test for the webhook creation form — ARIA labels and form association untested

<!-- handsoff-issue-1022 -->
- #1022: dashboard: analytics chart tooltips do not show absolute values — only percentages shown

<!-- handsoff-issue-1023 -->
- #1023: dashboard: settings page bank account section shows no connection status — merchants don't know if payout is configured
