/**
 * <estimate-widget> config for Hearth & Beam Renovation (this site).
 *
 * Questions, options, icons, texts and prices all live here; the widget only
 * renders them. Config reference: widget/README.md.
 *
 * onSubmit is not set here: index.html adds the Supabase adapter
 * (js/estimate-submit.js), so this file stays reusable in the playground.
 */

/** Same 24×24 line icons as the rest of the site (js/icons.js). */
const icons = {
  kitchen:
    '<path d="M4 11h16v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-4z"/><path d="M2.5 11h19"/><path d="M10 8h4"/><path d="M9.5 3.5c0 1 .8 1.3.8 2.3M14 3.5c0 1 .8 1.3.8 2.3"/>',
  bathroom:
    '<path d="M3 12h18v1.5A5.5 5.5 0 0 1 15.5 19h-7A5.5 5.5 0 0 1 3 13.5V12z"/><path d="M6 12V6.5A2.5 2.5 0 0 1 8.5 4c1.2 0 2.2.8 2.4 2"/><path d="M9.5 7.5h3"/><path d="m7 19-1 2M17 19l1 2"/>',
  basement: '<path d="M3 20h18"/><path d="M20 4h-4v4h-4v4H8v4H4"/>',
  addition: '<path d="M3 11.5 11 5l8 6.5"/><path d="M5 10v10h8"/><path d="M18 14v7M14.5 17.5h7"/>',
};

export default {
  id: 'hearth-and-beam',
  locale: 'en-US',
  currency: 'USD',

  text: {
    title: 'Estimate your project',
    subtitle: 'Answer five quick questions to get a ballpark price range.',
    disclaimer: 'This is an estimate based on similar projects. Your exact price is confirmed after a free on-site visit.',
    formHelper: "Leave your details and we'll call you to book a free on-site visit.",
    messagePlaceholder: 'Anything we should know? The age of your home, must-haves, timing.',
    consentLabel: 'I agree to be contacted about my project',
    successTitle: "Thanks! We'll be in touch within one business day.",
    submitError: "We couldn't send your request. Check your connection and try again, or call us at (503) 555-0142.",
    configError: "The estimate tool couldn't load. Call us at (503) 555-0142 or use the contact page.",
  },

  steps: [
    {
      id: 'service',
      type: 'single',
      label: 'Service',
      question: 'What are you renovating?',
      helper: 'Pick the project that fits best. You can change it later.',
      options: [
        { value: 'kitchen', label: 'Kitchen', description: 'Cabinets, counters and layout changes', icon: icons.kitchen },
        { value: 'bathroom', label: 'Bathroom', description: 'Showers, tubs, tile and vanities', icon: icons.bathroom },
        { value: 'basement', label: 'Basement', description: 'Family rooms, guest suites and offices', icon: icons.basement },
        { value: 'addition', label: 'Addition', description: 'New rooms, bump-outs and second stories', icon: icons.addition },
      ],
    },
    {
      id: 'size',
      type: 'range',
      label: 'Size',
      question: 'How big is the space?',
      inputLabel: 'Approximate size',
      min: 30,
      max: 2000,
      step: 10,
      unit: 'sq ft',
      unitLong: 'square feet',
      // Until the visitor moves the slider, it starts at a typical size for the chosen service.
      default: { from: 'service', values: { kitchen: 200, bathroom: 70, basement: 800, addition: 400 }, fallback: 200 },
      helper: {
        from: 'service',
        values: {
          kitchen: 'A rough number is fine. A typical kitchen is 150 to 250 sq ft.',
          bathroom: 'A rough number is fine. A typical bathroom is 40 to 100 sq ft.',
          basement: 'A rough number is fine. Most basements are 600 to 1,200 sq ft.',
          addition: 'A rough number is fine. Most additions are 200 to 600 sq ft.',
        },
        fallback: 'A rough number is fine.',
      },
    },
    {
      id: 'finish',
      type: 'single',
      label: 'Finish',
      question: 'What finish level?',
      helper: 'This sets the quality of materials and fixtures in your estimate.',
      options: [
        { value: 'standard', label: 'Standard', description: 'Durable, good-value materials' },
        { value: 'premium', label: 'Premium', description: 'Upgraded materials and details' },
        { value: 'luxury', label: 'Luxury', description: 'Top-tier, fully custom finishes' },
      ],
    },
    {
      id: 'extras',
      type: 'multi',
      label: 'Extras',
      question: 'Any extras?',
      helper: 'Choose all that apply, or skip this step.',
      options: [
        { value: 'flooring', label: 'New flooring', description: 'Tile, hardwood or vinyl plank' },
        { value: 'lighting', label: 'Lighting upgrade', description: 'Recessed, pendant and under-cabinet' },
        { value: 'plumbing', label: 'Plumbing relocation', description: 'Move sinks, toilets or showers' },
        { value: 'permits', label: 'Permit handling', description: 'We file and track city permits' },
      ],
    },
    {
      id: 'timeline',
      type: 'single-pills',
      label: 'Timeline',
      question: 'When do you want to start?',
      helper: 'An urgent start may cost more: crews and materials have to be rescheduled to begin sooner.',
      options: [
        { value: 'flexible', label: 'Flexible', meta: '3+ months' },
        { value: 'standard', label: 'Standard', meta: '1–3 months' },
        { value: 'urgent', label: 'Urgent', meta: 'within 2 weeks' },
      ],
    },
  ],

  /**
   * DEMO NUMBERS: realistic-looking but entirely fictional. Hearth & Beam is
   * not a real company and these are not real renovation prices.
   *
   * total = (price per sq ft for the service × size + extras) × finish × timeline
   * shown as total × 0.9 … total × 1.15, rounded to the nearest $500.
   */
  pricing: {
    base: {
      step: 'service',
      per: 'size',
      prices: { kitchen: 260, bathroom: 340, basement: 95, addition: 330 }, // $ per sq ft
    },
    addons: {
      extras: { flooring: 4500, lighting: 3200, plumbing: 6000, permits: 1800 }, // flat $
    },
    multipliers: {
      finish: { standard: 1, premium: 1.3, luxury: 1.75 },
      timeline: { flexible: 0.97, standard: 1, urgent: 1.12 },
    },
    range: { low: 0.9, high: 1.15 },
    roundTo: 500,
  },
};
