# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start Vite dev server
npm run build     # Type-check (tsc -b) then bundle (vite build)
npm run lint      # ESLint across all files
npm run preview   # Preview production build
```

No test framework is configured.

## Architecture

WireMock UI is a React SPA for managing a WireMock mock server via its Admin API. It uses:

- **React 19** + **TypeScript** (strict mode), built with **Vite 8**
- **TanStack React Query v5** for server state (30s stale time, 1 retry)
- **React Hook Form v7** + **Zod v4** for form state and validation
- **React Router v7** for client-side routing
- **Tailwind CSS v4** for styling, **Base UI** for headless components, **shadcn/ui** components under `src/components/ui/`
- **Sonner** for toast notifications

### Key structure

```
src/
├── api/           # Typed fetch wrappers for each WireMock Admin API domain
├── components/
│   ├── layout/    # App shell with sidebar nav and connection status
│   ├── mappings/  # Mapping editor dialog, mappings table
│   └── ui/        # Reusable Base UI / shadcn components
├── pages/         # Route targets: mappings-page, requests-page
├── types/         # WireMock API response types
└── lib/utils.ts   # cn() class merge utility
```

### Data flow

All API calls go through `src/api/client.ts` (`apiClient<T>()`), which prepends `/__admin` to paths and uses the base URL from `VITE_WIREMOCK_URL` (defaults to `http://localhost:8080`).

Pages own data fetching (`useQuery`) and mutations (`useMutation`). On mutation success: invalidate query cache → toast → close dialog.

### Routing

`app.tsx` defines the route tree: `AppLayout` wraps `/mappings` and `/requests`, with a default redirect to `/mappings`.

### Path alias

`@/*` resolves to `./src/*` (configured in both `tsconfig.json` and `vite.config.ts`).
