/**
 * Portal login: Supabase email/password sign-in.
 */
import { supabase, isConfigured } from './supabase.js';
import { safeNextPage } from './auth-guard.js';

const form = document.querySelector('[data-login-form]');
const emailInput = form.querySelector('#login-email');
const passwordInput = form.querySelector('#login-password');
const submit = form.querySelector('[type="submit"]');
const submitLabel = submit.querySelector('[data-label]');
const errorBox = document.querySelector('[data-login-error]');
const configNotice = document.querySelector('[data-config-notice]');
const toggle = form.querySelector('[data-toggle-password]');

const nextPage = safeNextPage(new URLSearchParams(window.location.search).get('next'));

function friendlyError(error) {
  const message = error?.message ?? '';
  if (/invalid login credentials/i.test(message)) return 'That email and password don’t match our records.';
  if (/email not confirmed/i.test(message)) return 'Please confirm your email address before signing in.';
  if (error?.status === 429) return 'Too many attempts. Please wait a minute and try again.';
  if (error?.name === 'AuthRetryableFetchError' || error?.status === 0 || /fetch/i.test(message)) {
    return 'We couldn’t reach the server. Check your connection and try again.';
  }
  return 'Something went wrong while signing you in. Please try again.';
}

function showError(text) {
  // Reveal first, then set text, so screen readers announce the alert.
  errorBox.hidden = false;
  errorBox.querySelector('[data-error-text]').textContent = text;
  emailInput.setAttribute('aria-invalid', 'true');
  passwordInput.setAttribute('aria-invalid', 'true');
}

function clearError() {
  errorBox.hidden = true;
  emailInput.removeAttribute('aria-invalid');
  passwordInput.removeAttribute('aria-invalid');
}

function setLoading(loading) {
  submit.disabled = loading;
  submit.classList.toggle('is-loading', loading);
  submitLabel.textContent = loading ? 'Signing in…' : 'Sign in';
}

toggle.addEventListener('click', () => {
  const show = passwordInput.type === 'password';
  passwordInput.type = show ? 'text' : 'password';
  toggle.setAttribute('aria-pressed', String(show));
  toggle.querySelector('.visually-hidden').textContent = show ? 'Hide password' : 'Show password';
});

async function init() {
  if (!isConfigured) {
    configNotice.hidden = false;
    return; // submit stays disabled
  }

  // Already signed in? Go straight to the portal.
  const { data } = await supabase.auth.getSession();
  if (data?.session) {
    window.location.replace(nextPage);
    return;
  }

  submit.disabled = false;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError();
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: emailInput.value.trim(),
      password: passwordInput.value,
    });

    if (error) {
      setLoading(false);
      showError(friendlyError(error));
      passwordInput.select();
      return;
    }

    submitLabel.textContent = 'Welcome back…';
    window.location.replace(nextPage);
  });

  [emailInput, passwordInput].forEach((input) => input.addEventListener('input', clearError));
}

init();
