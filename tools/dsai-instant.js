'use strict';

const crypto = require('node:crypto');
/* Instant answers (web v51): exact arithmetic, percentages, unit
   conversions and date/time questions answered deterministically by
   the harness — no model call, no network, no RAM. On a modest PC
   the smallest rung still gets these exactly right, instantly.
   Pure functions; a request only matches when the WHOLE message is
   one of these shapes, so normal chat is never hijacked. */

function formatNumber(n) {
  if (!Number.isFinite(n)) return String(n);
  /* Human precision, not float precision: "62.1371 miles", never
     "62.1371192237 miles". Large values keep cents; tiny values
     keep significant figures so small conversions stay truthful. */
  const abs = Math.abs(n);
  let rounded;
  if (abs >= 1000) rounded = Math.round(n * 100) / 100;
  else if (abs >= 1 || abs === 0) rounded = Math.round(n * 10000) / 10000;
  else rounded = Number(n.toPrecision(6));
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

function validUtcDate(year, month, day) {
  const d = new Date(Date.UTC(year, month - 1, day));
  // Round-trip check: 31/02 must not silently become 3 March.
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day ? d : null;
}

function parseDate(text) {
  const t = String(text).trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return validUtcDate(+m[1], +m[2], +m[3]);
  m = t.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/); // AU: d/m/yyyy
  if (m) return validUtcDate(+m[3], +m[2], +m[1]);
  const named = Date.parse(t + ' UTC');
  if (!Number.isNaN(named) && /\d{4}/.test(t)) {
    const d = new Date(named);
    const dayMatch = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/);
    if (dayMatch && Number(dayMatch[1]) !== d.getUTCDate()) return null;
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

  // Extra repayment (v187): rough interest saved
  let extraMatch = lower.match(/^extra\s+\$?([\d,]+(?:\.\d{1,2})?)\s+(?:per|a)\s+month\s+on\s+\$?([\d,]+(?:\.\d{1,2})?)\s+at\s+([\d.]+)%\s+for\s+(\d+)\s+years?$/);
  if (extraMatch) {
    const extra = Number(extraMatch[1].replace(/,/g, ''));
    const principal = Number(extraMatch[2].replace(/,/g, ''));
    const rate = Number(extraMatch[3]) / 100 / 12;
    const months = Number(extraMatch[4]) * 12;
    const payment = principal * rate / (1 - Math.pow(1 + rate, -months));
    let balance = principal;
    let paidMonths = 0;
    while (balance > 0 && paidMonths < months) {
      balance = balance * (1 + rate) - (payment + extra);
      paidMonths += 1;
    }
    const savedMonths = months - paidMonths;
    return done('extra-repayment',
      `Paying an extra $${extra.toFixed(2)}/month on $${principal.toLocaleString('en-AU')} at ${extraMatch[3]}% ` +
      `clears it about **${savedMonths} months sooner** (rough estimate, fixed rate, no fees).`);
  }

  // Savings projection (v186)
  let saveMatch = lower.match(/^save\s+\$?([\d,]+(?:\.\d{1,2})?)\s+(?:per|a)\s+(week|month)\s+for\s+(\d+)\s+(weeks?|months?|years?)$/);
  if (saveMatch) {
    const amount = Number(saveMatch[1].replace(/,/g, ''));
    const per = saveMatch[2];
    const count = Number(saveMatch[3]);
    const unit = saveMatch[4];
    const periodsPerYear = per === 'week' ? 52 : 12;
    const years = unit.startsWith('week') ? count / 52
      : unit.startsWith('month') ? count / 12 : count;
    const total = amount * periodsPerYear * years;
    return done('savings-projection',
      `Saving $${amount.toFixed(2)} per ${per} for ${count} ${unit} adds up to **$${total.toFixed(2)}** (before interest).`);
  }

  // Bill split + tip (v103)
  let billMatch = lower.match(/^split\s+\$?([\d,]+(?:\.\d{1,2})?)\s+(?:between|among|by)\s+(\d+)\s*(?:people|ways|persons)?$/);
  if (billMatch) {
    const total = Number(billMatch[1].replace(/,/g, ''));
    const people = Number(billMatch[2]);
    if (people > 0) {
      const each = total / people;
      return done('bill-split',
        `Splitting **$${total.toFixed(2)}** between ${people} people is **$${each.toFixed(2).replace(/\.00$/, '')} each**.`);
    }
  }
  billMatch = lower.match(/^(\d+(?:\.\d+)?)%\s+tip\s+on\s+\$?([\d,]+(?:\.\d{1,2})?)$/);
  if (billMatch) {
    const rate = Number(billMatch[1]);
    const total = Number(billMatch[2].replace(/,/g, ''));
    const tip = total * rate / 100;
    return done('tip',
      `A ${rate}% tip on $${total.toFixed(2)} is **$${tip.toFixed(2)}** (total $${(total + tip).toFixed(2)}).`);
  }

  // Date maths (v101)
  let dateMatch = lower.match(/^days between\s+(\d{1,2}[/-]\d{1,2}[/-]\d{4}|\d{4}-\d{1,2}-\d{1,2})\s+and\s+(\d{1,2}[/-]\d{1,2}[/-]\d{4}|\d{4}-\d{1,2}-\d{1,2})$/);
  if (dateMatch) {
    const a = parseDate(dateMatch[1]);
    const b = parseDate(dateMatch[2]);
    if (!a || !b) return done('date-maths', 'One of those dates does not exist — check the day and month.');
    const days = Math.abs(Math.round((b - a) / 86400000));
    return done('date-maths', `There are **${days} days** between ${dateMatch[1]} and ${dateMatch[2]}.`);
  }
  dateMatch = lower.match(/^what day (?:of the week )?is\s+(\d{1,2}[/-]\d{1,2}[/-]\d{4}|\d{4}-\d{1,2}-\d{1,2})$/);
  if (dateMatch) {
    const date = parseDate(dateMatch[1]);
    if (!date) return done('date-maths', `**${dateMatch[1]} does not exist** — check the day and month.`);
    return done('date-maths', `**${formatDate(date)}**.`);
  }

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
    if (!d && /\d/.test(m[1]) && !/christmas|new year|boxing/.test(m[1])) {
      return done('date', `**${m[1]} does not look like a real date** — try a form like 25/12/2026.`);
    }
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

  // Money + life maths (web v64): exact, assumptions stated.
  const moneyText = (value) => value.toLocaleString('en-AU', {
    minimumFractionDigits: 2, maximumFractionDigits: 2
  });
  const money = (raw) => {
    const match = String(raw).match(/^\$?([\d,]+(?:\.\d+)?)([km])?$/);
    if (!match) return null;
    const value = Number(match[1].replace(/,/g, ''));
    return match[2] === 'k' ? value * 1000 : match[2] === 'm' ? value * 1000000 : value;
  };
  m = lower.match(/^(?:loan|mortgage)(?: payment)?(?: on| of)?\s+(\$?[\d,]+(?:\.\d+)?[km]?)\s+at\s+(\d+(?:\.\d+)?)\s*%\s+(?:for|over)\s+(\d+(?:\.\d+)?)\s*years?$/);
  if (m) {
    const principal = money(m[1]);
    const annualRate = +m[2] / 100;
    const payments = Math.round(+m[3] * 12);
    if (principal > 0 && payments > 0) {
      const monthlyRate = annualRate / 12;
      const payment = monthlyRate === 0
        ? principal / payments
        : (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -payments));
      const totalInterest = payment * payments - principal;
      return done('loan',
        `A $${formatNumber(principal)} loan at ${formatNumber(+m[2])}% over ${formatNumber(+m[3])} years ` +
        `is about **$${moneyText(payment)} a month** (total interest about $${moneyText(totalInterest)}). ` +
        'Assumes monthly repayments and a fixed rate; fees not included.');
    }
  }
  m = lower.match(/^(?:invest(?:ment)?|save|savings|compound interest on)?\s*(\$?[\d,]+(?:\.\d+)?[km]?)\s+at\s+(\d+(?:\.\d+)?)\s*%(?:\s+interest)?\s+for\s+(\d+(?:\.\d+)?)\s*years?$/);
  if (m) {
    const principal = money(m[1]);
    const rate = +m[2] / 100;
    const years = +m[3];
    if (principal > 0 && years > 0) {
      const future = principal * Math.pow(1 + rate, years);
      return done('compound',
        `$${formatNumber(principal)} at ${formatNumber(+m[2])}% for ${formatNumber(years)} years grows to ` +
        `**$${moneyText(future)}** (interest $${moneyText(future - principal)}), ` +
        'assuming annual compounding and no extra deposits, fees, or tax.');
    }
  }
  m = lower.match(/^\$?([\d,]+(?:\.\d+)?)\s*(?:an?|per)\s*hour\s+(?:annual|yearly|a year|per year)(?:\s+salary)?$/) ||
      lower.match(/^(?:annual|yearly) salary (?:for|at) \$?([\d,]+(?:\.\d+)?)\s*(?:an?|per)\s*hour$/);
  if (m) {
    const hourly = Number(m[1].replace(/,/g, ''));
    return done('salary',
      `$${formatNumber(hourly)} an hour is about **$${moneyText(hourly * 38 * 52)} a year** ` +
      'at 38 hours a week, before tax. At 40 hours it is $' +
      `${moneyText(hourly * 40 * 52)}.`);
  }
  m = lower.match(/^\$?([\d,]+(?:\.\d+)?[km]?)\s*(?:a|per)\s*year\s+(?:hourly|an? hour|per hour)(?:\s+rate)?$/);
  if (m) {
    const annual = money(m[1]);
    return done('salary',
      `$${formatNumber(annual)} a year is about **$${moneyText(annual / (38 * 52))} an hour** ` +
      'at 38 hours a week, before tax.');
  }
  m = lower.match(/^(?:how old am i (?:if )?born|age (?:if )?born|born) (.+)$/);
  if (m) {
    const born = parseDate(m[1]);
    if (born) {
      const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
      let age = today.getUTCFullYear() - born.getUTCFullYear();
      const birthdayThisYear = Date.UTC(today.getUTCFullYear(), born.getUTCMonth(), born.getUTCDate());
      if (today.getTime() < birthdayThisYear) age -= 1;
      const nextBirthday = today.getTime() < birthdayThisYear
        ? birthdayThisYear
        : Date.UTC(today.getUTCFullYear() + 1, born.getUTCMonth(), born.getUTCDate());
      const daysToNext = Math.round((nextBirthday - today.getTime()) / DAY_MS);
      return done('age',
        `Born ${formatDate(born)}, you are **${age} years old**` +
        (daysToNext === 0 ? ' — happy birthday!' : `; your next birthday is in ${formatNumber(daysToNext)} days.`));
    }
  }

  // Comparisons + health/pace maths (web v69).
  m = lower.match(/^(?:which is cheaper[,:]?\s*)?([\d,]+(?:\.\d+)?)\s*(g|kg|ml|l)\s+for\s+\$([\d,]+(?:\.\d+)?)\s+(?:vs|versus|or)\s+([\d,]+(?:\.\d+)?)\s*(g|kg|ml|l)\s+for\s+\$([\d,]+(?:\.\d+)?)(?:\s+which is cheaper)?$/);
  if (m) {
    const base = (unit) => (unit === 'kg' || unit === 'l' ? 1000 : 1);
    const family = (unit) => (unit === 'g' || unit === 'kg' ? 'weight' : 'volume');
    if (family(m[2]) === family(m[5])) {
      const firstQty = Number(m[1].replace(/,/g, '')) * base(m[2]);
      const secondQty = Number(m[4].replace(/,/g, '')) * base(m[5]);
      const firstPrice = Number(m[3].replace(/,/g, ''));
      const secondPrice = Number(m[6].replace(/,/g, ''));
      const perLabel = family(m[2]) === 'weight' ? 'kg' : 'L';
      const firstPer = (firstPrice / firstQty) * 1000;
      const secondPer = (secondPrice / secondQty) * 1000;
      const winner = Math.abs(firstPer - secondPer) < 0.005
        ? 'They cost the same per unit.'
        : `The **${firstPer < secondPer ? `${m[1]}${m[2]} for $${m[3]}` : `${m[4]}${m[5]} for $${m[6]}`}** is cheaper.`;
      return done('unit-price',
        `${m[1]}${m[2]} for $${m[3]} is $${moneyText(firstPer)} per ${perLabel}; ` +
        `${m[4]}${m[5]} for $${m[6]} is $${moneyText(secondPer)} per ${perLabel}. ${winner}`);
    }
  }
  m = lower.match(/^(?:my\s+)?bmi(?:\s+weight)?\s+([\d,]+(?:\.\d+)?)\s*kg(?:\s+height)?\s+([\d,]+(?:\.\d+)?)\s*(cm|m)$/) ||
      lower.match(/^bmi\s+([\d,]+(?:\.\d+)?)\s*(cm|m)\s+([\d,]+(?:\.\d+)?)\s*kg$/);
  if (m) {
    const swapped = m[2] === 'cm' || m[2] === 'm';
    const weightKg = Number((swapped ? m[3] : m[1]).replace(/,/g, ''));
    const heightRaw = Number((swapped ? m[1] : m[2]).replace(/,/g, ''));
    const heightM = (swapped ? m[2] : m[3]) === 'cm' ? heightRaw / 100 : heightRaw;
    if (weightKg > 0 && heightM > 0.5 && heightM < 2.5) {
      const bmi = weightKg / (heightM * heightM);
      const category = bmi < 18.5 ? 'under the usual range' : bmi < 25 ? 'in the usual range'
        : bmi < 30 ? 'above the usual range' : 'well above the usual range';
      return done('bmi',
        `BMI for ${formatNumber(weightKg)} kg at ${formatNumber(heightM)} m is **${formatNumber(Math.round(bmi * 10) / 10)}** (${category}). ` +
        'BMI is a rough screen, not medical advice — it ignores muscle, age, and body shape.');
    }
  }
  m = lower.match(/^(?:fuel economy|fuel consumption)\s+([\d,]+(?:\.\d+)?)\s*km\s+([\d,]+(?:\.\d+)?)\s*(?:litres?|liters?|l)$/);
  if (m) {
    const km = Number(m[1].replace(/,/g, ''));
    const litres = Number(m[2].replace(/,/g, ''));
    if (km > 0 && litres > 0) {
      return done('fuel',
        `${formatNumber(km)} km on ${formatNumber(litres)} L is **${formatNumber(Math.round((litres / km) * 1000) / 10)} L/100km** ` +
        `(${formatNumber(Math.round((km / litres) * 10) / 10)} km per litre).`);
    }
  }
  m = lower.match(/^(?:pace|running pace)\s+([\d,]+(?:\.\d+)?)\s*km\s+in\s+(?:(\d+)\s*(?:hours?|hrs?)\s*)?(?:(\d+)\s*(?:minutes?|mins?))?(?:\s*(\d+)\s*(?:seconds?|secs?))?$/) ||
      lower.match(/^run\s+([\d,]+(?:\.\d+)?)\s*km\s+in\s+(\d+):(\d{2})\s+pace$/);
  if (m) {
    const km = Number(m[1].replace(/,/g, ''));
    const colonForm = /pace$/.test(lower) && /^run/.test(lower);
    const totalMinutes = colonForm
      ? Number(m[2]) + Number(m[3]) / 60
      : (Number(m[2] || 0) * 60) + Number(m[3] || 0) + Number(m[4] || 0) / 60;
    if (km > 0 && totalMinutes > 0) {
      const paceMin = totalMinutes / km;
      const whole = Math.floor(paceMin);
      const seconds = Math.round((paceMin - whole) * 60);
      const speed = km / (totalMinutes / 60);
      return done('pace',
        `${formatNumber(km)} km in ${formatNumber(Math.round(totalMinutes * 10) / 10)} minutes is ` +
        `**${whole}:${String(seconds).padStart(2, '0')} per km** (${formatNumber(Math.round(speed * 10) / 10)} km/h).`);
    }
  }

  // Timezones, recipe scaling, percentage change (web v72).
  const ZONES = {
    perth: 'Australia/Perth', sydney: 'Australia/Sydney',
    melbourne: 'Australia/Melbourne', brisbane: 'Australia/Brisbane',
    adelaide: 'Australia/Adelaide', darwin: 'Australia/Darwin',
    hobart: 'Australia/Hobart', canberra: 'Australia/Sydney',
    auckland: 'Pacific/Auckland', london: 'Europe/London',
    'new york': 'America/New_York', 'los angeles': 'America/Los_Angeles',
    tokyo: 'Asia/Tokyo', singapore: 'Asia/Singapore', dubai: 'Asia/Dubai',
    mumbai: 'Asia/Kolkata', delhi: 'Asia/Kolkata', paris: 'Europe/Paris',
    berlin: 'Europe/Berlin', utc: 'UTC', gmt: 'UTC'
  };
  const offsetMinutes = (zone, date) => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hour12: false, year: 'numeric', month: '2-digit',
      day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).formatToParts(date);
    const get = (type) => Number(parts.find((part) => part.type === type).value);
    const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'),
      get('hour') % 24, get('minute'), get('second'));
    return Math.round((asUtc - date.getTime()) / 60000);
  };
  m = lower.match(/^(?:what time is\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s+(?:in\s+)?([a-z ]+?)\s+(?:in|to)\s+([a-z ]+?)(?:\s+time)?$/);
  if (m && ZONES[m[4].trim()] && ZONES[m[5].trim()]) {
    let hour = Number(m[1]);
    const minute = Number(m[2] || 0);
    if (m[3] === 'pm' && hour < 12) hour += 12;
    if (m[3] === 'am' && hour === 12) hour = 0;
    const diff = offsetMinutes(ZONES[m[5].trim()], now) -
      offsetMinutes(ZONES[m[4].trim()], now);
    let target = hour * 60 + minute + diff;
    const dayShift = Math.floor(target / 1440);
    target = ((target % 1440) + 1440) % 1440;
    const targetHour = Math.floor(target / 60);
    const targetMinute = target % 60;
    const label = (h, min) => {
      const suffix = h >= 12 ? 'pm' : 'am';
      const hour12 = h % 12 === 0 ? 12 : h % 12;
      return `${hour12}:${String(min).padStart(2, '0')}${suffix}`;
    };
    const dayNote = dayShift > 0 ? ' the next day' : dayShift < 0 ? ' the previous day' : '';
    const fromName = m[4].trim().replace(/\b\w/g, (c) => c.toUpperCase());
    const toName = m[5].trim().replace(/\b\w/g, (c) => c.toUpperCase());
    return done('timezone',
      `${label(hour, minute)} in ${fromName} is **${label(targetHour, targetMinute)} in ${toName}**${dayNote} ` +
      `(based on today's offsets, daylight saving included).`);
  }
  m = lower.match(/^scale recipe from (\d+(?:\.\d+)?) to (\d+(?:\.\d+)?)(?:\s+servings?)?[:\s]+(.+)$/);
  if (m && +m[1] > 0) {
    const factor = +m[2] / +m[1];
    const scaled = m[3].split(',').map((item) => item.trim().replace(
      /(\d+(?:\.\d+)?(?:\/\d+)?)/,
      (num) => {
        const value = num.includes('/')
          ? Number(num.split('/')[0]) / Number(num.split('/')[1])
          : Number(num);
        return formatNumber(Math.round(value * factor * 100) / 100);
      })).join(', ');
    return done('recipe',
      `Scaled from ${m[1]} to ${m[2]} servings (×${formatNumber(Math.round(factor * 100) / 100)}): ${scaled}. ` +
      'Seasoning and cooking time do not scale linearly — taste as you go.');
  }
  m = lower.match(/^(?:percentage change|percent change|change) from \$?([\d,]+(?:\.\d+)?) to \$?([\d,]+(?:\.\d+)?)$/);
  if (m) {
    const from = Number(m[1].replace(/,/g, ''));
    const to = Number(m[2].replace(/,/g, ''));
    if (from !== 0) {
      const change = ((to - from) / Math.abs(from)) * 100;
      return done('percent',
        `From ${formatNumber(from)} to ${formatNumber(to)} is a **${formatNumber(Math.round(change * 100) / 100)}%** change ` +
        `(${change >= 0 ? 'increase' : 'decrease'} of ${formatNumber(Math.abs(to - from))}).`);
    }
  }

  // Random picker (web v75): crypto-random, on-device.
  if (/^(flip a coin|coin flip|toss a coin)$/.test(lower)) {
    return done('random', `**${crypto.randomInt(2) === 0 ? 'Heads' : 'Tails'}**.`);
  }
  m = lower.match(/^(?:roll (?:a )?(\d{0,2})d(\d{1,3})|roll (?:a |the )?(?:die|dice)|roll (\d{1,2}) dice|dice roll)$/);
  if (m) {
    const count = Math.min(20, Math.max(1, Number(m[1] || m[3] || 1)));
    const sides = Math.min(1000, Math.max(2, Number(m[2] || 6)));
    const rolls = Array.from({ length: count }, () => crypto.randomInt(1, sides + 1));
    return done('random',
      `Rolled ${count}d${sides}: **${rolls.join(', ')}**${count > 1 ? ` (total ${rolls.reduce((a, b) => a + b, 0)})` : ''}.`);
  }
  m = lower.match(/^random number between (-?\d+) and (-?\d+)$/);
  if (m) {
    const low = Math.min(Number(m[1]), Number(m[2]));
    const high = Math.max(Number(m[1]), Number(m[2]));
    if (high - low <= 1000000000) {
      return done('random', `**${crypto.randomInt(low, high + 1)}** (between ${low} and ${high}).`);
    }
  }
  m = raw.match(/^pick (?:one )?(?:from|between)[:\s]+(.+)$/i) ||
      raw.match(/^choose (?:one )?(?:from|between)[:\s]+(.+)$/i);
  if (m) {
    const options = m[1].split(/,|\bor\b/i).map((o) => o.trim().replace(/[.!?]+$/, '')).filter(Boolean);
    if (options.length >= 2 && options.length <= 50) {
      const picked = options[crypto.randomInt(options.length)];
      return done('random', `Picked at random from ${options.length}: **${picked}**.`);
    }
  }

  /* Everyday phrasings (web v681): the same exact maths, said the
     way people actually type it — "15 percent of 240", "tip 15% on
     $80", "square root of 144" — so a modest PC answers instantly
     instead of waking the model for arithmetic. Whole-message
     anchored like everything above; chat is never hijacked. */
  m = lower.match(/^(?:what(?:'s| is) |how much is )?(\d+(?:\.\d+)?)\s*(?:%|percent|per cent)\s+of\s+\$?([\d,]+(?:\.\d+)?)$/);
  if (m) {
    const base = Number(m[2].replace(/,/g, ''));
    return done('percent',
      `${formatNumber(+m[1])}% of ${formatNumber(base)} is **${formatNumber((+m[1] * base) / 100)}**.`);
  }
  m = lower.match(/^(?:what(?:'s| is) )?\$?([\d,]+(?:\.\d+)?)\s*(?:plus|\+|add)\s+(\d+(?:\.\d+)?)\s*(?:%|percent|per cent)$/) ||
      lower.match(/^(?:what(?:'s| is) )?\$?([\d,]+(?:\.\d+)?)\s*(?:minus|less|-)\s+(\d+(?:\.\d+)?)\s*(?:%|percent|per cent)$/);
  if (m) {
    const base = Number(m[1].replace(/,/g, ''));
    const sign = /minus|less/.test(lower) || /\s-\s/.test(lower) ? -1 : 1;
    const delta = (base * +m[2]) / 100;
    return done('percent',
      `${formatNumber(base)} ${sign > 0 ? 'plus' : 'minus'} ${formatNumber(+m[2])}% ` +
      `(${formatNumber(delta)}) is **${formatNumber(base + sign * delta)}**.`);
  }
  m = lower.match(/^(?:tip|add a tip of)\s+(\d+(?:\.\d+)?)\s*(?:%|percent)\s+(?:on|to)\s+\$?([\d,]+(?:\.\d+)?)$/);
  if (m) {
    const base = Number(m[2].replace(/,/g, ''));
    const tip = (base * +m[1]) / 100;
    return done('tip',
      `A ${formatNumber(+m[1])}% tip on $${formatNumber(base)} is ` +
      `**$${tip.toFixed(2)}** (total $${(base + tip).toFixed(2)}).`);
  }
  m = lower.match(/^(?:what(?:'s| is) )?(?:the )?square root of ([\d,]+(?:\.\d+)?)$/) ||
      lower.match(/^(?:what(?:'s| is) )?([\d,]+(?:\.\d+)?) squared$/) ||
      lower.match(/^(?:what(?:'s| is) )?([\d,]+(?:\.\d+)?) cubed$/) ||
      lower.match(/^(?:what(?:'s| is) )?([\d,]+(?:\.\d+)?) to the power of (-?\d+(?:\.\d+)?)$/);
  if (m) {
    const base = Number(m[1].replace(/,/g, ''));
    if (/square root/.test(lower)) {
      return done('arithmetic',
        `The square root of ${formatNumber(base)} is **${formatNumber(Math.sqrt(base))}**.`);
    }
    const exponent = /squared/.test(lower) ? 2 : /cubed/.test(lower) ? 3 : +m[2];
    if (Math.abs(exponent) <= 64) {
      const value = Math.pow(base, exponent);
      if (Number.isFinite(value) && Math.abs(value) <= 1e15) {
        return done('arithmetic',
          `${formatNumber(base)} to the power of ${formatNumber(exponent)} is **${formatNumber(value)}**.`);
      }
    }
  }
  m = lower.match(/^(?:what(?:'s| is) )?(\d+)\s*\/\s*(\d+) of \$?([\d,]+(?:\.\d+)?)$/);
  if (m && +m[2] !== 0) {
    const base = Number(m[3].replace(/,/g, ''));
    return done('arithmetic',
      `${m[1]}/${m[2]} of ${formatNumber(base)} is **${formatNumber((base * +m[1]) / +m[2])}**.`);
  }
  /* Compound measures: height in feet+inches, durations in
     hours+minutes — the forms people actually say. */
  m = lower.match(/^(?:convert )?(\d+(?:\.\d+)?)\s*(?:feet|foot|ft)\s+(\d+(?:\.\d+)?)\s*(?:inches|inch|in)\s+(?:to|in)\s+(cm|m|metres?|meters?)$/);
  if (m) {
    const cm = (+m[1] * 12 + +m[2]) * 2.54;
    const inMetres = m[3] === 'm' || /^met/.test(m[3]);
    return done('conversion',
      `${formatNumber(+m[1])} feet ${formatNumber(+m[2])} inches is ` +
      `**${formatNumber(inMetres ? cm / 100 : cm)} ${inMetres ? 'm' : 'cm'}**.`);
  }
  m = lower.match(/^(?:convert )?(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\s+(\d+(?:\.\d+)?)\s*(?:minutes?|mins?)\s+(?:to|in)\s+(minutes?|mins?|seconds?|secs?|hours?|hrs?)$/);
  if (m) {
    const totalMinutes = +m[1] * 60 + +m[2];
    const target = m[3].startsWith('sec') ? ['seconds', totalMinutes * 60]
      : m[3].startsWith('h') ? ['hours', totalMinutes / 60]
      : ['minutes', totalMinutes];
    return done('conversion',
      `${formatNumber(+m[1])} hours ${formatNumber(+m[2])} minutes is ` +
      `**${formatNumber(target[1])} ${target[0]}**.`);
  }
  m = lower.match(/^what (?:day|date) (?:is it |will it be )?in (\d{1,5}) days?$/) ||
      lower.match(/^(\d{1,5}) days? from (?:now|today)$/);
  if (m) {
    const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) + (+m[1]) * DAY_MS);
    return done('date', `In ${formatNumber(+m[1])} days it will be ${formatDate(d)}.`);
  }
  m = lower.match(/^days between (.+?) and (.+)$/);
  if (m) {
    const a = parseDate(m[1]);
    const b = parseDate(m[2]);
    if (a && b) {
      const days = Math.abs(Math.round((b - a) / DAY_MS));
      return done('date', `There are ${formatNumber(days)} days between ${formatDate(a)} and ${formatDate(b)}.`);
    }
  }
  /* Annual dates people count down to, next occurrence. */
  m = lower.match(/^(?:how many )?days (?:until|to|before) (christmas(?: day)?|new year(?:'s day)?|boxing day)$/);
  if (m) {
    const annual = { christmas: [11, 25], 'christmas day': [11, 25],
      'new year': [0, 1], "new year's day": [0, 1], 'boxing day': [11, 26] }[m[1]];
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    let target = Date.UTC(now.getFullYear(), annual[0], annual[1]);
    if (target < today) target = Date.UTC(now.getFullYear() + 1, annual[0], annual[1]);
    const days = Math.round((target - today) / DAY_MS);
    const name = m[1].replace(/\b\w/g, (c) => c.toUpperCase());
    return done('date', days === 0
      ? `**${name} is today** (${formatDate(new Date(target))}).`
      : `**${formatNumber(days)} days** until ${name} (${formatDate(new Date(target))}).`);
  }
  /* Current time in a known city, from this computer's clock and
     the zone rules built into the system — no network needed. */
  m = lower.match(/^what(?:'s| is) the time in ([a-z ]+)$/) ||
      lower.match(/^what time is it in ([a-z ]+)$/) ||
      lower.match(/^time in ([a-z ]+)$/);
  if (m && ZONES[m[1].trim()]) {
    const zone = ZONES[m[1].trim()];
    const timeText = now.toLocaleTimeString('en-AU', {
      timeZone: zone, hour: 'numeric', minute: '2-digit'
    });
    const dateText = now.toLocaleDateString('en-AU', {
      timeZone: zone, weekday: 'long', day: 'numeric', month: 'long'
    });
    const city = m[1].trim().replace(/\b\w/g, (c) => c.toUpperCase());
    return done('timezone', `It's **${timeText} in ${city}** (${dateText}).`);
  }
  /* Currency needs a live rate. Say so plainly instead of letting
     a small model invent one — honesty is the feature offline. */
  m = lower.match(/^(?:convert )?\$?([\d,]+(?:\.\d+)?)\s*(usd|aud|eur|gbp|nzd|cad|jpy|inr|sgd|hkd|cny)\s+(?:to|in)\s+(usd|aud|eur|gbp|nzd|cad|jpy|inr|sgd|hkd|cny)$/);
  if (m && m[2] !== m[3]) {
    return done('currency',
      `I can't convert ${m[2].toUpperCase()} to ${m[3].toUpperCase()} offline — ` +
      'exchange rates change constantly and I will not guess one. ' +
      'Ask me again with internet access approved and I will look up the live rate.');
  }

  /* Everyday phrasings, round two (web v682): found by probing the
     running app offline — each of these used to fall through to the
     model (or fail outright with no model) despite being exact. */
  m = lower.match(/^what (?:day|date) is (tomorrow|yesterday)$/) ||
      lower.match(/^what(?:'s| is) (tomorrow|yesterday)(?:'s date)?$/);
  if (m) {
    const offset = m[1] === 'tomorrow' ? 1 : -1;
    const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) + offset * DAY_MS);
    return done('date', `${m[1][0].toUpperCase() + m[1].slice(1)} is ${formatDate(d)}.`);
  }
  m = lower.match(/^how many days (?:are )?(?:in|has) (january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)(?: (\d{4}))?$/);
  if (m) {
    const months = { january:0, jan:0, february:1, feb:1, march:2, mar:2, april:3, apr:3,
      may:4, june:5, jun:5, july:6, jul:6, august:7, aug:7, september:8, sep:8, sept:8,
      october:9, oct:9, november:10, nov:10, december:11, dec:11 };
    const year = m[2] ? Number(m[2]) : now.getFullYear();
    const days = new Date(Date.UTC(year, months[m[1]] + 1, 0)).getUTCDate();
    const name = new Date(Date.UTC(year, months[m[1]], 1))
      .toLocaleDateString('en-AU', { month: 'long', timeZone: 'UTC' });
    return done('date', `${name} ${year} has **${days} days**.`);
  }
  m = t.match(/^(?:count (?:the )?words in|how many words (?:are )?in)\s+(.+)$/i);
  if (m) {
    const words = m[1].trim() ? m[1].trim().split(/\s+/).length : 0;
    return done('text', `That is **${formatNumber(words)} word${words === 1 ? '' : 's'}**.`);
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
