/**
 * Auth guard for portal pages.
 *
 * Usage (top of a portal page module):
 *   const user = await requireAuth();
 *
 * Signed-out visitors are sent to login.html?next=<this page>. The page body
 * stays hidden (html.auth-pending) until a session is confirmed.
 *
 * This guard only protects the UI. Real data protection comes from the
 * Row Level Security policies in supabase/schema.sql.
 */
import { supabase, isConfigured } from './supabase.js';

export const LOGIN_PAGE = 'login.html';
export const DEFAULT_PAGE = 'dashboard.html';
export const PORTAL_PAGES = ['dashboard.html', 'leads.html'];

/** Only allow redirects to known portal pages (prevents open redirects). */
export function safeNextPage(value) {
  return PORTAL_PAGES.includes(value) ? value : DEFAULT_PAGE;
}

function redirectToLogin() {
  const page = window.location.pathname.split('/').pop();
  const next = PORTAL_PAGES.includes(page) ? `?next=${encodeURIComponent(page)}` : '';
  window.location.replace(`${LOGIN_PAGE}${next}`);
}

/** Never-resolving promise: stops the calling page while the redirect happens. */
const halt = () => new Promise(() => {});

/**
 * Resolves with the signed-in Supabase user, or redirects to the login page.
 * @returns {Promise<import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm').User>}
 */
export async function requireAuth() {
  if (!isConfigured) {
    redirectToLogin();
    return halt();
  }

  const { data, error } = await supabase.auth.getSession();
  const session = data?.session;

  if (error || !session) {
    redirectToLogin();
    return halt();
  }

  // Signed out in another tab, or the refresh token expired.
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') redirectToLogin();
  });

  // Back/forward cache can restore a page after logout; check again.
  window.addEventListener('pageshow', async (event) => {
    if (!event.persisted) return;
    const { data: fresh } = await supabase.auth.getSession();
    if (!fresh?.session) redirectToLogin();
  });

  document.documentElement.classList.remove('auth-pending');
  return session.user;
}

export async function signOut() {
  if (supabase) await supabase.auth.signOut();
  window.location.replace(LOGIN_PAGE);
}
