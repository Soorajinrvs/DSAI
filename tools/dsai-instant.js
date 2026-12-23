'use strict';
/* Instant answers (web v51): exact arithmetic, percentages, unit
   conversions and date/time questions answered deterministically by
   the harness — no model call, no network, no RAM. On a modest PC
   the smallest rung still gets these exactly right, instantly.
   Pure functions; a request only matches when the WHOLE message is
   one of these shapes, so normal chat is never hijacked. */

function formatNumber(n) {
  if (!Number.isFinite(n)) return String(n);
  const rounded = Math.round(n * 1e10) / 1e10;
  return rounded.toLocaleString('en-AU', { maximumFractionDigits: 10 });
}

/* Safe arithmetic: recursive descent over numbers, + - * / % ^,
   parentheses, sqrt(...). No eval, bounded length and magnitude. */
function evaluateExpression(expr) {
  const src = String(expr || '').replace(/,/g, '').replace(/×/g, '*')
    .replace(/÷/g, '/').replace(/\bx\b/gi, '*').trim();
  if (!src || src.length > 120 || !/^[\d\s.+\-*/%^()a-z]+$/i.test(src)) return null;
  if (!/\d/.test(src) || !/[+\-*/%^]/.test(src.replace(/^-/, ''))) return null;
  let pos = 0;
  const peek = () => src[pos];
  const skip = () => { while (src[pos] === ' ') pos++; };
  function parseExpr() {
    let value = parseTerm();
    for (;;) {
      skip();
      if (peek() === '+') { pos++; value += parseTerm(); }
      else if (peek() === '-') { pos++; value -= parseTerm(); }
      else return value;
    }
  }
  function parseTerm() {
    let value = parseFactor();
    for (;;) {
      skip();
      if (peek() === '*') { pos++; value *= parseFactor(); }
      else if (peek() === '/') {
        pos++;
        const divisor = parseFactor();
        if (divisor === 0) throw new Error('divide-by-zero');
        value /= divisor;
      } else if (peek() === '%') {
        pos++;
        const divisor = parseFactor();
        if (divisor === 0) throw new Error('divide-by-zero');
        value %= divisor;
      } else return value;
    }
  }
  function parseFactor() {
    let value = parseUnary();
    skip();
    if (peek() === '^') {
      pos++;
      const exponent = parseFactor();
      if (Math.abs(exponent) > 64) throw new Error('too-large');
      value = Math.pow(value, exponent);
    }
    return value;
  }
  function parseUnary() {
    skip();
    if (peek() === '-') { pos++; return -parseUnary(); }
    if (peek() === '+') { pos++; return parseUnary(); }
    return parseAtom();
  }
  function parseAtom() {
    skip();
    if (src.slice(pos, pos + 4).toLowerCase() === 'sqrt') {
      pos += 4;
      const inner = parseAtom();
      if (inner < 0) throw new Error('sqrt-negative');
      return Math.sqrt(inner);
    }
    if (peek() === '(') {
      pos++;
      const value = parseExpr();
      skip();
      if (peek() !== ')') throw new Error('unbalanced');
      pos++;
      return value;
    }
    const match = src.slice(pos).match(/^\d+(?:\.\d+)?/);
    if (!match) throw new Error('expected-number');
    pos += match[0].length;
    return Number(match[0]);
  }
  try {
    const value = parseExpr();
    skip();
    if (pos !== src.length || !Number.isFinite(value) ||
        Math.abs(value) > 1e15) return null;
    return value;
  } catch { return null; }
}

