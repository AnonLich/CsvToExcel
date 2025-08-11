# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

This project uses Bun as the package manager and runtime. Key commands:

- `bun install` - Install dependencies
- `bun dev` - Start all applications in development mode (runs on http://localhost:3001)
- `bun build` - Build all applications for production
- `bun check-types` - TypeScript type checking across all apps
- `bun dev:web` - Start only the web application
- `bun dev:server` - Start only the server (when available)
- `bun dev:native` - Start only the native app (when available)

## Architecture

This is a monorepo built with Better-T-Stack, featuring:

**Frontend Stack:**
- **React 19** with TypeScript for UI components
- **TanStack Router** for file-based routing with full type safety
- **Vite** as the build tool and dev server
- **TailwindCSS v4** for styling with utility classes
- **shadcn/ui** components for consistent UI elements
- **next-themes** for dark/light mode support
- **TanStack Query** for data fetching and caching

**Project Structure:**
- `apps/web/` - Main React frontend application
- `apps/web/src/routes/` - File-based routing (TanStack Router generates `routeTree.gen.ts`)
- `apps/web/src/components/` - Reusable React components
- `apps/web/src/components/ui/` - shadcn/ui component library
- `apps/web/src/lib/` - Utility functions and shared logic

**Routing System:**
- Uses TanStack Router with file-based routing
- Route files in `src/routes/` automatically generate the route tree
- `__root.tsx` defines the root layout with theme provider and header
- `routeTree.gen.ts` is auto-generated - don't edit manually

**Component Architecture:**
- Uses `@` path alias pointing to `src/` directory
- Theme provider wraps entire app for dark/light mode
- Header component with theme toggle
- Loader component for loading states
- All UI components follow shadcn/ui patterns with class-variance-authority

**Development Notes:**
- TypeScript strict mode enabled
- Uses modern React patterns (React 19)
- Vite config includes TanStack Router plugin for route generation
- Default theme is dark mode
- Router devtools available in development mode