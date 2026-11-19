import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const src = readFileSync(resolve(root, 'data/prompt/v12-system.txt'), 'utf8');

const edits = [
  {
    name: 'book review: second order-history read',
    from: 'sessions held (from the entry fill in the order history; write unknown if it is not visible)',
    to: 'sessions held (from the entry fill in the order history; if the first read comes back empty, read the order history a second time with a wider range before writing unknown - one empty read is not evidence the entry levels are gone)',
  },
  {
    name: 'stage 3: three screening tests',
    from: 'to build at most 3 candidates from the eligible universe. For each candidate state: catalyst',
    to: 'to build at most 3 candidates from the eligible universe. Screen every name on three tests before it is researched; failing any one makes it a watchlist name, not a candidate, logged as such and passed over. (i) Factor and sector: it must add a factor and a sector the book does not already hold - state the book\'s current factors and the one the candidate adds, and treat a name that duplicates an existing holding by factor or sector (staples, energy, quality or low-beta, mega-cap beta and the like) as a duplicate, not a candidate. (ii) Dated catalyst: it must have an event with a timestamp that resolves inside the N sessions, and that event is what makes its target credible. (iii) Geometry: at the limit price the stop must sit between 1.0 and 1.5 x the 10-day average daily range from entry, the target at least 2.0 x that range and at least 1.5 x the stop distance away, so reward:risk is at least 1.5:1. Re-specify a name that fails (iii) once with a stop and target that satisfy it; if it still fails, it is a watchlist name. State reward:risk as a number on every candidate line. Then, for each candidate state: catalyst',
  },
  {
    name: 'stage 4: verify the same tests, no improvised vetoes',
    from: '(c) name what the trade duplicates in the existing book, by factor or sector; for a long option also (e)',
    to: '(c) name what the trade duplicates in the existing book, by factor or sector; (d) verify the three screening tests the researcher had to apply - factor distinctness, a dated catalyst inside the window, and a stated reward:risk of at least 1.5:1 built from a stop of 1.0 to 1.5 x and a target of at least 2.0 x the 10-day average daily range - and KILL if any of them fails; the veto is absolute, but you may not add a test the researcher had no way to apply; for a long option also (e)',
  },
];

let text = src;
for (const edit of edits) {
  const hits = text.split(edit.from).length - 1;
  if (hits !== 1) throw new Error(`"${edit.name}" matched ${hits} times, expected 1`);
  text = text.replace(edit.from, edit.to);
  console.log(`applied: ${edit.name} (+${edit.to.length - edit.from.length} chars)`);
}

const out = resolve(root, 'data/prompt/v13-system.txt');
writeFileSync(out, text);
console.log(`wrote ${out} (${src.length} -> ${text.length} chars)`);
