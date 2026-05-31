import Big from 'big.js';

Big.DP = 10;
Big.RM = Big.roundHalfUp;

// ── FX rates ──────────────────────────────────────────────────────────────────
let FX: Record<string, number> = {
  USD: 1, EUR: 0.92, GBP: 0.79, JPY: 149.5, CNY: 7.24, KRW: 1325,
  CAD: 1.36, AUD: 1.53, CHF: 0.89, INR: 83.1, MXN: 17.2, BRL: 4.97,
  RUB: 91.5, IDR: 15800, SGD: 1.34, HKD: 7.82, NOK: 10.6, SEK: 10.4,
  DKK: 6.88, NZD: 1.63, ZAR: 18.6, TRY: 32.1, AED: 3.67, THB: 35.1,
  MYR: 4.72, PHP: 56.5, VND: 24500, PKR: 278, BDT: 110, EGP: 30.9,
};

const CACHE_KEY = 'fx_rates_cache';
const CACHE_TTL = 3_600_000;

export async function fetchRates(): Promise<void> {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const { ts, rates } = JSON.parse(cached);
      if (Date.now() - ts < CACHE_TTL) { FX = rates; return; }
    }
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    const data = await res.json();
    if (data.result === 'success' && data.rates) {
      FX = data.rates;
      localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), rates: FX }));
    }
  } catch { /* keep fallback */ }
}

// ── Currency symbols ──────────────────────────────────────────────────────────
const SYM_TO_ISO: Record<string, string> = {
  '$': 'USD', '€': 'EUR', '£': 'GBP', '¥': 'JPY', '₩': 'KRW',
  '₽': 'RUB', '₹': 'INR', '₺': 'TRY', '฿': 'THB', '₫': 'VND',
};
const ISO_TO_SYM: Record<string, string> = Object.fromEntries(
  Object.entries(SYM_TO_ISO).map(([s, i]) => [i, s])
);

function isoSym(iso: string): string { return ISO_TO_SYM[iso] ?? ''; }

function toUSD(v: Big, iso: string): Big {
  const r = FX[iso]; return r ? v.div(r) : v;
}
function fromUSD(v: Big, iso: string): Big {
  const r = FX[iso]; return r ? v.times(r) : v;
}

// ── Number parsing ────────────────────────────────────────────────────────────
// Parses "1,000", "1 000", "1k", "1.5M", "1B", "$100", "100USD"
// Returns { value: Big, currency: string|null } or null
function parseNum(tok: string): { value: Big; currency: string | null } | null {
  let s = tok.trim();
  let currency: string | null = null;

  // Leading currency symbol: $100, €50
  for (const [sym, iso] of Object.entries(SYM_TO_ISO)) {
    if (s.startsWith(sym)) { currency = iso; s = s.slice(sym.length); break; }
  }

  // Trailing ISO code: 100USD, 50EUR
  if (!currency) {
    const m = s.match(/^([\d.,\s]+[kKmMbB]?)([A-Z]{2,6})$/);
    if (m && FX[m[2]]) { currency = m[2]; s = m[1]; }
  }

  // Remove thousand separators (commas and spaces between digits)
  s = s.replace(/(\d)[,\s](\d)/g, '$1$2');

  // Suffix k/M/B
  const suffixMatch = s.match(/^([+-]?[\d.]+)([kKmMbB])$/);
  if (suffixMatch) {
    const base = new Big(suffixMatch[1]);
    const mult = { k: 1e3, K: 1e3, m: 1e6, M: 1e6, b: 1e9, B: 1e9 }[suffixMatch[2]] ?? 1;
    return { value: base.times(mult), currency };
  }

  // Plain number (allow leading +)
  const clean = s.replace(/^[+]/, '');
  try { return { value: new Big(clean), currency }; } catch { return null; }
}

// ── Token types for highlighting ──────────────────────────────────────────────
export type TokenType = 'number' | 'operator' | 'currency' | 'keyword' | 'comment' | 'text';
export interface Token { type: TokenType; raw: string; }