const UNITS = {
  // name -> [canonical, factor to base]
  km: ['km', 1000], kilometre: ['km', 1000], kilometres: ['km', 1000],
  kilometer: ['km', 1000], kilometers: ['km', 1000],
  mile: ['miles', 1609.344], miles: ['miles', 1609.344], mi: ['miles', 1609.344],
  m: ['m', 1], metre: ['m', 1], metres: ['m', 1], meter: ['m', 1], meters: ['m', 1],
  cm: ['cm', 0.01], mm: ['mm', 0.001],
  foot: ['feet', 0.3048], feet: ['feet', 0.3048], ft: ['feet', 0.3048],
  inch: ['inches', 0.0254], inches: ['inches', 0.0254], in: ['inches', 0.0254],
  yard: ['yards', 0.9144], yards: ['yards', 0.9144],
  kg: ['kg', 1], kilogram: ['kg', 1], kilograms: ['kg', 1],
  g: ['g', 0.001], gram: ['g', 0.001], grams: ['g', 0.001],
  lb: ['lb', 0.45359237], lbs: ['lb', 0.45359237],
  pound: ['lb', 0.45359237], pounds: ['lb', 0.45359237],
  oz: ['oz', 0.028349523125], ounce: ['oz', 0.028349523125], ounces: ['oz', 0.028349523125],
  tonne: ['tonnes', 1000], tonnes: ['tonnes', 1000], ton: ['tonnes', 1000], tons: ['tonnes', 1000],
  litre: ['litres', 1], litres: ['litres', 1], liter: ['litres', 1],
  liters: ['litres', 1], l: ['litres', 1],
  ml: ['ml', 0.001], gallon: ['gallons', 3.785411784], gallons: ['gallons', 3.785411784],
  second: ['seconds', 1], seconds: ['seconds', 1], sec: ['seconds', 1],
  minute: ['minutes', 60], minutes: ['minutes', 60], min: ['minutes', 60], mins: ['minutes', 60],
  hour: ['hours', 3600], hours: ['hours', 3600], hr: ['hours', 3600], hrs: ['hours', 3600],
  day: ['days', 86400], days: ['days', 86400],
  week: ['weeks', 604800], weeks: ['weeks', 604800]
};
const UNIT_GROUPS = [
  ['km', 'miles', 'm', 'cm', 'mm', 'feet', 'inches', 'yards'],
  ['kg', 'g', 'lb', 'oz', 'tonnes'],
  ['litres', 'ml', 'gallons'],
  ['seconds', 'minutes', 'hours', 'days', 'weeks']
];
function convertUnit(value, fromRaw, toRaw) {
  const from = UNITS[String(fromRaw).toLowerCase()];
  const to = UNITS[String(toRaw).toLowerCase()];
  if (!from || !to) return null;
  const group = UNIT_GROUPS.find((g) => g.includes(from[0]) && g.includes(to[0]));
  if (!group) return null;
  return { value: (value * from[1]) / to[1], from: from[0], to: to[0] };
}

function parseDate(text) {
  const t = String(text).trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  m = t.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/); // AU: d/m/yyyy
  if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  const named = Date.parse(t + ' UTC');
  if (!Number.isNaN(named) && /\d{4}/.test(t)) {
    const d = new Date(named);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }
  return null;
}
const DAY_MS = 86400000;
function formatDate(d) {
  return d.toLocaleDateString('en-AU', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    timeZone: 'UTC'
  });
}

