// Kareli kağıdın kenarlarına karalanmış gibi duran soluk formüller ve çizimler.
// Her sayfa için o güne özel ama sabit bir dizilim çıkar (sayfa her açıldığında zıplamasın).

const T = (x, y, s, txt, size = 11) => `<text x="${x}" y="${y}" font-size="${size}">${txt}</text>`;

// 64x64 çizimler
const DRAW = {
  dna: '<path d="M18 6C18 14 46 15 46 23.3S18 32.6 18 40.6 46 49.6 46 58"/><path d="M46 6C46 14 18 15 18 23.3S46 32.6 46 40.6 18 49.6 18 58"/><path d="M22.4 10.9h19.2M22.4 18.2h19.2M22.4 28.2h19.2M22.4 35.5h19.2M22.4 45.5h19.2M22.4 52.8h19.2" stroke-width="1.2"/>',
  cell: '<path d="M8 30c0-12 11-21 25-21s23 9 23 21-10 23-25 23S8 43 8 30Z"/><circle cx="29" cy="29" r="8.5"/><circle cx="28" cy="28" r="2.4"/><rect x="40" y="35" width="11" height="6" rx="3"/><path d="M42.5 38h6M15 22.5l.1.1M18 41l.1.1M44 22l.1.1M24 46l.1.1M38 16l.1.1" stroke-width="2.4"/>',
  triangle: `<path d="M12 52h40L12 14Z"/><path d="M12 46h6v6"/><path d="M43 52a9 9 0 0 0-2.3-6"/>${T(5, 36, 0, 'a')}${T(29, 62, 0, 'b')}${T(35, 30, 0, 'c')}${T(36, 49, 0, 'α', 9)}`,
  circle: `<circle cx="32" cy="32" r="22"/><path d="M32 32 51 21"/><circle cx="32" cy="32" r="1.2" fill="currentColor"/>${T(40, 23, 0, 'r')}${T(20, 62, 0, 'πr²', 10)}`,
  cube: '<path d="M10 22h28v28H10ZM22 10h28v28H38M10 22l12-12M38 22l12-12M38 50l12-12"/><path d="M22 10v28H10M22 38l-12 12" stroke-dasharray="2.5 3"/>',
  sine: `<path d="M6 32h54M58 29l3 3-3 3M10 58V6M7 9l3-3 3 3" stroke-width="1.3"/><path d="M10 32c4-14 10-14 14 0s10 14 14 0 10-14 14 0"/>${T(46, 14, 0, 'sin x', 10)}`,
  parabola: `<path d="M6 50h52M32 58V6" stroke-width="1.3"/><path d="M12 10c6 30 14 40 20 40s14-10 20-40"/><circle cx="32" cy="50" r="1.6" fill="currentColor"/>${T(36, 14, 0, 'x²', 11)}`,
  benzene: '<path d="M32 9 52 20.5v23L32 55 12 43.5v-23Z"/><circle cx="32" cy="32" r="12"/>',
  atom: '<ellipse cx="32" cy="32" rx="26" ry="9"/><ellipse cx="32" cy="32" rx="26" ry="9" transform="rotate(60 32 32)"/><ellipse cx="32" cy="32" rx="26" ry="9" transform="rotate(-60 32 32)"/><circle cx="32" cy="32" r="3" fill="currentColor"/>',
  ecg: '<path d="M2 36h14l4-8 5 18 6-32 5 22 4-6h22"/><path d="M42 18c-3-4-9-2-9 3 0 5 9 10 9 10s9-5 9-10c0-5-6-7-9-3Z" stroke-width="1.4"/>',
  neuron: '<circle cx="17" cy="30" r="7"/><path d="M12 25 5 18M7 20l-4 1M12 35l-6 7M6 42l-1 5M20 23l2-9M22 17l5-4M24 31h34M58 31l4-4M58 31l4 4"/><rect x="29" y="28.5" width="6" height="5" rx="2.5"/><rect x="39" y="28.5" width="6" height="5" rx="2.5"/><rect x="49" y="28.5" width="6" height="5" rx="2.5"/>',
  water: `<circle cx="32" cy="27" r="10"/><circle cx="15" cy="44" r="6"/><circle cx="49" cy="44" r="6"/><path d="M25 34l-6 5M39 34l6 5"/>${T(28.5, 31, 0, 'O', 11)}${T(12, 48, 0, 'H', 9)}${T(46, 48, 0, 'H', 9)}${T(23, 61, 0, '104,5°', 8)}`,
  flask: '<path d="M26 7h12M28 7v17L14 52a4 4 0 0 0 3.6 5.6h28.8A4 4 0 0 0 50 52L36 24V7"/><path d="M19 42h26" stroke-width="1.3"/><circle cx="28" cy="49" r="1.8"/><circle cx="35" cy="46" r="1.3"/><circle cx="32" cy="36" r="1.2"/>',
  leaf: '<path d="M10 54C10 28 28 10 54 10c0 26-18 44-44 44Z"/><path d="M10 54 44 20M22 42l-2-8M22 42l8 2M32 32l-1-9M32 32l9 1" stroke-width="1.3"/>',
  stetho: '<path d="M18 6v14a12 12 0 0 0 24 0V6"/><path d="M14 6h8M38 6h8" stroke-width="2.4"/><path d="M30 32v8a11 11 0 0 0 22 0v-5"/><circle cx="52" cy="31" r="4.5"/>',
  heart: '<path d="M32 52C15 40 9 30 14 21c5-8 14-6 18 1 4-7 13-9 18-1 5 9-1 19-18 31Z"/>',
  hearts: '<path d="M22 40C12 33 9 27 12 22c3-5 8-3 10 1 2-4 8-6 10-1 3 5 0 11-10 18Z"/><path d="M44 30c-7-5-9-9-7-12.5 2-3.5 5.6-2.1 7 .7 1.4-2.8 5-4.2 7-.7 2.1 3.5 0 7.6-7 12.5Z" stroke-width="1.4"/>',
  pendulum: '<path d="M18 6h28" stroke-width="2.2"/><path d="M32 6 44 46"/><circle cx="45.5" cy="51" r="5"/><path d="M14 48a40 40 0 0 0 36 0" stroke-dasharray="2.5 3" stroke-width="1.2"/>',
  arrow: '<path d="M8 44c10-22 30-28 46-22"/><path d="M46 16l8 6-9 4"/>',
  star: '<path d="m32 8 6.5 15.5L55 25l-12.6 11 3.9 16.5L32 44l-14.3 8.5 3.9-16.5L9 25l16.5-1.5Z"/>',
  spiral: '<path d="M32 32c0-2 3-3 4.5-1.5 3 3-1 8-5.5 7-6-1.4-6.5-9.5-2-13 6-4.6 15-1.5 16.5 6 2 9.5-7.5 16.5-16 14-10-3-13-15-8-23"/>',
  vectors: `<path d="M10 54 50 54M10 54 10 14M10 54 42 22" /><path d="M46 50l4 4-4 4M6 18l4-4 4 4M36 22h6v6"/>${T(44, 20, 0, 'F', 12)}`,
};

