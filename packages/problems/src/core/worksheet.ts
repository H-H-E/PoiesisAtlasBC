import { formatAnswer } from './validate';
import type { MathNode, Problem } from './types';
export const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
function mathml(n: MathNode): string {
  if (n.type === 'text') return `<mtext>${escapeHtml(n.value)}</mtext>`;
  if (n.type === 'call') return `<mrow><mi>${escapeHtml(n.fn)}</mi><mo>(</mo>${n.args.map(mathml).join('<mo>,</mo>')}<mo>)</mo></mrow>`;
  if (n.type === 'number') { const [a,b] = n.value.split('/'); return b ? `<mfrac><mn>${escapeHtml(a)}</mn><mn>${escapeHtml(b)}</mn></mfrac>` : `<mn>${escapeHtml(a)}</mn>`; }
  if (n.type === 'symbol') return `<mi>${escapeHtml(n.name)}</mi>`;
  if (n.type === 'matrix') return `<mrow><mo>[</mo><mtable>${n.rows.map(r => `<mtr>${r.map(c => `<mtd>${mathml(c)}</mtd>`).join('')}</mtr>`).join('')}</mtable><mo>]</mo></mrow>`;
  if (n.type === 'list') return `<mrow>${n.items.map(mathml).join('<mo>,</mo>')}</mrow>`;
  if (n.operator === '/' && n.args.length === 2) return `<mfrac>${n.args.map(mathml).join('')}</mfrac>`;
  if (n.operator === '^' && n.args.length === 2) return `<msup>${n.args.map(mathml).join('')}</msup>`;
  return `<mrow><mo>(</mo>${n.args.map(mathml).join(`<mo>${escapeHtml(n.operator === '*' ? '×' : n.operator)}</mo>`)}<mo>)</mo></mrow>`;
}
export interface WorksheetOptions { title?: string; includeAnswers?: boolean; renderMath?: (latex: string) => string }
export function exportWorksheet(problems: Problem[], options: WorksheetOptions = {}): string {
  const title = options.title ?? 'Math practice';
  const render = (p: Problem) => options.renderMath ? options.renderMath(p.latex) : `<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">${mathml(p.expression)}</math>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title><style>body{font:16px/1.6 system-ui,sans-serif;color:#17212c;max-width:900px;margin:40px auto;padding:0 24px}h1{letter-spacing:-.04em}header{border-bottom:1px solid #bbb;margin-bottom:24px}ol{padding-left:28px}li{break-inside:avoid;margin:0 0 24px;padding:12px 10px;min-height:130px}math{font-size:22px;margin:15px 0;text-align:left}small{color:#52606d}.answers{break-before:page}.answers li{min-height:0;margin:0;padding:8px}button{padding:10px 18px;border:1px solid #bbb;border-radius:8px;background:white}pre{white-space:pre-wrap}.katex{font-size:1.2em}@media print{button{display:none}body{margin:0;max-width:none}@page{margin:16mm}}</style></head><body><button onclick="window.print()">Print worksheet</button><header><h1>${escapeHtml(title)}</h1><p>Name __________________________ &nbsp; Date ____________</p><small>${problems.length} problems · Generated with Poiesis Problems</small></header><ol>${problems.map(p => `<li><p>${escapeHtml(p.statement)}</p>${render(p)}<small>${escapeHtml(p.answerFormat)}</small></li>`).join('')}</ol>${options.includeAnswers ? `<section class="answers"><h2>Answer key</h2><ol>${problems.map(p => `<li><strong>${escapeHtml(formatAnswer(p.answer))}</strong><br><small>${escapeHtml(p.skill)} · Seed ${escapeHtml(String(p.seed))}</small></li>`).join('')}</ol></section>` : ''}</body></html>`;
}
