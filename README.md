# Enterprise Inventory Frontend

React + TypeScript + Vite SPA for the **Enterprise Inventory and Order Fulfillment Management System** (Version 1.0).

## Technology Stack

- **UI:** React 19, TypeScript, Tailwind CSS v4
- **Routing & State:** React Router v7, TanStack Query v5
- **Forms & Validation:** React Hook Form, Zod
- **HTTP Client:** Axios
- **Testing & Quality:** Vitest, React Testing Library, ESLint

## Environment Setup

Copy `.env.example` to `.env.local`:

```powershell
Copy-Item .env.example .env.local
```

Supported variables (never store private secrets in `VITE_*` variables):
- `VITE_API_BASE_URL` (default: `http://localhost:8080/api/v1`)
- `VITE_APP_NAME` (default: `Enterprise Inventory`)

## Commands

```powershell
npm install
npm run dev         # Start local Vite dev server on http://localhost:5173
npm run lint        # Run ESLint
npm run typecheck   # Run TypeScript checks
npm run test:run    # Run Vitest unit & component tests
npm run build       # Typecheck and build production bundle in dist/
```

## Architecture

- `src/app/` — Application entry, providers (`QueryClientProvider`, `ErrorBoundary`), root `App`
- `src/layouts/` — Separate `AppLayout` (employee workspace) and `PortalLayout` (customer portal)
- `src/routes/` — Route groups (`/`, `/portal`)
- `src/services/` — Validated environment config, Axios client with correlation IDs & error normalization
- `src/features/` — Feature boundaries (`authentication`, `company`, `organization`, `products`, `customers`, `suppliers`, `procurement`, `inventory`, `orders`, `fulfillment`, `delivery`, `payments`, `returns`, `reports`)

