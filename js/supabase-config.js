/**
 * Supabase project settings.
 *
 * This file is committed on purpose. The project URL and the anon (public)
 * key are designed to ship to the browser: they only identify your project.
 * What visitors can read or write is decided by the Row Level Security
 * policies in supabase/schema.sql, not by keeping this key secret.
 *
 * Never put the service_role (secret) key here or anywhere in front-end code.
 *
 * Find both values in the Supabase dashboard → Project Settings → API.
 * The newer "publishable" key (sb_publishable_…) works here too.
 */
export const SUPABASE_URL = 'https://avzqkwnnaqfhmboysiwf.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_YylUGkSdO6akDsxH59-uVw_zEZxHkGU';
