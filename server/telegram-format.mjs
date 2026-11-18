// Turn an agent's Markdown report into Telegram-safe HTML blocks and pack them
// into messages that stay under the Telegram size limit without cutting tags.

const TELEGRAM_LIMIT = 4096;
const SAFE_LIMIT = 3800;

export const escapeHtml = (text) =>
  String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const inline = (line) =>
  escapeHtml(line)
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

const isTable = (line) => /^\s*\|.*\|\s*$/.test(line);
const isHeading = (line) => /^\s{0,3}#{1,6}\s+/.test(line);
const isRule = (line) => /^\s*([-*_])\1{2,}\s*$/.test(line);

const bare = (text) => String(text ?? '').replace(/\*\*/g, '');

export function toBlocks(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^\s*```([\w-]*)\s*$/);
    if (fence) {
      const rows = [];
      i += 1;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        rows.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push({ type: 'pre', text: bare(rows.join('\n')) });
      continue;
    }
    if (isTable(line)) {
      const rows = [];
      while (i < lines.length && isTable(lines[i])) {
        rows.push(bare(lines[i].trim()));
        i += 1;
      }
      blocks.push({ type: 'pre', text: rows.join('\n') });
      continue;
    }
    if (line.trim() === '') {
      blocks.push({ type: 'gap' });
      i += 1;
      continue;
    }
    if (isRule(line)) {
      blocks.push({ type: 'text', text: '────────────' });
      i += 1;
      continue;
    }
    if (isHeading(line)) {
      const title = line.replace(/^\s{0,3}#{1,6}\s+/, '').replace(/\s*#+\s*$/, '');
      blocks.push({ type: 'text', text: `<b>${escapeHtml(title)}</b>` });
      i += 1;
      continue;
    }
    const bullet = line.match(/^(\s*)[-*]\s+(.*)$/);
    if (bullet) {
      blocks.push({ type: 'text', text: `${bullet[1]}• ${inline(bullet[2])}` });
      i += 1;
      continue;
    }
    blocks.push({ type: 'text', text: inline(line) });
    i += 1;
  }
  return blocks;
}

function packPre(text, limit) {
  const rows = text.split('\n');
  const out = [];
  let group = [];
  let size = 0;
  const flush = () => {
    if (!group.length) return;
    out.push(`<pre>${escapeHtml(group.join('\n'))}</pre>`);
    group = [];
    size = 0;
  };
  for (const row of rows) {
    const cost = row.length + 1;
    if (size + cost > limit - 11) flush();
    if (cost > limit - 11) {
      // A single absurdly long row: hard-split so it still fits.
      for (let start = 0; start < row.length; start += limit - 20) {
        out.push(`<pre>${escapeHtml(row.slice(start, start + limit - 20))}</pre>`);
      }
      continue;
    }
    group.push(row);
    size += cost;
  }
  flush();
  return out;
}

function splitText(text, limit) {
  const pieces = [];
  let rest = text;
  while (rest.length > limit) {
    const cut = rest.lastIndexOf(' ', limit);
    const end = cut > limit * 0.6 ? cut : limit;
    pieces.push(rest.slice(0, end));
    rest = rest.slice(end).trimStart();
  }
  if (rest) pieces.push(rest);
  return pieces;
}

export function packBlocks(blocks, limit = SAFE_LIMIT) {
  const chunks = [];
  let current = [];
  let size = 0;
  const flush = () => {
    if (!current.length) return;
    chunks.push(current.join('\n'));
    current = [];
    size = 0;
  };
  for (const block of blocks) {
    if (block.type === 'gap') {
      if (current.length) {
        current.push('');
        size += 1;
      }
      continue;
    }
    const rendered =
      block.type === 'pre'
        ? packPre(block.text, limit).map((part) => ({ part, cost: part.length + 1 }))
        : splitText(block.text, limit - 2).map((part) => ({ part, cost: part.length + 1 }));
    for (const piece of rendered) {
      if (size + piece.cost > limit) flush();
      current.push(piece.part);
      size += piece.cost;
    }
  }
  flush();
  return chunks;
}

export function renderMarkdown(text, limit = SAFE_LIMIT) {
  return packBlocks(toBlocks(text), Math.min(limit, TELEGRAM_LIMIT - 96));
}

export function formatEt(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/New_York',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)} ET`;
}

export function formatDuration(seconds) {
  const total = Math.round(Number(seconds) || 0);
  if (!total) return '';
  if (total < 60) return `${total}s`;
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? `${minutes}m ${rest}s` : `${minutes}m`;
}