/* Returns { kind, answer } or null. `now` injectable for tests. */
function instantAnswer(text, now = new Date()) {
  const raw = String(text || '').trim();
  if (!raw || raw.length > 160) return null;
  const t = raw.replace(/[?.!]+$/, '').trim();
  const lower = t.toLowerCase();
  const suffix = '\n\n(Worked out instantly on this computer — no model needed.)';
  const done = (kind, answer) => ({ kind, answer: answer + suffix });

  // Date / time
  if (/^(what(?:'s| is)? (?:the )?(?:time|date|day)(?: is it| today)?|what day is it(?: today)?|what day is today|today'?s date)$/.test(lower)) {
    const dateText = now.toLocaleDateString('en-AU', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    const timeText = now.toLocaleTimeString('en-AU', {
      hour: 'numeric', minute: '2-digit'
    });
    return done('datetime', `It's ${timeText} on ${dateText} (this computer's clock).`);
  }
  let m = lower.match(/^what day (?:is|falls on) (.+)$/);
  if (m) {
    const d = parseDate(m[1]);
    if (d) return done('date', `${formatDate(d)}.`);
  }
  m = lower.match(/^how many days (?:until|to|before) (.+)$/);
  if (m) {
    const d = parseDate(m[1]);
    if (d) {
      const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      const days = Math.round((d.getTime() - today) / DAY_MS);
      const when = days === 0 ? 'is today' : days === 1 ? 'is tomorrow'
        : days > 1 ? `is in ${formatNumber(days)} days`
        : `was ${formatNumber(-days)} days ago`;
      return done('date', `${formatDate(d)} ${when}.`);
    }
  }
  m = lower.match(/^how many days between (.+?) and (.+)$/);
  if (m) {
    const a = parseDate(m[1]);
    const b = parseDate(m[2]);
    if (a && b) {
      const days = Math.abs(Math.round((b - a) / DAY_MS));
      return done('date', `There are ${formatNumber(days)} days between ${formatDate(a)} and ${formatDate(b)}.`);
    }
  }
  m = lower.match(/^what(?:'s| is) the date in (\d{1,5}) days?$/);
  if (m) {
    const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) + (+m[1]) * DAY_MS);
    return done('date', `In ${formatNumber(+m[1])} days it will be ${formatDate(d)}.`);
  }

  // Percentages and money splits
  m = lower.match(/^(?:what(?:'s| is) )?(\d+(?:\.\d+)?)\s*%\s*of\s*\$?([\d,]+(?:\.\d+)?)$/);
  if (m) {
    const value = (+m[1] * Number(m[2].replace(/,/g, ''))) / 100;
    return done('percent', `${formatNumber(+m[1])}% of ${formatNumber(Number(m[2].replace(/,/g, '')))} is **${formatNumber(value)}**.`);
  }
  m = lower.match(/^what percent(?:age)? is \$?([\d,]+(?:\.\d+)?) of \$?([\d,]+(?:\.\d+)?)$/);
  if (m) {
    const whole = Number(m[2].replace(/,/g, ''));
    if (whole !== 0) {
      const value = (Number(m[1].replace(/,/g, '')) / whole) * 100;
      return done('percent', `${formatNumber(Number(m[1].replace(/,/g, '')))} is **${formatNumber(value)}%** of ${formatNumber(whole)}.`);
    }
  }
  m = lower.match(/^(?:add )?(\d+(?:\.\d+)?)\s*%\s*(?:tip|tax|gst)?\s*(?:on|to)\s*\$?([\d,]+(?:\.\d+)?)(?:\s+split\s+(?:between\s+)?(\d{1,3})(?:\s+people)?)?$/);
  if (m) {
    const base = Number(m[2].replace(/,/g, ''));
    const extra = (base * +m[1]) / 100;
    const total = base + extra;
    let answer = `${formatNumber(+m[1])}% of $${formatNumber(base)} is $${formatNumber(extra)}, so the total is **$${formatNumber(total)}**.`;
    if (m[3] && +m[3] > 0) {
      answer += ` Split ${m[3]} ways that's **$${formatNumber(total / +m[3])} each**.`;
    }
    return done('percent', answer);
  }
  m = lower.match(/^split \$?([\d,]+(?:\.\d+)?) (?:between|among|by) (\d{1,3})(?:\s+people)?$/);
  if (m && +m[2] > 0) {
    const total = Number(m[1].replace(/,/g, ''));
    return done('percent', `$${formatNumber(total)} split ${m[2]} ways is **$${formatNumber(total / +m[2])} each**.`);
  }
  m = lower.match(/^(half|double|twice|triple) (?:of )?\$?([\d,]+(?:\.\d+)?)$/);
  if (m) {
    const base = Number(m[2].replace(/,/g, ''));
    const factor = { half: 0.5, double: 2, twice: 2, triple: 3 }[m[1]];
    return done('arithmetic', `${m[1][0].toUpperCase() + m[1].slice(1)} of ${formatNumber(base)} is **${formatNumber(base * factor)}**.`);
  }

  // Temperature + unit conversion
  m = lower.match(/^(?:convert )?(-?\d+(?:\.\d+)?)\s*(?:°\s*)?([cf])(?:elsius|ahrenheit)? (?:to|in) (?:°\s*)?([cf])(?:elsius|ahrenheit)?$/);
  if (m && m[2] !== m[3]) {
    const value = +m[1];
    const converted = m[2] === 'c' ? (value * 9) / 5 + 32 : ((value - 32) * 5) / 9;
    return done('conversion', `${formatNumber(value)}°${m[2].toUpperCase()} is **${formatNumber(converted)}°${m[3].toUpperCase()}**.`);
  }
  m = lower.match(/^(?:convert )?([\d,]+(?:\.\d+)?)\s*([a-z]+) (?:to|in) ([a-z]+)$/) ||
      lower.match(/^how many ([a-z]+) (?:are )?(?:in|is) ([\d,]+(?:\.\d+)?)\s*([a-z]+)$/);
  if (m) {
    const swapped = /^how many/.test(lower);
    const value = Number((swapped ? m[2] : m[1]).replace(/,/g, ''));
    const result = swapped
      ? convertUnit(value, m[3], m[1])
      : convertUnit(value, m[2], m[3]);
    if (result) {
      return done('conversion',
        `${formatNumber(value)} ${result.from} is **${formatNumber(result.value)} ${result.to}**.`);
    }
  }

  // Plain arithmetic, optionally phrased
  const exprMatch = lower.match(
    /^(?:what(?:'s| is)|calculate|compute|work out|solve)?\s*((?:sqrt\s*)?[\d(][\d\s.+\-*/%^()x×÷a-z]*)$/);
  if (exprMatch) {
    const value = evaluateExpression(exprMatch[1]);
    if (value !== null) {
      const pretty = exprMatch[1].replace(/\s+/g, ' ').trim()
        .replace(/\*/g, '×').replace(/\//g, '÷');
      return done('arithmetic', `${pretty} = **${formatNumber(value)}**.`);
    }
  }
  return null;
}

module.exports = { instantAnswer, evaluateExpression, convertUnit, formatNumber };