// ── Tokenize a line for syntax highlighting ───────────────────────────────────
export function tokenizeLine(line: string): Token[] {
  const tokens: Token[] = [];
  // Split preserving delimiters
  const parts = line.split(/(\s+)/);
  for (const part of parts) {
    if (!part) continue;
    if (/^\s+$/.test(part)) { tokens.push({ type: 'text', raw: part }); continue; }

    const upper = part.toUpperCase();
    if (/^(sum|total)$/i.test(part)) { tokens.push({ type: 'keyword', raw: part }); continue; }
    if (/^(in|to|of)$/i.test(part)) { tokens.push({ type: 'keyword', raw: part }); continue; }
    if (/^[+\-*/x×÷^%()=]$/.test(part)) { tokens.push({ type: 'operator', raw: part }); continue; }
    if (FX[upper] && upper.length >= 2) { tokens.push({ type: 'currency', raw: part }); continue; }

    // Number with optional currency prefix/suffix
    const stripped = part.replace(/^[$€£¥₩₽₹₺฿₫]/, '').replace(/[A-Z]{2,6}$/, '');
    const noSep = stripped.replace(/(\d)[,\s](\d)/g, '$1$2').replace(/^[+]/, '');
    const hasSuffix = /^[+-]?[\d.]+[kKmMbB]$/.test(noSep);
    const isNum = hasSuffix || /^[+-]?[\d.]+$/.test(noSep);
    if (isNum || parseNum(part) !== null) {
      // Check if it has a currency symbol
      const hasCurSym = /^[$€£¥₩₽₹₺฿₫]/.test(part) || /[A-Z]{2,6}$/.test(part);
      tokens.push({ type: hasCurSym ? 'currency' : 'number', raw: part });
      continue;
    }

    tokens.push({ type: 'text', raw: part });
  }
  return tokens;
}

// ── Expression evaluator ──────────────────────────────────────────────────────
// Strategy: extract all numeric tokens from the line (ignoring context words),
// then reconstruct a math expression from them.

interface Atom { value: Big; currency: string | null; }

