/**
 * Mock activity feed for the dashboard.
 * type: 'lead' | 'contacted' | 'won' | 'lost' | 'note' | 'call'
 */

const minutesAgo = (m) => new Date(Date.now() - m * 60 * 1000).toISOString();

export const activity = [
  { id: 1, type: 'lead', actor: 'Website', text: 'New estimate request from <strong>Maya Thompson</strong> (Kitchen)', at: minutesAgo(48) },
  { id: 2, type: 'lead', actor: 'Website', text: 'New estimate request from <strong>Samuel Green</strong> (Kitchen)', at: minutesAgo(130) },
  { id: 3, type: 'call', actor: 'Jordan P.', text: 'Called <strong>Grace Kim</strong> and booked an in-home consult', at: minutesAgo(260) },
  { id: 4, type: 'won', actor: 'Alex M.', text: '<strong>Noah Fischer</strong> signed the kitchen proposal ($72k)', at: minutesAgo(60 * 22) },
  { id: 5, type: 'note', actor: 'Sam R.', text: 'Added a moisture note to <strong>Priya Raman</strong>’s basement lead', at: minutesAgo(60 * 26) },
  { id: 6, type: 'contacted', actor: 'Jordan P.', text: 'Sent portfolio to <strong>Marcus Reed</strong>', at: minutesAgo(60 * 50) },
  { id: 7, type: 'won', actor: 'Alex M.', text: '<strong>Lily Chen</strong> paid the deposit for her primary bath', at: minutesAgo(60 * 70) },
  { id: 8, type: 'lost', actor: 'Sam R.', text: 'Marked <strong>Ryan O’Connor</strong> as lost (chose a lower bid)', at: minutesAgo(60 * 24 * 6) },
];
