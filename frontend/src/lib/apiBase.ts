/**
 * Backend origin. In production the API lives on the SAME Vercel deployment
 * (/api/* serverless function), so this is empty — same-origin requests, no
 * CORS, no separate cold host. VITE_BACKEND_URL still overrides it (local dev
 * or a split deployment); in dev it falls back to the local backend port.
 * On its own here, so that public content can be asked for without axios and
 * the sign-in code of api.ts.
 */
export const API_BASE: string =
  import.meta.env.VITE_BACKEND_URL ?? (import.meta.env.DEV ? 'http://localhost:5001' : '');
