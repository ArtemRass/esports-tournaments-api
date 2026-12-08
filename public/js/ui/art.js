// Иллюстрации сайта, нарисованные в SVG: обложки игр и сцена на главной.
// Рисунки строятся кодом, поэтому не нужны внешние картинки и лицензии на них.
import { esc } from '../dom.js';

/** Палитры обложек: фон, основной и дополнительный цвет */
const PALETTES = [
  ['#1d2b4f', '#f2a541', '#f7e3b5'],
  ['#3a1020', '#e2483d', '#ffb199'],
  ['#2b1240', '#ff5c8a', '#ffd0dc'],
  ['#0f3b2e', '#4ccf7e', '#d6f5e0'],
  ['#14324a', '#3fb5e8', '#cdeefc'],
  ['#3b2a10', '#e8c547', '#fff1b8'],
];

const KNOWN = { 'counter-strike': 0, dota: 1, valorant: 2, 'fc ': 3, fifa: 3 };

function paletteFor(title) {
  const lower = `${title} `.toLowerCase();
  const known = Object.entries(KNOWN).find(([key]) => lower.includes(key));
  if (known) return PALETTES[known[1]];
  const hash = [...title].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return PALETTES[hash % PALETTES.length];
}

/** Узор обложки зависит от жанра игры */
function motif(genre, [, main, light]) {
  const g = genre.toLowerCase();
  if (g.includes('шутер')) {
    return `<g fill="none" stroke="${main}" stroke-width="6" opacity=".9">
        <circle cx="300" cy="110" r="70"/><circle cx="300" cy="110" r="38" stroke="${light}" stroke-width="3"/>
        <path d="M300 20v50M300 150v50M210 110h50M340 110h50"/></g>
      <path d="M-20 240 L140 -20 L170 -20 L10 240Z M40 240 L200 -20 L215 -20 L55 240Z" fill="${main}" opacity=".35"/>`;
  }
  if (g.includes('moba')) {
    return `<path d="M30 200 Q200 110 370 20" fill="none" stroke="${light}" stroke-width="10" opacity=".55"/>
      <path d="M30 200 L370 200 M30 20 L30 200" stroke="${main}" stroke-width="5" opacity=".6"/>
      <g fill="${main}">${[[70, 175], [140, 140], [210, 105], [280, 70], [340, 40]]
        .map(([x, y]) => `<polygon points="${x},${y - 16} ${x + 14},${y - 8} ${x + 14},${y + 8} ${x},${y + 16} ${x - 14},${y + 8} ${x - 14},${y - 8}"/>`).join('')}</g>`;
  }
  if (g.includes('спорт')) {
    return `<g fill="none" stroke="${light}" stroke-width="4" opacity=".7">
        <rect x="20" y="20" width="360" height="180"/><path d="M200 20v180"/><circle cx="200" cy="110" r="40"/>
        <rect x="20" y="65" width="55" height="90"/><rect x="325" y="65" width="55" height="90"/></g>
      <circle cx="255" cy="80" r="14" fill="${main}"/>`;
  }
  return `<g fill="${main}" opacity=".5">${Array.from({ length: 24 }, (_, i) =>
    `<rect x="${(i % 8) * 50 + 10}" y="${Math.floor(i / 8) * 70 + 15}" width="30" height="30" rx="4"/>`).join('')}</g>`;
}

/** Обложка игры или турнира */
export function gameArt({ title, genre = '' }, label = title) {
  const palette = paletteFor(title);
  const [bg, main] = palette;
  const size = Math.min(46, Math.floor(540 / Math.max(label.length, 1)));
  return `<svg class="art" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Обложка: ${esc(title)}">
    <rect width="400" height="220" fill="${bg}"/>
    ${motif(genre, palette)}
    <text x="18" y="205" font-family="Unbounded, sans-serif" font-weight="800" font-size="${size}" fill="${main}" opacity=".95">${esc(label)}</text>
  </svg>`;
}

/** Главная иллюстрация: турнирная сцена со зрителями, экраном и сеткой */
export function heroArt() {
  const crowd = Array.from({ length: 46 }, (_, i) => {
    const row = Math.floor(i / 23);
    const x = 18 + (i % 23) * 26 + (row ? 13 : 0);
    const y = 318 + row * 26;
    return `<circle cx="${x}" cy="${y}" r="9"/><rect x="${x - 12}" y="${y + 9}" width="24" height="18" rx="9"/>`;
  }).join('');

  const bracket = `
    <g stroke="#e7ecf5" stroke-width="3" fill="none" opacity=".9">
      <path d="M190 80h40v30h30 M190 140h40v-30 M190 170h40v30h30 M190 230h40v-30 M260 110v45h40 M260 200v-45"/>
      <path d="M410 80h-40v30h-30 M410 140h-40v-30 M410 170h-40v30h-30 M410 230h-40v-30 M340 110v45h-40 M340 200v-45"/>
    </g>
    <g fill="#f5b13d">${[80, 140, 170, 230].map((y) => `<rect x="150" y="${y - 9}" width="40" height="18" rx="3"/><rect x="410" y="${y - 9}" width="40" height="18" rx="3"/>`).join('')}</g>
    <circle cx="300" cy="155" r="20" fill="#f2c14e"/><path d="M291 150h18v6a9 9 0 0 1-18 0z" fill="#0d1321"/>`;

  return `<svg class="hero-art" viewBox="0 0 600 380" role="img" aria-label="Иллюстрация: турнирная сцена с экраном и зрителями">
    <rect width="600" height="380" fill="#0d1321"/>
    <path d="M60 0 L210 300 L250 300 L120 0Z" fill="#f5b13d" opacity=".16"/>
    <path d="M540 0 L390 300 L350 300 L480 0Z" fill="#f5b13d" opacity=".16"/>
    <rect x="120" y="40" width="360" height="230" rx="10" fill="#1c2740" stroke="#4cc3d9" stroke-width="4"/>
    ${bracket}
    <rect x="0" y="282" width="600" height="14" fill="#26334f"/>
    <g fill="#080c16">${crowd}</g>
    <g fill="#f2c14e">${[60, 200, 400, 540].map((x) => `<circle cx="${x}" cy="12" r="6"/>`).join('')}</g>
  </svg>`;
}

/** Иконки шагов «Как участвовать» */
export const stepIcons = {
  account: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="17" r="9" fill="none" stroke="currentColor" stroke-width="4"/><path d="M8 42c2-9 9-13 16-13s14 4 16 13" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>',
  apply: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="10" y="6" width="28" height="36" rx="4" fill="none" stroke="currentColor" stroke-width="4"/><path d="M17 24l5 5 9-10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trophy: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 6h20v12a10 10 0 0 1-20 0z M14 10H6c0 8 4 11 8 11 M34 10h8c0 8-4 11-8 11 M24 28v8 M15 42h18" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