const TEXTS = [
  'a² + b² = c²', 'E = mc²', 'F = m·a', 'PV = nRT', 'sin²x + cos²x = 1', 'Δ = b² − 4ac',
  '∫ x dx = x²/2 + C', 'π ≈ 3,14', 'H₂O', 'C₆H₁₂O₆', 'v = λ·f', 'V = I·R', 'Ek = ½mv²',
  'g ≈ 9,8 m/s²', 'pH < 7 asit', '√2 ≈ 1,41', 'sin 30° = ½', 'log 100 = 2', 'f(x) = ax² + bx + c',
  'DNA → RNA → protein', 'mitoz ≠ mayoz', 'ATP', 'NaCl', 'Net = D − Y/4', 'n = m / M',
  'tekrar et!', 'çıkmış sorular', 'birimi unutma', 'x = (−b ± √Δ) / 2a', '6CO₂ + 6H₂O',
];

const DRAW_KEYS = Object.keys(DRAW);
const TONES = ['', '', '', 'blue', 'blue', 'pink'];

function rng(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function doodleLayer(name, height = 3400) {
  const d = new Date();
  const r = rng(`${name}-${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const out = [];
  const lanes = [[1, 26], [34, 58], [64, 84]];
  let y = 8;
  let drawTurn = r() < 0.5;
  while (y < height) {
    // Her satırda bir ya da iki karalama; şeritler çakışmasın
    const n = r() < 0.55 ? 1 : 2;
    const used = new Set();
    for (let k = 0; k < n; k++) {
      let li;
      do li = Math.floor(r() * 3); while (used.has(li));
      used.add(li);
      const [a, b] = lanes[li];
      const x = a + r() * (b - a);
      const rot = Math.round((r() - 0.5) * 26);
      const tone = pick(TONES);
      const yy = Math.round(y + r() * 40);
      if (drawTurn) {
        const size = 46 + Math.round(r() * 26);
        out.push(`<span class="dd ${tone}" style="left:${x.toFixed(1)}%;top:${yy}px;width:${size}px;--r:${rot}deg"><svg viewBox="0 0 64 64">${DRAW[pick(DRAW_KEYS)]}</svg></span>`);
      } else {
        const size = 15 + Math.round(r() * 6);
        out.push(`<span class="dd t ${tone}" style="left:${Math.min(x, 70).toFixed(1)}%;top:${yy}px;font-size:${size}px;--r:${rot}deg">${pick(TEXTS)}</span>`);
      }
      drawTurn = !drawTurn;
    }
    y += 104 + Math.round(r() * 46);
  }
  return `<div class="doodles" aria-hidden="true">${out.join('')}</div>`;
}
