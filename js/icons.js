// İki tür simge var:
//  icon(): düğmeler ve menü için ince çizgi simgeler (24x24)
//  sticker(): defter çıkartması gibi, mürekkep çizgili renkli çizimler (48x48)

/* ---------- Çizgi simgeler ---------- */
const P = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  play: '<path d="M8 5.2v13.6a1 1 0 0 0 1.5.9l10.6-6.8a1 1 0 0 0 0-1.7L9.5 4.3A1 1 0 0 0 8 5.2z" fill="currentColor"/>',
  pause: '<rect x="6.5" y="5" width="4" height="14" rx="1.3" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1.3" fill="currentColor" stroke="none"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="m10 16-4-4 4-4M6 12h10"/>',
  share: '<path d="M12 3v12"/><path d="m7.5 7.5 4.5-4.5 4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  snow: '<path d="M12 2v20M4.9 7l14.2 10M4.9 17 19.1 7"/><path d="m9 4 3 2 3-2M9 20l3-2 3 2"/>',
  flame: '<path d="M12 22c4 0 7-2.8 7-6.8 0-3.3-2-5.6-3.6-7.4-.4 1.8-1.3 3-2.6 3.6.4-3.3-1-6.4-3.8-8.4.1 3-1.4 5.1-3 7C4.6 11.6 5 13.6 5 15.2 5 19.2 8 22 12 22z"/>',
  camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.3l1.4-2h5.6l1.4 2h2.3A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.5" r="3.5"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8"/><path d="M4 3.5V8h4.5"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M20 20.5V16h-4.5"/>',
  bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
  heart: '<path d="M12 20.2s-8-4.7-8-10.6A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8 2.8c0 5.9-8 10.6-8 10.6Z"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
  send: '<path d="M21 3 10 14"/><path d="m21 3-7 18-4-7-7-4Z"/>',
  coffee: '<path d="M4.5 9.5h11.5v4.5a5 5 0 0 1-5 5H9.5a5 5 0 0 1-5-5Z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5c-.8 1 .8 2 0 3M11.5 3.5c-.8 1 .8 2 0 3"/>',
  mic: '<rect x="9" y="3" width="6" height="11.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  chat: '<path d="M20 11.5a7.5 7.5 0 0 1-11.1 6.6L4 19.5l1.5-4.4A7.5 7.5 0 1 1 20 11.5Z"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m20.5 16-5-5-9 8.5"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3"/>',
};

// Ay ve güneş arasında dönüşen tema simgesi
export function themeIcon() {
  return `<svg class="ico theme-ico" viewBox="0 0 24 24" aria-hidden="true">
    <mask id="tmask"><rect width="24" height="24" fill="#fff"/><circle class="tm-cut" cx="18" cy="6" r="6.5" fill="#000"/></mask>
    <circle class="tm-body" cx="12" cy="12" r="7.5" fill="currentColor" mask="url(#tmask)"/>
    <path class="tm-rays" d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6 6 6M18 18l1.4 1.4M4.6 19.4 6 18M18 6l1.4-1.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}

export function icon(name, cls = '') {
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
}

/* ---------- Alt menü simgeleri: seçilince içleri dolar ---------- */
const T = {
  home: { f: 'M4.5 10.2 12 4l7.5 6.2V19a1.5 1.5 0 0 1-1.5 1.5h-3.5V15h-5v5.5H6A1.5 1.5 0 0 1 4.5 19Z', o: '' },
  heart: { f: 'M12 20.2s-8-4.7-8-10.6A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8 2.8c0 5.9-8 10.6-8 10.6Z', o: '' },
  chart: { f: 'M4.5 20v-6.5h4V20ZM10 20V9h4v11ZM15.5 20V4.5h4V20Z', o: '' },
  book: { f: 'M6.5 3.5h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z', o: '<path d="M8.5 3.5v17M12 8.5h4.5M12 12h4.5"/>' },
};
export function tabIcon(name) {
  const t = T[name];
  return `<svg class="ico tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="tf" d="${t.f}"/>${t.o}</svg>`;
}