function evalLine(
  line: string,
  vars: Map<string, Big>,
  varCurrencies: Map<string, string | null>
): { value: Big; currency: string | null } | null {
  const s = line.trim();
  if (!s) return null;

  // Pre-process: join "1200 IDR" → "1200IDR", "340 EUR" → "340EUR"
  // so the scanner picks them up as a single currency token
  const normalized = s.replace(/([\d.,]+[kKmMbB]?)\s+([A-Z]{2,6})\b/g, (_, num, iso) => {
    return FX[iso] ? num + iso : _ ;
  });

  // "X in Y" / "X to Y" conversion — evaluate left side then convert
  const convMatch = normalized.match(/^(.+?)\s+(?:in|to)\s+([a-z$€£¥₩₽₹₺฿₫]{1,6})$/i);
  if (convMatch) {
    const left = evalLine(convMatch[1].trim(), vars, varCurrencies);
    if (!left) return null;
    const raw = convMatch[2];
    const target = SYM_TO_ISO[raw] ?? raw.toUpperCase();
    if (!FX[target]) return null;
    const usd = toUSD(left.value, left.currency ?? 'USD');
    return { value: fromUSD(usd, target), currency: target };
  }

  // Tokenize into math atoms
  // We'll build a math expression by scanning left-to-right:
  // - numbers (with optional currency) → value
  // - operators (+, -, *, /, x, %, ^) → operator
  // - "of" → * (for "25% of 100")
  // - everything else → skip (context words)

  // First, normalize: replace currency symbols so they don't break splitting
  // We'll use a regex-based scanner instead of split
  const SCAN = /([+\-*/x×÷^%()])|(\b(?:of)\b)|([$€£¥₩₽₹₺฿₫]?[\d.,]+[kKmMbB]?[A-Z]{0,6})|([A-Z]{2,6}(?=\s+[\d.,]))/gi;

  type MathToken = { kind: 'op' | 'num'; raw: string; atom?: Atom };
  const mathTokens: MathToken[] = [];

  let lastIndex = 0;
  const re = new RegExp(SCAN.source, 'gi');
  let m: RegExpExecArray | null;

  while ((m = re.exec(normalized)) !== null) {
    const [full, op, ofKw, numStr, isoPrefix] = m;

    if (op) {
      mathTokens.push({ kind: 'op', raw: op === 'x' || op === '×' ? '*' : op === '÷' ? '/' : op });
      continue;
    }
    if (ofKw) { mathTokens.push({ kind: 'op', raw: '*' }); continue; }

    if (isoPrefix) {
      // ISO code before a number: "USD 100" — skip, will be picked up with next number
      continue;
    }

    if (numStr) {
      const parsed = parseNum(numStr);
      if (parsed) {
        // Check if preceded by ISO code
        const before = s.slice(0, m.index).trimEnd();
        const isoMatch = before.match(/([A-Z]{2,6})$/);
        if (isoMatch && FX[isoMatch[1]] && !parsed.currency) {
          parsed.currency = isoMatch[1];
        }
        mathTokens.push({ kind: 'num', raw: numStr, atom: parsed });
      }
      continue;
    }
  }

  // Also check for variable references (whole words not matched above)
  // Re-scan for variable names
  const varScan = /\b([a-zA-Z][a-zA-Z0-9 ]*)\b/g;
  // We'll handle variables by checking if any word sequence matches a var name
  // Simple approach: check if the whole line (stripped of numbers/ops) matches a var
  const lineForVars = normalized.replace(/[$€£¥₩₽₹₺฿₫]?[\d.,]+[kKmMbB]?[A-Z]{0,6}/g, '').replace(/[+\-*/x×÷^%()]/g, ' ');
  const words = lineForVars.trim().toLowerCase().split(/\s+/).filter(Boolean);
  // Try progressively longer variable names
  for (let len = words.length; len >= 1; len--) {
    for (let start = 0; start + len <= words.length; start++) {
      const candidate = words.slice(start, start + len).join(' ');
      if (vars.has(candidate)) {
        const varVal = vars.get(candidate)!;
        const varCur = varCurrencies.get(candidate) ?? null;
        // Insert as a number token if no numbers found yet
        if (mathTokens.filter(t => t.kind === 'num').length === 0) {
          mathTokens.push({ kind: 'num', raw: candidate, atom: { value: varVal, currency: varCur } });
        }
      }
    }
  }

  if (mathTokens.length === 0) return null;
  if (mathTokens.filter(t => t.kind === 'num').length === 0) return null;

  // Determine primary currency (first currency found)
  let primaryCurrency: string | null = null;
  for (const t of mathTokens) {
    if (t.kind === 'num' && t.atom?.currency) { primaryCurrency = t.atom.currency; break; }
  }

  // Build expression using Big.js
  // Convert all currency values to USD for uniform arithmetic
  let result: Big | null = null;
  let pendingOp: string | null = null;
  let pendingPct: boolean = false;

  const applyOp = (left: Big, op: string, right: Big): Big => {
    switch (op) {
      case '+': return left.plus(right);
      case '-': return left.minus(right);
      case '*': return left.times(right);
      case '/': return right.eq(0) ? left : left.div(right);
      case '%': return left.mod(right);
      case '^': return left.pow(right.toNumber());
      default: return right;
    }
  };

  for (const tok of mathTokens) {
    if (tok.kind === 'op') {
      if (tok.raw === '%' && result !== null) {
        // Percentage of current result
        pendingPct = true;
      } else {
        pendingOp = tok.raw;
      }
      continue;
    }

    // Number token
    let val = tok.atom!.value;
    const cur = tok.atom!.currency;

    // Convert to USD if mixing currencies
    if (cur && primaryCurrency && cur !== primaryCurrency) {
      val = fromUSD(toUSD(val, cur), primaryCurrency);
    } else if (cur && !primaryCurrency) {
      primaryCurrency = cur;
    }

    if (pendingPct && result !== null) {
      // e.g. "100 + 25%" → 100 + (100 * 0.25)
      const pctVal = result.times(val).div(100);
      if (pendingOp === '+' || pendingOp === '-') {
        result = applyOp(result, pendingOp, pctVal);
      } else {
        result = result.times(val.div(100));
      }
      pendingOp = null;
      pendingPct = false;
      continue;
    }

    if (result === null) {
      result = val;
    } else if (pendingOp) {
      result = applyOp(result, pendingOp, val);
      pendingOp = null;
    } else {
      // Implicit multiplication (shouldn't happen often)
      result = result.times(val);
    }
  }

  if (result === null) return null;

  // Convert back from USD if needed
  const finalValue = primaryCurrency ? result : result;
  return { value: finalValue, currency: primaryCurrency };
}

