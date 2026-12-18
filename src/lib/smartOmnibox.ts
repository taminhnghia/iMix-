// Instant Omnibox Intelligence: Safe Math Evaluator (zero eval), Currency & Unit Converter, & Live Search Suggest Cache

export interface OmniboxInstantAnswer {
  kind: 'math' | 'currency' | 'unit';
  expression: string;
  result: string;
  copyValue: string;
  subtitle: string;
}

const CURRENCY_TO_VND: Record<string, { rate: number; label: string }> = {
  vnd: { rate: 1, label: 'VNĐ' },
  đ: { rate: 1, label: 'VNĐ' },
  usd: { rate: 25450, label: 'USD' },
  '$': { rate: 25450, label: 'USD' },
  eur: { rate: 27400, label: 'EUR' },
  '€': { rate: 27400, label: 'EUR' },
  gbp: { rate: 32100, label: 'GBP' },
  jpy: { rate: 168, label: 'JPY' },
  krw: { rate: 18.2, label: 'KRW' },
  cny: { rate: 3520, label: 'CNY' },
  sgd: { rate: 19000, label: 'SGD' },
  aud: { rate: 16400, label: 'AUD' },
  thb: { rate: 735, label: 'THB' },
};

const LENGTH_TO_M: Record<string, { factor: number; label: string }> = {
  mm: { factor: 0.001, label: 'mm' },
  cm: { factor: 0.01, label: 'cm' },
  m: { factor: 1, label: 'm' },
  km: { factor: 1000, label: 'km' },
  in: { factor: 0.0254, label: 'inch' },
  inch: { factor: 0.0254, label: 'inch' },
  ft: { factor: 0.3048, label: 'ft' },
  mi: { factor: 1609.344, label: 'dặm' },
  mile: { factor: 1609.344, label: 'dặm' },
};

const WEIGHT_TO_G: Record<string, { factor: number; label: string }> = {
  mg: { factor: 0.001, label: 'mg' },
  g: { factor: 1, label: 'g' },
  kg: { factor: 1000, label: 'kg' },
  lb: { factor: 453.59237, label: 'lb' },
  lbs: { factor: 453.59237, label: 'lb' },
  oz: { factor: 28.3495, label: 'oz' },
};

function formatVnNumber(val: number): string {
  if (!Number.isFinite(val)) return '';
  if (Math.abs(val) >= 1_000_000_000_000) return val.toExponential(4);
  const rounded = Math.round(val * 10000) / 10000;
  return rounded.toLocaleString('vi-VN', { maximumFractionDigits: 4 });
}

