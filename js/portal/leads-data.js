/**
 * Leads data: Supabase queries, plus readable labels for the estimate widget
 * answers stored with each lead.
 *
 * Reads and updates only work for signed-in staff (Row Level Security in
 * supabase/schema.sql).
 */
import { supabase } from './supabase.js';
import estimateConfig from '../../widget/configs/hearth-and-beam.js';

/** @typedef {'kitchen'|'bathroom'|'basement'|'addition'} Service */
/** @typedef {'new'|'contacted'|'won'|'lost'} Status */
/**
 * One row of the `leads` table.
 * @typedef {Object} Lead
 * @property {string} id
 * @property {string} created_at   ISO timestamp
 * @property {string} name
 * @property {string} email
 * @property {string|null} phone
 * @property {Service} service
 * @property {number|null} estimate_min
 * @property {number|null} estimate_max
 * @property {Status} status
 * @property {string|null} notes     the visitor's message
 * @property {Record<string, unknown>|null} [answers]  estimate widget answers (migration 002)
 */

/** @returns {Promise<Lead[]>} newest first */
export async function fetchLeads() {
  // select('*') keeps working whether or not migration 002 (answers) has run.
  const { data, error } = await supabase.from('leads').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/**
 * @param {string} id
 * @param {Status} status
 */
export async function updateLeadStatus(id, status) {
  // Ask for the row back: an update blocked by RLS returns no rows instead of an error.
  const { data, error } = await supabase.from('leads').update({ status }).eq('id', id).select('id, status');
  if (error) throw error;
  if (!data?.length) throw new Error('The lead was not updated. It may have been deleted, or your account cannot edit leads.');
  return data[0];
}

const number = new Intl.NumberFormat(estimateConfig.locale ?? 'en-US');

/**
 * The widget's answers as rows for display, in the widget's step order, using
 * the same labels visitors saw. Values the config doesn't know (answers is
 * written by visitors) are returned as plain strings; escape before use.
 * @param {Lead['answers']} answers
 * @returns {{ label: string, text: string }[]}
 */
export function describeAnswers(answers) {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return [];

  return estimateConfig.steps
    .filter((step) => Object.hasOwn(answers, step.id))
    .map((step) => ({ label: step.label, text: answerText(step, answers[step.id]) }));
}

function answerText(step, value) {
  const optionLabel = (v) => step.options?.find((o) => o.value === v)?.label ?? String(v);

  if (step.type === 'range') {
    const n = Number(value);
    return Number.isFinite(n) ? `${number.format(n)}${step.unit ? ` ${step.unit}` : ''}` : String(value);
  }
  if (step.type === 'multi') {
    const list = Array.isArray(value) ? value : [value];
    return list.length ? list.map(optionLabel).join(', ') : 'None';
  }
  const option = step.options?.find((o) => o.value === value);
  if (!option) return String(value ?? '—');
  return option.meta && step.type === 'single-pills' ? `${option.label} (${option.meta})` : option.label;
}
