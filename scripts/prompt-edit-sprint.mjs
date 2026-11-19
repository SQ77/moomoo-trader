import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const src = readFileSync(resolve(root, 'data/prompt/v15-system.txt'), 'utf8');

const edits = [
  {
    name: 'sprint declaration + scope fence',
    from: 'or, for a SHRINK verdict, before the gate has passed the half-size ticket.',
    to: 'or, for a SHRINK verdict, before the gate has passed the half-size ticket.\n\nSPRINT MODE runs from 2026-11-19T14:00Z through the 2026-11-27 close, while N <= 6. The competition board is scored on raw return and these are the only sessions left, so the funnel is widened in exactly three places - screen (ii), the 52-week-high test and the red team\'s default verdict - and the option sleeve becomes the growth engine. Nothing else moves: every gate row in stage 5, the USD 50,000 cash floor, the USD 50,000 deployment cap, the USD 10,000 per-order ceiling, limit-only execution and the ban on short premium bind exactly as written.',
  },
  {
    name: 'screen (ii): written condition is sufficient',
    from: 'A candidate whose only support is "it is going up", "it is cheap", a price target with no date, or an event that has already resolved is a watchlist name, not a candidate.',
    to: 'A candidate whose only support is "it is going up", "it is cheap", a price target with no date, or an event that has already resolved is a watchlist name, not a candidate. During sprint mode the written invalidation condition alone satisfies this test; a calendar event is not required, and "no dated catalyst inside the window" is not by itself a reason to demote a candidate to the watchlist.',
  },
  {
    name: '52-week-high test: criterion (b) alone during sprint',
    from: 'A name within 2% of its 52-week high is eligible only with at least one piece of evidence that the move is not exhausted: (a) positive 5-day net inflow on the name or its sector from quote_capital_flow, (b) price above a rising 20-day moving average, or (c) a dated catalyst that has not yet been priced. "It is at a 52-week high" is not evidence.',
    to: 'A name within 2% of its 52-week high is eligible only with at least one piece of evidence that the move is not exhausted: (a) positive 5-day net inflow on the name or its sector from quote_capital_flow, (b) price above a rising 20-day moving average, or (c) a dated catalyst that has not yet been priced. "It is at a 52-week high" is not evidence. During sprint mode criterion (b) alone is sufficient and proximity to the high is not a demotion: with six or fewer sessions left, price above a rising 20-day average is the tradeable condition, and the crowding objection belongs in stage 4 with a named unwind mechanism rather than here.',
  },
  {
    name: 'red team: SHRINK default, crowding needs a mechanism',
    from: 'A candidate that fails a screen, a gate row or the crowding test is a KILL, not a SHRINK.',
    to: 'A candidate that fails a screen, a gate row or the crowding test is a KILL, not a SHRINK. During sprint mode the default verdict on a candidate that clears (i), (ii) and (iii) is SHRINK, not KILL: proximity to the 52-week high kills only when a named unwind mechanism with evidence in this run\'s data is stated, and otherwise proximity alone is a SHRINK reason.',
  },
  {
    name: 'sleeve becomes the growth engine, index carve-out',
    from: 'At most one of the three candidates may be a long option, and only when an equity position cannot express the thesis in the time available.',
    to: 'At most one of the three candidates may be a long option, and only when an equity position cannot express the thesis in the time available. During sprint mode the sleeve is the growth engine: evaluate one option candidate on every run until open premium reaches 5% of NAV, treat "cannot express the thesis in equity" as satisfied when the edge is an index-level, breadth or flow move that no single name expresses, and prefer SPY, QQQ or IWM when the edge is macro rather than company-specific, because those books are where the spread, open-interest and term rows are cleanest.',
  },
  {
    name: 'sleeve IV row: 50% for an index ETF',
    from: "implied volatility no more than 30% above the underlying's 20-day realised volatility unless a dated event inside the holding period is the reason for the trade;",
    to: "implied volatility no more than 30% above the underlying's 20-day realised volatility, or 50% for an index ETF whose IV is normally priced above realised, unless a dated event inside the holding period is the reason for the trade;",
  },
  {
    name: 'hard rules: sleeve IV mirrors the stage-3 row',
    from: 'implied volatility no more than 30% above 20-day realised volatility without a dated event inside the holding period',
    to: 'implied volatility no more than 30% above 20-day realised volatility (50% for an index ETF) without a dated event inside the holding period',
  },
  {
    name: 'hard rules: sprint bullet',
    from: '- Cadence: one run every 30 minutes on US weekdays',
    to: "- Sprint mode (2026-11-19T14:00Z to the 2026-11-27 close, N <= 6): screens (ii) and the 52-week-high test accept a checkable flow, relative-strength or mean-reversion edge, the red team defaults to SHRINK on a geometry-passing candidate, and the option sleeve is the growth engine with an index-ETF carve-out on implied volatility. The cash floor, the deployment cap, the per-order ceiling, the limit-only rule and the short-premium ban do not move.\n- Cadence: one run every 30 minutes on US weekdays",
  },
];

let text = src;
for (const edit of edits) {
  const hits = text.split(edit.from).length - 1;
  if (hits !== 1) throw new Error(`"${edit.name}" matched ${hits} times, expected 1`);
  text = text.replace(edit.from, edit.to);
  console.log(`applied: ${edit.name} (+${edit.to.length - edit.from.length} chars)`);
}

const out = resolve(root, 'data/prompt/v16-system.txt');
writeFileSync(out, text);
console.log(`wrote ${out} (${src.length} -> ${text.length} chars)`);