/* ---------- Çıkartmalar ---------- */
const INK = '#1B2140';
const K = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const K2 = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const line = (d, w = 2.4, c = INK, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

const flame = (a, b) => `
  <path d="M24 4.5c1.6 7.3 11.5 11.2 11.5 24.3 0 8.3-5.2 14.2-11.5 14.2S12.5 37.4 12.5 30c0-5.9 2.9-9.6 5.8-12 .1 3.6 1.4 6 3.8 7.2C21 18 21.6 10.3 24 4.5Z" fill="${a}" ${K}/>
  <path d="M24 25c1.4 4.2 5.8 5.7 5.8 10.3 0 3.3-2.6 5.8-5.8 5.8s-5.8-2.4-5.8-5.6c0-3.8 4-5.6 5.8-10.5Z" fill="${b}" ${K2}/>`;

const S = {
  flame: flame('#FF8A1F', '#FFD23F'),
  flameOff: flame('#D9DEEA', '#F1F3F8'),

  cap: `
    <path d="M13 22.5v8.8c0 3.6 5 6.7 11 6.7s11-3.1 11-6.7v-8.8" fill="#7C6CF2" ${K}/>
    <path d="M4 18 24 9l20 9-20 9Z" fill="#A497FF" ${K}/>
    ${line('M40 20v9.5')}
    <circle cx="40" cy="32" r="2.6" fill="#FFD23F" ${K2}/>`,

  timer: `
    <rect x="20" y="3.5" width="8" height="5.5" rx="1.8" fill="#FF8A1F" ${K2}/>
    ${line('M24 9v4')}${line('M36.6 13.6 39.2 11')}
    <circle cx="24" cy="28" r="15" fill="#fff" ${K}/>
    <path d="M24 28V17a11 11 0 0 1 9.53 5.5Z" fill="#FFC27A"/>
    ${line('M24 28l5.5-6')}
    <circle cx="24" cy="28" r="2.3" fill="${INK}"/>`,

  pencil: `
    <path d="M29.5 7.5l11 11-4 4-11-11Z" fill="#FF8FB1" ${K}/>
    <path d="M25.5 11.5l11 11-19 19-11-11Z" fill="#FFD23F" ${K}/>
    <path d="M6.5 30.5l11 11L5 43Z" fill="#F7D3AE" ${K}/>
    <path d="M5 43l.5-4.4 3.9 3.9Z" fill="${INK}" ${K2}/>
    ${line('M31 17 12 36', 1.6, INK, 'opacity=".35"')}`,

  exam: `
    <rect x="9" y="8" width="30" height="36" rx="5" fill="#8FB3FF" ${K}/>
    <rect x="13.5" y="13" width="21" height="27" rx="2.5" fill="#fff" ${K2}/>
    <rect x="17" y="4.5" width="14" height="7" rx="2.5" fill="#5D6B8F" ${K2}/>
    ${line('M18 20h12M18 25.5h8', 2)}
    ${line('M18.5 32.5l3 3 6.5-7', 3.2, '#22B573')}`,

  target: `
    <circle cx="22" cy="26" r="17" fill="#FF6B6B" ${K}/>
    <circle cx="22" cy="26" r="11.5" fill="#fff" ${K2}/>
    <circle cx="22" cy="26" r="6" fill="#FF6B6B" ${K2}/>
    ${line('M22 26 40 8')}
    ${line('M40 8l.6-5M40 8l5-.6', 2.4, '#22B573')}
    <circle cx="22" cy="26" r="2" fill="${INK}"/>`,

  book: `
    <path d="M24 14c-4.5-3.5-11-4-17-2v25c6-2 12.5-1.5 17 2Z" fill="#FF8FA3" ${K}/>
    <path d="M24 14c4.5-3.5 11-4 17-2v25c-6-2-12.5-1.5-17 2Z" fill="#FFC6D2" ${K}/>
    ${line('M11 19c3-.7 6.5-.5 9 .8M11 25c3-.7 6.5-.5 9 .8M28 19.8c2.5-1.3 6-1.5 9-.8M28 25.8c2.5-1.3 6-1.5 9-.8', 1.8, INK, 'opacity=".45"')}`,

  atom: `
    ${['0', '60', '-60'].map((r) => `<ellipse cx="24" cy="24" rx="19" ry="7.5" fill="none" stroke="${INK}" stroke-width="5.6" transform="rotate(${r} 24 24)"/>`).join('')}
    ${['0', '60', '-60'].map((r) => `<ellipse cx="24" cy="24" rx="19" ry="7.5" fill="none" stroke="#9C86FF" stroke-width="3" transform="rotate(${r} 24 24)"/>`).join('')}
    <circle cx="24" cy="24" r="4.8" fill="#FFD23F" ${K}/>
    <circle cx="38.6" cy="19.2" r="2.8" fill="#FF8FB1" ${K2}/>`,

  flask: `
    ${line('M19.5 5.5h9')}
    <path d="M20.5 6v12.5L9.3 37.2C7.8 40 9.8 43 13 43h22c3.2 0 5.2-3 3.7-5.8L27.5 18.5V6" fill="#fff" ${K}/>
    <path d="M14.2 29h19.6l4.9 8.2c1.5 2.8-.5 5.8-3.7 5.8H13c-3.2 0-5.2-3-3.7-5.8Z" fill="#2ED3A8" ${K}/>
    <circle cx="21" cy="36" r="2.1" fill="#fff"/><circle cx="27.5" cy="33" r="1.5" fill="#fff"/><circle cx="24.5" cy="23" r="1.4" fill="#2ED3A8" ${K2}/>`,

  dna: `
    ${line('M18.5 10.8h11M18.5 18.2h11M18.5 29.8h11M18.5 37.2h11', 2.2)}
    ${line('M16 5c0 10 16 9 16 19s-16 9-16 19', 6.6)}
    ${line('M32 5c0 10-16 9-16 19s16 9 16 19', 6.6)}
    ${line('M16 5c0 10 16 9 16 19s-16 9-16 19', 3.6, '#2BC77B')}
    ${line('M32 5c0 10-16 9-16 19s16 9 16 19', 3.6, '#3BA7FF')}`,

  temple: `
    <rect x="9.5" y="17" width="6" height="19.5" fill="#FFF1D0" ${K2}/>
    <rect x="21" y="17" width="6" height="19.5" fill="#FFF1D0" ${K2}/>
    <rect x="32.5" y="17" width="6" height="19.5" fill="#FFF1D0" ${K2}/>
    <path d="M5 17 24 6.5 43 17Z" fill="#F2B84B" ${K}/>
    <rect x="6" y="36.5" width="36" height="6.5" rx="1.6" fill="#F2B84B" ${K}/>`,

  globe: `
    <circle cx="24" cy="24" r="18" fill="#5CC4F5" ${K}/>
    <path d="M13 14.5c4-3 9-2 9.5 2.5.4 3.5-4 4-4.5 7.5-.4 3.2-4.5 3.7-6.5.5-2-3.1-2.6-7.8 1.5-10.5Z" fill="#4BD98E" ${K2}/>
    <path d="M27 27c3.5-2 8-1 8.5 2.5.5 4-3.5 7-6.5 7-2.5 0-4-2-3.5-4.5.3-1.8-.6-3.6 1.5-5Z" fill="#4BD98E" ${K2}/>
    <path d="M29 9.5c3 .5 6.5 3 8 6-2.5 1-5.5 0-6.5-2-.7-1.4-1.5-2.6-1.5-4Z" fill="#4BD98E" ${K2}/>`,

  bulb: `
    <path d="M24 5.5c-7.2 0-12.5 5.3-12.5 12.3 0 5.8 4 8.7 5.3 14.2h14.4c1.3-5.5 5.3-8.4 5.3-14.2C36.5 10.8 31.2 5.5 24 5.5Z" fill="#FFE066" ${K}/>
    <rect x="16.5" y="32" width="15" height="6" rx="2" fill="#C3CBE0" ${K2}/>
    <path d="M20 38h8l-1.2 4h-5.6Z" fill="#8A95B3" ${K2}/>
    ${line('M19.5 23l2.2-3 2.3 3 2.3-3 2.2 3', 2, '#FF8A1F')}
    ${line('M16.8 16c.7-3 3-5 6-5.6', 2.6, '#fff')}`,

  lock: `
    <path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" ${K}/>
    <rect x="10" y="21" width="28" height="22" rx="5" fill="#9DB6FF" ${K}/>
    <circle cx="24" cy="30.5" r="3.2" fill="#1B2140"/>
    ${line('M24 32.5v4.5', 2.6)}
    ${line('M14.5 25.5h4', 2.6, '#fff')}`,

  moon: `
    <path d="M29 5.5C19.5 7 13 15 13 24.5 13 35 21.3 43 31.5 43c3.6 0 6.7-1 9.5-2.7C30.5 40 23 33 23 23.5 23 15 27.6 8.6 33.5 5.8 32 5.6 30.5 5.5 29 5.5Z" fill="#FFD23F" ${K}/>
    <path d="M36 12.5l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5Z" fill="#FFF3B0" ${K2}/>`,

  ruler: `
    <path d="M7 41V8l33 33Z" fill="#6E9BFF" ${K}/>
    <path d="M13.5 34.5V24l10.5 10.5Z" fill="#fff" ${K2}/>
    ${line('M7 14h4M7 20h3M7 26h4M13 41v-4M19 41v-3M25 41v-4M31 41v-3', 2)}`,

  books: `
    <rect x="7" y="31" width="34" height="9.5" rx="2" fill="#FF8FA3" ${K}/>
    <rect x="10" y="22" width="30" height="9" rx="2" fill="#6E9BFF" ${K}/>
    <rect x="6" y="13" width="29" height="9" rx="2" fill="#FFD23F" ${K}/>
    ${line('M11 35.8h26M14 26.5h22M10 17.5h21', 1.6, INK, 'opacity=".35"')}`,

  heart: `
    <path d="M24 41S6 30.5 6 18.5C6 12.5 10.5 8 16 8c3.6 0 6.5 1.9 8 4.8C25.5 9.9 28.4 8 32 8c5.5 0 10 4.5 10 10.5C42 30.5 24 41 24 41Z" fill="#FF5C93" ${K}/>
    ${line('M12.5 16.5c.6-2.6 2.6-4.2 5-4.4', 2.8, '#fff', 'opacity=".85"')}`,

  chart: `
    <rect x="6" y="7" width="36" height="34" rx="5" fill="#fff" ${K}/>
    <rect x="11" y="28" width="6" height="8" rx="1.3" fill="#FFC27A" ${K2}/>
    <rect x="21" y="24" width="6" height="12" rx="1.3" fill="#FF8FB1" ${K2}/>
    <rect x="31" y="19" width="6" height="17" rx="1.3" fill="#6E9BFF" ${K2}/>
    ${line('M11 21.5l7.5-5 5.5 2.5 12-8', 2.6, '#22B573')}${line('M31.5 11h4.5v4.5', 2.6, '#22B573')}`,

  notebook: `
    <rect x="11" y="5" width="30" height="38" rx="4" fill="#4FC3A1" ${K}/>
    <rect x="19" y="12" width="16" height="9" rx="2" fill="#fff" ${K2}/>
    ${line('M7 11h7M7 17.5h7M7 24h7M7 30.5h7M7 37h7', 2.6)}
    <path d="M30 43v4.5l2.2-1.6 2.3 1.6V43" fill="#FF5C93" ${K2}/>`,

  calendar: `
    <rect x="6" y="9" width="36" height="33" rx="5" fill="#fff" ${K}/>
    <path d="M6 14c0-2.8 2.2-5 5-5h26c2.8 0 5 2.2 5 5v5H6Z" fill="#FF6B6B" ${K}/>
    ${line('M15 5v7M33 5v7')}
    <rect x="12" y="24" width="6" height="5.5" rx="1.5" fill="#FF8A1F"/><rect x="21" y="24" width="6" height="5.5" rx="1.5" fill="#FF8A1F"/><rect x="30" y="24" width="6" height="5.5" rx="1.5" fill="#E3E7F1"/>
    <rect x="12" y="32" width="6" height="5.5" rx="1.5" fill="#6E9BFF"/><rect x="21" y="32" width="6" height="5.5" rx="1.5" fill="#FF8FB1"/><rect x="30" y="32" width="6" height="5.5" rx="1.5" fill="#E3E7F1"/>`,

  snow: `
    <circle cx="24" cy="24" r="18" fill="#BFE7FF" ${K}/>
    ${line('M24 12v24M13.6 18l20.8 12M13.6 30l20.8-12', 2.6, '#1E88D6')}
    ${line('M20.5 13.8 24 16.5l3.5-2.7M20.5 34.2 24 31.5l3.5 2.7', 2.2, '#1E88D6')}`,

  trophy: `
    ${line('M15 11H9.5c0 5 2.5 8 6.5 8.5M33 11h5.5c0 5-2.5 8-6.5 8.5')}
    <path d="M15 7.5h18v9.5c0 6-4 10.5-9 10.5S15 23 15 17Z" fill="#FFD23F" ${K}/>
    ${line('M24 27.5v6')}
    <path d="M16.5 41.5c0-4.2 3.3-7.5 7.5-7.5s7.5 3.3 7.5 7.5Z" fill="#F2B84B" ${K}/>
    ${line('M20 12v5.5', 2.6, '#fff', 'opacity=".85"')}`,

  star: `
    <path d="M24 5.5l5.6 11.4 12.6 1.8-9.1 8.9 2.1 12.5L24 34.2l-11.2 5.9 2.1-12.5-9.1-8.9 12.6-1.8Z" fill="#FFD23F" ${K}/>
    ${line('M19 17.5l2-4', 2.6, '#fff', 'opacity=".85"')}`,

  sprout: `
    <path d="M14 42h20l-2.4-11H16.4Z" fill="#E98B5B" ${K}/>
    <rect x="12" y="28" width="24" height="5" rx="1.8" fill="#F4A574" ${K}/>
    ${line('M24 28V16')}
    <path d="M24 19c-1-6-6-9-12-8.5.5 6 5.5 9.5 12 8.5Z" fill="#4BD98E" ${K2}/>
    <path d="M24 16c.5-5.5 5-9 11-8.6-.3 5.6-4.8 9.2-11 8.6Z" fill="#2BC77B" ${K2}/>`,
};

export function sticker(name, cls = '') {
  return `<svg class="stk ${cls}" viewBox="0 0 48 48" aria-hidden="true">${S[name] || S.books}</svg>`;
}

/* ---------- Bayraklar (dil seçici) ---------- */
let flagN = 0;
export function flag(code) {
  const id = `fl${++flagN}`;
  if (code === 'tr') {
    // Türk bayrağı: hilal ve yıldız
    const pts = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? 1.05 : 2.6, a = (i * Math.PI) / 5;
      return `${(17.6 + r * Math.cos(a)).toFixed(2)},${(10 + r * Math.sin(a)).toFixed(2)}`;
    }).join(' ');
    return `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#E30A17"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.25" cy="10" r="4" fill="#E30A17"/><polygon points="${pts}" fill="#fff"/></svg>`;
  }
  // Birleşik Krallık bayrağı
  return `<svg class="flag" viewBox="0 0 60 30" aria-hidden="true"><clipPath id="${id}s"><path d="M0,0v30h60V0z"/></clipPath><clipPath id="${id}t"><path d="M30,15h30v15zv15H0zH0V0zV0h30z"/></clipPath><g clip-path="url(#${id}s)"><path d="M0,0v30h60V0z" fill="#012169"/><path d="M0,0 60,30M60,0 0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 60,30M60,0 0,30" clip-path="url(#${id}t)" stroke="#C8102E" stroke-width="4"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></g></svg>`;
}