// Safe recursive-descent arithmetic parser supporting +, -, *, /, ^, %, and parentheses
function safeEvaluateMath(raw: string): number | null {
  const expr = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/,/g, '')
    .replace(/\s+/g, '');

  if (!expr || expr.length > 64) return null;
  // Must contain at least one operator so plain numbers don't trigger calculator
  if (!/[+\-*/^%]/.test(expr)) return null;
  if (!/^[0-9.+\-*/^()%]+$/.test(expr)) return null;

  let pos = 0;

  const parseExpression = (): number => {
    let left = parseTerm();
    while (pos < expr.length && (expr[pos] === '+' || expr[pos] === '-')) {
      const op = expr[pos++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parsePower();
    while (pos < expr.length && (expr[pos] === '*' || expr[pos] === '/')) {
      const op = expr[pos++];
      const right = parsePower();
      if (op === '/') {
        if (right === 0) return Number.NaN;
        left /= right;
      } else {
        left *= right;
      }
    }
    return left;
  };

  const parsePower = (): number => {
    let base = parseUnary();
    if (pos < expr.length && expr[pos] === '^') {
      pos++;
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number => {
    if (expr[pos] === '+') {
      pos++;
      return parseUnary();
    }
    if (expr[pos] === '-') {
      pos++;
      return -parseUnary();
    }
    let val = parsePrimary();
    if (pos < expr.length && expr[pos] === '%') {
      pos++;
      val /= 100;
    }
    return val;
  };

  const parsePrimary = (): number => {
    if (expr[pos] === '(') {
      pos++;
      const val = parseExpression();
      if (expr[pos] !== ')') return Number.NaN;
      pos++;
      return val;
    }
    const start = pos;
    while (pos < expr.length && ((expr[pos] >= '0' && expr[pos] <= '9') || expr[pos] === '.')) {
      pos++;
    }
    if (start === pos) return Number.NaN;
    return Number(expr.slice(start, pos));
  };

  const value = parseExpression();
  if (pos !== expr.length || !Number.isFinite(value)) return null;
  return value;
}

export function evaluateOmniboxInstant(rawInput: string): OmniboxInstantAnswer | null {
  const input = rawInput.trim();
  if (!input || input.length > 80) return null;
  if (/^https?:\/\//i.test(input)) return null;

  // 1. Currency conversion: "100 usd to vnd", "500000 vnd sang usd", "$49 to vnd"
  const currMatch = input.match(
    /^([$€])?\s*(\d+(?:[.,]\d+)?)\s*(usd|vnd|eur|gbp|jpy|krw|cny|sgd|aud|thb|đ)?\s*(?:to|sang|ra|in|=|->)\s*(usd|vnd|eur|gbp|jpy|krw|cny|sgd|aud|thb|đ)$/i
  );
  if (currMatch) {
    const prefixSym = currMatch[1]?.toLowerCase();
    const amount = Number(currMatch[2].replace(',', '.'));
    const fromKey = (currMatch[3] || prefixSym || '').toLowerCase();
    const toKey = currMatch[4].toLowerCase();
    const fromMeta = CURRENCY_TO_VND[fromKey];
    const toMeta = CURRENCY_TO_VND[toKey];
    if (fromMeta && toMeta && Number.isFinite(amount) && fromKey !== toKey) {
      const inVnd = amount * fromMeta.rate;
      const converted = inVnd / toMeta.rate;
      const formatted =
        toMeta.label === 'VNĐ'
          ? `${Math.round(converted).toLocaleString('vi-VN')} ₫`
          : `${formatVnNumber(converted)} ${toMeta.label}`;
      return {
        kind: 'currency',
        expression: `${formatVnNumber(amount)} ${fromMeta.label} → ${toMeta.label}`,
        result: formatted,
        copyValue: toMeta.label === 'VNĐ' ? String(Math.round(converted)) : String(Math.round(converted * 100) / 100),
        subtitle: 'Tỷ giá quy đổi tham khảo nhanh · Bấm để sao chép',
      };
    }
  }

  // 2. Temperature conversion: "37 c to f", "98.6 f sang c"
  const tempMatch = input.match(/^(-?\d+(?:[.,]\d+)?)\s*°?([cf])\s*(?:to|sang|ra|in|=|->)\s*°?([cf])$/i);
  if (tempMatch) {
    const val = Number(tempMatch[1].replace(',', '.'));
    const from = tempMatch[2].toLowerCase();
    const to = tempMatch[3].toLowerCase();
    if (from !== to && Number.isFinite(val)) {
      const res = from === 'c' ? (val * 9) / 5 + 32 : ((val - 32) * 5) / 9;
      const unitLabel = to === 'c' ? '°C' : '°F';
      return {
        kind: 'unit',
        expression: `${formatVnNumber(val)}°${from.toUpperCase()} → ${unitLabel}`,
        result: `${formatVnNumber(res)} ${unitLabel}`,
        copyValue: String(Math.round(res * 100) / 100),
        subtitle: 'Đổi nhiệt độ tức thì · Bấm để sao chép',
      };
    }
  }

  // 3. Length & Weight conversion: "5 km to m", "70 kg sang lb"
  const unitMatch = input.match(
    /^(\d+(?:[.,]\d+)?)\s*(mm|cm|m|km|in|inch|ft|mi|mile|mg|g|kg|lb|lbs|oz)\s*(?:to|sang|ra|in|=|->)\s*(mm|cm|m|km|in|inch|ft|mi|mile|mg|g|kg|lb|lbs|oz)$/i
  );
  if (unitMatch) {
    const amount = Number(unitMatch[1].replace(',', '.'));
    const from = unitMatch[2].toLowerCase();
    const to = unitMatch[3].toLowerCase();
    if (Number.isFinite(amount) && from !== to) {
      if (LENGTH_TO_M[from] && LENGTH_TO_M[to]) {
        const res = (amount * LENGTH_TO_M[from].factor) / LENGTH_TO_M[to].factor;
        return {
          kind: 'unit',
          expression: `${formatVnNumber(amount)} ${LENGTH_TO_M[from].label} → ${LENGTH_TO_M[to].label}`,
          result: `${formatVnNumber(res)} ${LENGTH_TO_M[to].label}`,
          copyValue: String(Math.round(res * 10000) / 10000),
          subtitle: 'Đổi đơn vị độ dài · Bấm để sao chép',
        };
      }
      if (WEIGHT_TO_G[from] && WEIGHT_TO_G[to]) {
        const res = (amount * WEIGHT_TO_G[from].factor) / WEIGHT_TO_G[to].factor;
        return {
          kind: 'unit',
          expression: `${formatVnNumber(amount)} ${WEIGHT_TO_G[from].label} → ${WEIGHT_TO_G[to].label}`,
          result: `${formatVnNumber(res)} ${WEIGHT_TO_G[to].label}`,
          copyValue: String(Math.round(res * 10000) / 10000),
          subtitle: 'Đổi đơn vị khối lượng · Bấm để sao chép',
        };
      }
    }
  }

  // 4. Instant Percentage phrase: "15% of 800000" or "20% của 500000"
  const pctMatch = input.match(/^(\d+(?:[.,]\d+)?)\s*%\s*(?:of|của)\s*(\d+(?:[.,]\d+)?)$/i);
  if (pctMatch) {
    const pct = Number(pctMatch[1].replace(',', '.'));
    const base = Number(pctMatch[2].replace(',', '.'));
    if (Number.isFinite(pct) && Number.isFinite(base)) {
      const res = (pct / 100) * base;
      return {
        kind: 'math',
        expression: `${pct}% của ${formatVnNumber(base)}`,
        result: `= ${formatVnNumber(res)}`,
        copyValue: String(Math.round(res * 10000) / 10000),
        subtitle: 'Máy tính nhanh trên thanh địa chỉ · Bấm để sao chép',
      };
    }
  }

  // 5. General Arithmetic Calculator: "125000*12", "(45+55)/2", "2^10"
  const mathVal = safeEvaluateMath(input);
  if (mathVal !== null) {
    const formatted = formatVnNumber(mathVal);
    return {
      kind: 'math',
      expression: input,
      result: `= ${formatted}`,
      copyValue: String(Math.round(mathVal * 10000) / 10000),
      subtitle: 'Máy tính nhanh · Bấm để sao chép kết quả',
    };
  }

  return null;
}

// Lightweight client-side cache for live search suggestions
const suggestCache = new Map<string, { items: string[]; ts: number }>();

export async function fetchOmniboxSuggestions(
  query: string,
  signal?: AbortSignal
): Promise<string[]> {
  const q = query.trim();
  if (q.length < 2 || q.length > 90) return [];
  if (/^https?:\/\//i.test(q) || /^[^\s]+\.[a-z]{2,}$/i.test(q)) return [];

  const key = q.toLowerCase();
  const cached = suggestCache.get(key);
  if (cached && Date.now() - cached.ts < 120_000) {
    return cached.items;
  }

  try {
    const resp = await fetch(`/api/suggest?q=${encodeURIComponent(q)}`, { signal });
    if (!resp.ok) return [];
    const data = (await resp.json()) as { suggestions?: string[] };
    const items = Array.isArray(data.suggestions) ? data.suggestions.slice(0, 5) : [];
    if (suggestCache.size > 100) suggestCache.clear();
    suggestCache.set(key, { items, ts: Date.now() });
    return items;
  } catch {
    return [];
  }
}
