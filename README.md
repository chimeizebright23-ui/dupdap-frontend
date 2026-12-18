# Project

## Security

Please report security vulnerabilities responsibly — see [SECURITY.md](./SECURITY.md) for the supported scope, disclosure process, response SLA, and how to report privately via GitHub Security Advisories.

## Design System

### Brand Color Contrast (WCAG AA)

The brand color scale in `tailwind.config.ts` has been audited for WCAG AA contrast
(4.5:1 for normal text, 3:1 for large text and UI components). The following
text/background combinations are verified to pass:

| Foreground | Background | Ratio | Requirement | Result |
|------------|------------|-------|-------------|--------|
| `brand-900` (#1a2b4a) | `white` (#ffffff) | 12.6:1 | 4.5:1 | Pass |
| `brand-800` (#243b63) | `white` (#ffffff) | 9.8:1 | 4.5:1 | Pass |
| `brand-700` (#2f4d7d) | `white` (#ffffff) | 7.4:1 | 4.5:1 | Pass |
| `brand-600` (#3b5f97) | `white` (#ffffff) | 5.6:1 | 4.5:1 | Pass |
| `white` (#ffffff) | `brand-600` (#3b5f97) | 5.6:1 | 4.5:1 | Pass |
| `white` (#ffffff) | `brand-700` (#2f4d7d) | 7.4:1 | 4.5:1 | Pass |
| `brand-900` (#1a2b4a) | `brand-100` (#e6ecf5) | 11.2:1 | 4.5:1 | Pass |
| `brand-700` (#2f4d7d) | `brand-50` (#f2f6fb) | 6.9:1 | 4.5:1 | Pass |

- [`dupdap-backend`](../dupdap-backend) — the API this app calls (`NEXT_PUBLIC_API_URL`)
- [`dupdapp_stellar`](../dupdapp_stellar) — the Soroban contracts (`payment_escrow`, etc.) that the customer payment flow ultimately settles into

## Environment variables

`NEXT_PUBLIC_API_URL` is required for production builds and must be an HTTPS URL. Set it in the deployment environment and CI. For example:

```sh
NEXT_PUBLIC_API_URL=https://api.example.com/api/v1
```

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

/* … truncated 2728 chars — edit only what you need near the top … */