// ── Format result ─────────────────────────────────────────────────────────────
// Always show full number with comma separator. Only abbreviate >= 1B.
export function formatResult(value: Big, currency: string | null): string {
  const abs = value.abs();

  let num: string;
  if (abs.gte(1e12)) {
    num = value.div(1e9).toFixed(0).replace(/\.?0+$/, '') + 'B';
  } else {
    // Full number, max 2 decimal places, comma thousands separator
    const rounded = value.round(2, Big.roundHalfUp);
    const n = parseFloat(rounded.toFixed(2));
    num = n.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
      useGrouping: true,
    });
  }

  return currency ? `${num} ${currency}` : num;
}

// ── Public API ────────────────────────────────────────────────────────────────
export interface LineResult {
  result: Big | null;
  formatted: string;
  isHeader: boolean;
  isSum: boolean;
  currency: string | null;
}

export function evaluateLines(lines: string[]): LineResult[] {
  const vars = new Map<string, Big>();
  const varCurrencies = new Map<string, string | null>();
  const sumStack: Array<{ values: Big[]; currency: string | null }> = [{ values: [], currency: null }];

  return lines.map((rawLine) => {
    const line = rawLine.trim();

    if (/^#{1,6}\s/.test(line)) {
      sumStack.push({ values: [], currency: null });
      return { result: null, formatted: '', isHeader: true, isSum: false, currency: null };
    }

    if (/^(sum|total)\s*$/i.test(line)) {
      const ctx = sumStack[sumStack.length - 1];
      if (ctx.values.length === 0) return { result: null, formatted: '', isHeader: false, isSum: true, currency: null };
      const total = ctx.values.reduce((a, b) => a.plus(b), new Big(0));
      const cur = ctx.currency;
      ctx.values = []; ctx.currency = null;
      return { result: total, formatted: formatResult(total, cur), isHeader: false, isSum: true, currency: cur };
    }

    // Variable assignment: "name = expr"
    const assignMatch = line.match(/^([^=+\-*/^%]+?)\s*=\s*(.+)$/);
    if (assignMatch) {
      const varName = assignMatch[1].trim().toLowerCase();
      const res = evalLine(assignMatch[2].trim(), vars, varCurrencies);
      if (res !== null) {
        vars.set(varName, res.value);
        varCurrencies.set(varName, res.currency);
        return { result: res.value, formatted: formatResult(res.value, res.currency), isHeader: false, isSum: false, currency: res.currency };
      }
    }

    const res = evalLine(line, vars, varCurrencies);
    if (res !== null) {
      const ctx = sumStack[sumStack.length - 1];
      ctx.values.push(res.value);
      if (!ctx.currency && res.currency) ctx.currency = res.currency;
      return { result: res.value, formatted: formatResult(res.value, res.currency), isHeader: false, isSum: false, currency: res.currency };
    }

    return { result: null, formatted: '', isHeader: false, isSum: false, currency: null };
  });
}
