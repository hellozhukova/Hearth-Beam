/**
 * Custom inline SVG icon set (24×24, 1.5px stroke, currentColor).
 * Used by JS-rendered UI (header, footer, portal). Static HTML pages
 * inline the same paths directly.
 */

const PATHS = {
  arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  phone:
    '<path d="M5 4h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.1 6.1l1.4-2.3L20 15.5V19a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  kitchen:
    '<path d="M4 11h16v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-4z"/><path d="M2.5 11h19"/><path d="M10 8h4"/><path d="M9.5 3.5c0 1 .8 1.3.8 2.3M14 3.5c0 1 .8 1.3.8 2.3"/>',
  bathroom:
    '<path d="M3 12h18v1.5A5.5 5.5 0 0 1 15.5 19h-7A5.5 5.5 0 0 1 3 13.5V12z"/><path d="M6 12V6.5A2.5 2.5 0 0 1 8.5 4c1.2 0 2.2.8 2.4 2"/><path d="M9.5 7.5h3"/><path d="m7 19-1 2M17 19l1 2"/>',
  basement: '<path d="M3 20h18"/><path d="M20 4h-4v4h-4v4H8v4H4"/>',
  addition: '<path d="M3 11.5 11 5l8 6.5"/><path d="M5 10v10h8"/><path d="M18 14v7M14.5 17.5h7"/>',
  shield: '<path d="M12 3 5 6v5.5c0 4.3 3 8 7 9.5 4-1.5 7-5.2 7-9.5V6l-7-3z"/><path d="m9 12 2 2 4-4"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  grid:
    '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  users:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="m10 17 5-5-5-5M15 12H4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  inbox: '<path d="M3 13l2.5-8h13L21 13v6H3v-6z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/>',
  hammer:
    '<path d="m15 12-8.5 8.5a2.1 2.1 0 0 1-3-3L12 9"/><path d="M17.6 15 22 10.6M14 4.5l5.5 5.5M11 6.5l3-3 3 1 3.5 3.5-3 3"/>',
  trophy:
    '<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4"/><path d="M12 13v4M8.5 20h7M10 17h4"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  note: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff:
    '<path d="M3 3l18 18"/><path d="M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.7M6.6 6.6C3.9 8.3 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  chat: '<path d="M4 5h16v11H9l-5 4V5z"/><path d="M8 9.5h8M8 12.5h5"/>',
  pencil: '<path d="M4 20l4-1L19.5 7.5a2.1 2.1 0 0 0-3-3L5 16l-1 4z"/><path d="m14.5 6.5 3 3"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l2 2M14.5 8.5l2 2"/>',
};

/**
 * @param {keyof PATHS} name
 * @param {string} [className]
 * @returns {string} SVG markup, hidden from assistive tech
 */
export function icon(name, className = 'icon') {
  return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${PATHS[name] ?? ''}</svg>`;
}

/** Brand mark: a hearth arch under a roof beam, with a small flame. */
export function logoMark(className = 'brand__mark') {
  return `<svg class="${className}" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
    <rect x="4" y="7" width="32" height="3.5" rx="1.5" fill="currentColor"/>
    <path d="M10 34V22.5a10 10 0 0 1 20 0V34" fill="none" stroke="currentColor" stroke-width="2.6"/>
    <path d="M20 33c-3 0-4.8-2-4.8-4.5 0-2.4 1.8-3.8 2.6-6 .8 1.2 1.5 1.8 2.2 2-.2-2.2.6-4.1 2.4-5.6.2 2.6 2.9 4.3 2.9 7.8C25.3 30 23.3 33 20 33z" fill="#a64b2a"/>
    <path d="M6 34.5h28" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
}
