/**
 * README badge: a small stock tab printed with the label's score.
 * Text widths are estimated for Verdana/DejaVu at 11px, the same approach the
 * shields.io badges use, because SVGs embedded in READMEs cannot load web fonts.
 */

const WIDTHS: Record<string, number> = {
  ' ': 3.9, '.': 3.9, ',': 3.9, '/': 4.6, '·': 3.9, '(': 4.5, ')': 4.5, '-': 4.5, '–': 6.1,
  '0': 7, '1': 7, '2': 7, '3': 7, '4': 7, '5': 7, '6': 7, '7': 7, '8': 7, '9': 7,
  i: 3, l: 3, j: 3.4, f: 3.9, t: 4.4, r: 4.7, I: 4.6, m: 10.7, w: 9, M: 9.6, W: 11.2, '₂': 4.5,
};

function textWidth(s: string): number {
  let w = 0;
  for (const ch of s) {
    if (ch in WIDTHS) w += WIDTHS[ch];
    else if (/[A-Z]/.test(ch)) w += 7.6;
    else w += 6.6;
  }
  return w;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function badgeSvg(opts: { value: string; unit: string; per: string; title: string }): string {
  const left = 'SCI';
  const right = `${opts.value} ${opts.unit} CO₂e / ${opts.per}`;
  const pad = 8;
  const rivet = 12;
  const lw = Math.round(rivet + textWidth(left) + pad * 2);
  const rw = Math.round(textWidth(right) + pad * 2);
  const w = lw + rw;
  const h = 22;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`SCI: ${right}`)}">
<title>${esc(opts.title)}</title>
<clipPath id="r"><rect width="${w}" height="${h}" rx="3"/></clipPath>
<g clip-path="url(#r)">
<rect width="${lw}" height="${h}" fill="#233490"/>
<rect x="${lw}" width="${rw}" height="${h}" fill="#e6cf2e"/>
<rect x="${lw}" width="1" height="${h}" fill="#16181d" opacity=".25"/>
</g>
<circle cx="9" cy="11" r="3.2" fill="#9aa0a8" stroke="#3a3f46" stroke-width="1"/>
<g font-family="Verdana,DejaVu Sans,Geneva,sans-serif" font-size="11" text-rendering="geometricPrecision">
<text x="${rivet + pad + textWidth(left) / 2 + 2}" y="15" fill="#ffffff" font-weight="bold" text-anchor="middle">${left}</text>
<text x="${lw + rw / 2}" y="15" fill="#16181d" text-anchor="middle">${esc(right)}</text>
</g>
</svg>`;
}

export function errorBadgeSvg(message: string): string {
  return badgeSvg({ value: '?', unit: '', per: message, title: `Grammage: ${message}` }).replace('#e6cf2e', '#c9d4d8');
}
