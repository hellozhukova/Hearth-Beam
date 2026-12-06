/**
 * Mock leads: the portal's temporary data source.
 *
 * Each object matches a row in the Supabase `leads` table
 * (see supabase/schema.sql), so swapping this for a real query is a
 * one-line change in js/portal/leads.js and js/portal/dashboard.js:
 *
 *   const { data: leads } = await supabase
 *     .from('leads')
 *     .select('*')
 *     .order('created_at', { ascending: false });
 *
 * Dates are generated relative to "now" so the demo never looks stale.
 */

function daysAgo(days, hour = 10, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  // Keep "today" entries in the past.
  if (d.getTime() > Date.now()) d.setTime(Date.now() - (days + 1) * 37 * 60 * 1000);
  return d.toISOString();
}

/** @typedef {'kitchen'|'bathroom'|'basement'|'addition'} Service */
/** @typedef {'new'|'contacted'|'won'|'lost'} Status */
/**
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
 * @property {string|null} notes
 */

/** @type {Lead[]} */
export const leads = [
  { id: 'a1f3c2d0-0001-4c1e-9a10-000000000001', created_at: daysAgo(0, 9, 12), name: 'Maya Thompson', email: 'maya.thompson@example.com', phone: '(503) 555-0187', service: 'kitchen', estimate_min: 55000, estimate_max: 75000, status: 'new', notes: '1950s ranch. Wants to open the wall to the dining room.' },
  { id: 'a1f3c2d0-0002-4c1e-9a10-000000000002', created_at: daysAgo(0, 7, 45), name: 'Samuel Green', email: 'sam.green@example.com', phone: '(971) 555-0143', service: 'kitchen', estimate_min: 65000, estimate_max: 85000, status: 'new', notes: 'Found us through the Maple Street project photos.' },
  { id: 'a1f3c2d0-0003-4c1e-9a10-000000000003', created_at: daysAgo(1, 16, 30), name: 'Daniel Okafor', email: 'd.okafor@example.net', phone: '(971) 555-0123', service: 'bathroom', estimate_min: 22000, estimate_max: 30000, status: 'new', notes: 'Primary bath: curbless shower and heated floors.' },
  { id: 'a1f3c2d0-0004-4c1e-9a10-000000000004', created_at: daysAgo(1, 11, 5), name: 'Priya Raman', email: 'priya.raman@example.com', phone: '(503) 555-0164', service: 'basement', estimate_min: 40000, estimate_max: 60000, status: 'new', notes: 'Guest suite plus office. Some moisture in the NE corner.' },
  { id: 'a1f3c2d0-0005-4c1e-9a10-000000000005', created_at: daysAgo(2, 14, 20), name: 'Lucas Bennett', email: 'lucas.b@example.org', phone: '(360) 555-0148', service: 'addition', estimate_min: 150000, estimate_max: 220000, status: 'new', notes: 'Second-story addition over the garage.' },
  { id: 'a1f3c2d0-0006-4c1e-9a10-000000000006', created_at: daysAgo(3, 10, 0), name: 'Sofia Martinez', email: 'sofia.martinez@example.com', phone: '(503) 555-0119', service: 'kitchen', estimate_min: 45000, estimate_max: 60000, status: 'new', notes: 'Referral from a past client.' },
  { id: 'a1f3c2d0-0007-4c1e-9a10-000000000007', created_at: daysAgo(5, 13, 40), name: 'Ethan Clarke', email: 'ethan.clarke@example.com', phone: null, service: 'bathroom', estimate_min: 18000, estimate_max: 24000, status: 'new', notes: 'Hall bath refresh before listing the house.' },
  { id: 'a1f3c2d0-0008-4c1e-9a10-000000000008', created_at: daysAgo(2, 9, 30), name: 'Grace Kim', email: 'grace.kim@example.com', phone: '(503) 555-0135', service: 'kitchen', estimate_min: 70000, estimate_max: 95000, status: 'contacted', notes: 'In-home consult booked for Thursday, 10am.' },
  { id: 'a1f3c2d0-0009-4c1e-9a10-000000000009', created_at: daysAgo(4, 15, 10), name: 'Marcus Reed', email: 'marcus.reed@example.net', phone: '(503) 555-0158', service: 'basement', estimate_min: 35000, estimate_max: 50000, status: 'contacted', notes: 'Wants a wet bar and media wall. Sent portfolio.' },
  { id: 'a1f3c2d0-0010-4c1e-9a10-000000000010', created_at: daysAgo(6, 12, 0), name: 'Hannah Novak', email: 'h.novak@example.com', phone: '(971) 555-0110', service: 'addition', estimate_min: 120000, estimate_max: 160000, status: 'contacted', notes: 'Garden room. Waiting on the property survey.' },
  { id: 'a1f3c2d0-0011-4c1e-9a10-000000000011', created_at: daysAgo(8, 10, 45), name: 'Omar Haddad', email: 'omar.haddad@example.com', phone: '(503) 555-0193', service: 'bathroom', estimate_min: 25000, estimate_max: 35000, status: 'contacted', notes: 'Two bathrooms. Second site visit scheduled.' },
  { id: 'a1f3c2d0-0012-4c1e-9a10-000000000012', created_at: daysAgo(10, 9, 15), name: 'Chloé Dubois', email: 'chloe.dubois@example.org', phone: '(503) 555-0141', service: 'kitchen', estimate_min: 50000, estimate_max: 70000, status: 'contacted', notes: 'Proposal sent. Follow up next week.' },
  { id: 'a1f3c2d0-0013-4c1e-9a10-000000000013', created_at: daysAgo(13, 17, 0), name: 'Ben Carter', email: 'ben.carter@example.com', phone: '(360) 555-0177', service: 'basement', estimate_min: 45000, estimate_max: 65000, status: 'contacted', notes: 'Comparing three bids.' },
  { id: 'a1f3c2d0-0014-4c1e-9a10-000000000014', created_at: daysAgo(16, 11, 30), name: 'Aisha Bello', email: 'aisha.bello@example.com', phone: '(503) 555-0129', service: 'bathroom', estimate_min: 20000, estimate_max: 28000, status: 'contacted', notes: 'Needs an accessible shower for a parent moving in.' },
  { id: 'a1f3c2d0-0015-4c1e-9a10-000000000015', created_at: daysAgo(1, 10, 20), name: 'Noah Fischer', email: 'noah.fischer@example.com', phone: '(503) 555-0182', service: 'kitchen', estimate_min: 60000, estimate_max: 80000, status: 'won', notes: 'Signed! Construction starts mid-January.' },
  { id: 'a1f3c2d0-0016-4c1e-9a10-000000000016', created_at: daysAgo(3, 14, 0), name: 'Lily Chen', email: 'lily.chen@example.net', phone: '(971) 555-0166', service: 'bathroom', estimate_min: 30000, estimate_max: 42000, status: 'won', notes: 'Primary bath. Deposit received.' },
  { id: 'a1f3c2d0-0017-4c1e-9a10-000000000017', created_at: daysAgo(12, 9, 50), name: 'Jacob Morales', email: 'jacob.morales@example.com', phone: '(503) 555-0104', service: 'basement', estimate_min: 55000, estimate_max: 70000, status: 'won', notes: 'Full basement with guest suite.' },
  { id: 'a1f3c2d0-0018-4c1e-9a10-000000000018', created_at: daysAgo(24, 13, 15), name: 'Emma Larsen', email: 'emma.larsen@example.com', phone: '(503) 555-0151', service: 'addition', estimate_min: 180000, estimate_max: 240000, status: 'won', notes: 'Primary suite bump-out. Permits submitted.' },
  { id: 'a1f3c2d0-0019-4c1e-9a10-000000000019', created_at: daysAgo(33, 16, 40), name: 'Isaac Patel', email: 'isaac.patel@example.org', phone: '(360) 555-0138', service: 'kitchen', estimate_min: 48000, estimate_max: 62000, status: 'won', notes: 'Galley kitchen, wall removal approved.' },
  { id: 'a1f3c2d0-0020-4c1e-9a10-000000000020', created_at: daysAgo(41, 10, 10), name: 'Zoe Walsh', email: 'zoe.walsh@example.com', phone: '(503) 555-0195', service: 'bathroom', estimate_min: 19000, estimate_max: 25000, status: 'won', notes: null },
  { id: 'a1f3c2d0-0021-4c1e-9a10-000000000021', created_at: daysAgo(7, 15, 25), name: "Ryan O'Connor", email: 'ryan.oconnor@example.com', phone: '(971) 555-0114', service: 'kitchen', estimate_min: 40000, estimate_max: 55000, status: 'lost', notes: 'Went with a lower bid.' },
  { id: 'a1f3c2d0-0022-4c1e-9a10-000000000022', created_at: daysAgo(15, 12, 35), name: 'Mia Rossi', email: 'mia.rossi@example.com', phone: '(503) 555-0170', service: 'addition', estimate_min: 130000, estimate_max: 170000, status: 'lost', notes: 'Postponed until next year.' },
  { id: 'a1f3c2d0-0023-4c1e-9a10-000000000023', created_at: daysAgo(22, 9, 0), name: 'Leo Nakamura', email: 'leo.nakamura@example.net', phone: '(503) 555-0126', service: 'basement', estimate_min: 30000, estimate_max: 40000, status: 'lost', notes: 'Budget below the scope they wanted.' },
  { id: 'a1f3c2d0-0024-4c1e-9a10-000000000024', created_at: daysAgo(29, 14, 50), name: 'Ava Johansson', email: 'ava.j@example.com', phone: '(503) 555-0189', service: 'bathroom', estimate_min: 22000, estimate_max: 30000, status: 'lost', notes: 'No response after three follow-ups.' },
];
