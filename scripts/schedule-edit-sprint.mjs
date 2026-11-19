import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const src = readFileSync(resolve(root, 'data/prompt/schedule-instruction-v13.txt'), 'utf8');

const edits = [
  {
    name: '52-week veto becomes a red-team call',
    from: 'A name within 2% of its 52-week high needs evidence the move is not exhausted - positive 5-day flow, price above a rising 20-day average, or an unpriced dated catalyst - or it is vetoed.',
    to: 'A name within 2% of its 52-week high needs evidence the move is not exhausted - positive 5-day flow, price above a rising 20-day average, or an unpriced dated catalyst - or it is vetoed; in sprint mode a rising 20-day average with price above it is enough on its own, and proximity to the high is a red-team call that needs a named unwind mechanism before it kills.',
  },
  {
    name: 'expiring edge accepts a checkable condition',
    from: 'an expiring edge named and dated, and geometry',
    to: 'an expiring edge (in sprint mode a written, checkable invalidation condition is enough and no calendar event is required), and geometry',
  },
  {
    name: 'SHRINK is the sprint default',
    from: 'a candidate that fails a screen, a gate row or the crowding test is a KILL, not a SHRINK.',
    to: 'a candidate that fails a screen, a gate row or the crowding test is a KILL, not a SHRINK; in sprint mode the default on a candidate that clears all three screens is SHRINK, and proximity to the 52-week high alone is a SHRINK reason.',
  },
  {
    name: 'sprint paragraph: sleeve as growth engine',
    from: "Never fabricate data - say 'no data' if a tool returns nothing.",
    to: "Never fabricate data - say 'no data' if a tool returns nothing.\n\nSPRINT MODE (2026-11-19T14:00Z to the 2026-11-27 close, N <= 6): the board is scored on raw return and these are the last sessions, so the three widenings above are live and the option sleeve becomes the growth engine - evaluate one option candidate on every run until open premium reaches 5% of NAV, treat an index-level, breadth or flow edge as one no single name expresses, prefer SPY, QQQ or IWM for macro theses, and allow implied volatility up to 50% over 20-day realised for an index ETF. The cash floor, the MV cap, the USD 10,000 per-order ceiling, limit-only execution, the sleeve's other caps and the short-premium ban do not move.",
  },
];

let text = src;
for (const edit of edits) {
  const hits = text.split(edit.from).length - 1;
  if (hits !== 1) throw new Error(`"${edit.name}" matched ${hits} times, expected 1`);
  text = text.replace(edit.from, edit.to);
  console.log(`applied: ${edit.name} (+${edit.to.length - edit.from.length} chars)`);
}

const out = resolve(root, 'data/prompt/schedule-instruction-v14.txt');
writeFileSync(out, text);
console.log(`wrote ${out} (${src.length} -> ${text.length} chars)`);
