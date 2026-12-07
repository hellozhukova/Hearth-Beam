/**
 * Hearth & Beam's onSubmit adapter for <estimate-widget>.
 *
 * The widget knows nothing about Supabase: it calls config.onSubmit(lead) and
 * waits for the Promise. This file turns that lead into a row in the `leads`
 * table (supabase/schema.sql). Throwing makes the widget show its error
 * message with a "Try again" button.
 *
 * supabase-js is only loaded when someone actually submits, so the home page
 * stays light.
 */

/** Postgres check constraint on leads.service. */
const SERVICES = ['kitchen', 'bathroom', 'basement', 'addition'];

/**
 * @param {{ name: string, email: string, phone: string|null, message: string|null,
 *           answers: Record<string, unknown>, estimate_min: number, estimate_max: number }} lead
 */
export async function submitLead(lead) {
  const { supabase, isConfigured } = await import('./portal/supabase.js');
  if (!isConfigured) throw new Error('Supabase is not configured: add your project URL and anon key to js/supabase-config.js.');

  const service = lead.answers?.service;
  if (!SERVICES.includes(service)) throw new Error(`Unknown service "${service}"`);

  const row = {
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    notes: lead.message, // the visitor's message
    service,
    estimate_min: lead.estimate_min,
    estimate_max: lead.estimate_max,
    answers: lead.answers,
  };

  // No .select() after insert: visitors may insert but not read leads (RLS).
  let { error } = await supabase.from('leads').insert(row);

  // Site deployed before supabase/migrations/002_lead_answers.sql was run:
  // save the lead without its answers rather than lose it.
  if (error?.code === 'PGRST204' && /answers/.test(error.message)) {
    console.warn('leads.answers is missing. Run supabase/migrations/002_lead_answers.sql. Saving the lead without answers.');
    const { answers, ...withoutAnswers } = row;
    ({ error } = await supabase.from('leads').insert(withoutAnswers));
  }

  if (error) throw new Error(`Could not save the lead: ${error.message}`);
}
