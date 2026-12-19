// Instant Omnibox Intelligence: Safe Math Evaluator (zero eval), Currency & Unit Converter, & Live Search Suggest Cache

export interface OmniboxInstantAnswer {
  kind: 'math' | 'currency' | 'unit' | 'time';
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

const DATA_TO_BYTES: Record<string, { factor: number; label: string }> = {
  b: { factor: 1, label: 'B' },
  byte: { factor: 1, label: 'B' },
  kb: { factor: 1024, label: 'KB' },
  mb: { factor: 1024 ** 2, label: 'MB' },
  gb: { factor: 1024 ** 3, label: 'GB' },
  tb: { factor: 1024 ** 4, label: 'TB' },
};

const WORLD_TIME_CITIES: Array<{ aliases: string[]; label: string; tz: string }> = [
  { aliases: ['tokyo', 'nhật bản', 'nhat ban', 'japan', 'osaka'], label: 'Tokyo (Nhật Bản)', tz: 'Asia/Tokyo' },
  { aliases: ['seoul', 'hàn quốc', 'han quoc', 'korea'], label: 'Seoul (Hàn Quốc)', tz: 'Asia/Seoul' },
  { aliases: ['singapore', 'sing'], label: 'Singapore', tz: 'Asia/Singapore' },
  { aliases: ['bangkok', 'thái lan', 'thai lan', 'thailand'], label: 'Bangkok (Thái Lan)', tz: 'Asia/Bangkok' },
  { aliases: ['bắc kinh', 'bac kinh', 'beijing', 'shanghai', 'trung quốc', 'trung quoc', 'china'], label: 'Bắc Kinh (Trung Quốc)', tz: 'Asia/Shanghai' },
  { aliases: ['hà nội', 'ha noi', 'hanoi', 'việt nam', 'viet nam', 'vietnam', 'sài gòn', 'sai gon', 'hcm'], label: 'Việt Nam (GMT+7)', tz: 'Asia/Ho_Chi_Minh' },
  { aliases: ['new york', 'nyc', 'mỹ', 'my', 'usa', 'washington'], label: 'New York (Mỹ)', tz: 'America/New_York' },
  { aliases: ['los angeles', 'california', 'cali', 'san francisco', 'la'], label: 'Los Angeles (Mỹ)', tz: 'America/Los_Angeles' },
  { aliases: ['london', 'anh', 'uk'], label: 'London (Anh)', tz: 'Europe/London' },
  { aliases: ['paris', 'pháp', 'phap', 'france'], label: 'Paris (Pháp)', tz: 'Europe/Paris' },
  { aliases: ['berlin', 'đức', 'duc', 'germany'], label: 'Berlin (Đức)', tz: 'Europe/Berlin' },
  { aliases: ['sydney', 'úc', 'uc', 'australia', 'melbourne'], label: 'Sydney (Úc)', tz: 'Australia/Sydney' },
  { aliases: ['dubai', 'uae'], label: 'Dubai (UAE)', tz: 'Asia/Dubai' },
  { aliases: ['utc', 'gmt'], label: 'Giờ quốc tế (UTC)', tz: 'UTC' },
];

function formatVnNumber(val: number): string {
  if (!Number.isFinite(val)) return '';
  if (Math.abs(val) >= 1_000_000_000_000) return val.toExponential(4);
  const rounded = Math.round(val * 10000) / 10000;
  return rounded.toLocaleString('vi-VN', { maximumFractionDigits: 4 });
}

// Parse Vietnamese shorthand numbers: "4tr8" -> 4800000, "50tr" -> 50000000, "2.5 tỷ" -> 2500000000, "350k" -> 350000
function expandVietnameseShorthand(input: string): string {
  return input
    // "4tr8" or "4tr85" -> 4.8 * 1_000_000
    .replace(/(\d+)\s*(?:tr|triệu|trieu)\s*(\d+)/gi, (_m, whole, frac) => {
      const val = Number(`${whole}.${frac}`) * 1_000_000;
      return String(Math.round(val));
    })
    // "2tỷ5" or "2ty5" -> 2.5 * 1_000_000_000
    .replace(/(\d+)\s*(?:tỷ|ty|tỉ|ti)\s*(\d+)/gi, (_m, whole, frac) => {
      const val = Number(`${whole}.${frac}`) * 1_000_000_000;
      return String(Math.round(val));
    })
    // "2.5 tỷ" / "50tr" / "350k"
    .replace(/(\d+(?:[.,]\d+)?)\s*(tỷ|ty|tỉ|ti|triệu|trieu|tr|k|nghìn|nghin)\b/gi, (_m, numStr, unit) => {
      const n = Number(numStr.replace(',', '.'));
      if (!Number.isFinite(n)) return _m;
      const u = unit.toLowerCase();
      if (u === 'tỷ' || u === 'ty' || u === 'tỉ' || u === 'ti') return String(Math.round(n * 1_000_000_000));
      if (u === 'triệu' || u === 'trieu' || u === 'tr') return String(Math.round(n * 1_000_000));
      return String(Math.round(n * 1_000));
    });
}

function parseFlexibleNumber(raw: string): number {
  const expanded = expandVietnameseShorthand(raw.trim()).replace(/\s+/g, '');
  const n = Number(expanded.replace(',', '.'));
  return Number.isFinite(n) ? n : Number.NaN;
}

// Safe recursive-descent arithmetic parser supporting +, -, *, /, ^, %, and parentheses
function safeEvaluateMath(raw: string): number | null {
  const expr = expandVietnameseShorthand(raw)
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/,/g, '')
    .replace(/\s+/g, '');

  if (!expr || expr.length > 72) return null;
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
  if (!input || input.length > 90) return null;
  if (/^https?:\/\//i.test(input)) return null;

  // 0. World Time query: "giờ Tokyo", "gio New York", "time in London", "mấy giờ ở Seoul"
  const timeMatch = input.match(/^(?:mấy\s+)?(?:giờ|gio|time)(?:\s+(?:ở|o|tại|tai|in|at))?\s+(.+)$/i);
  if (timeMatch) {
    const cityQuery = timeMatch[1].trim().toLowerCase();
    const matchedCity = WORLD_TIME_CITIES.find((c) =>
      c.aliases.some((alias) => cityQuery === alias || cityQuery.includes(alias))
    );
    if (matchedCity) {
      try {
        const now = new Date();
        const timeStr = new Intl.DateTimeFormat('vi-VN', {
          timeZone: matchedCity.tz,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(now);
        const dateStr = new Intl.DateTimeFormat('vi-VN', {
          timeZone: matchedCity.tz,
          weekday: 'short',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }).format(now);
        return {
          kind: 'time',
          expression: `Giờ hiện tại · ${matchedCity.label}`,
          result: timeStr,
          copyValue: `${timeStr} (${matchedCity.label})`,
          subtitle: `${dateStr} · Múi giờ ${matchedCity.tz} · Bấm để sao chép`,
        };
      } catch {
        // Fallback if Intl timezone unavailable
      }
    }
  }

  // Expand Vietnamese shorthand for currency/unit/math checks ("50tr vnd to usd", "4tr8 + 350k")
  const normalizedInput = expandVietnameseShorthand(input);

  // 1. Currency conversion: "100 usd to vnd", "50tr vnd sang usd", "$49 to vnd"
  const currMatch = normalizedInput.match(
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
  const tempMatch = normalizedInput.match(/^(-?\d+(?:[.,]\d+)?)\s*°?([cf])\s*(?:to|sang|ra|in|=|->)\s*°?([cf])$/i);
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

  // 3. Data size conversion: "512 mb to gb", "2 tb sang gb", "4096 kb ra mb"
  const dataMatch = normalizedInput.match(
    /^(\d+(?:[.,]\d+)?)\s*(b|byte|kb|mb|gb|tb)\s*(?:to|sang|ra|in|=|->)\s*(b|byte|kb|mb|gb|tb)$/i
  );
  if (dataMatch) {
    const amount = Number(dataMatch[1].replace(',', '.'));
    const from = dataMatch[2].toLowerCase();
    const to = dataMatch[3].toLowerCase();
    if (Number.isFinite(amount) && from !== to && DATA_TO_BYTES[from] && DATA_TO_BYTES[to]) {
      const res = (amount * DATA_TO_BYTES[from].factor) / DATA_TO_BYTES[to].factor;
      return {
        kind: 'unit',
        expression: `${formatVnNumber(amount)} ${DATA_TO_BYTES[from].label} → ${DATA_TO_BYTES[to].label}`,
        result: `${formatVnNumber(res)} ${DATA_TO_BYTES[to].label}`,
        copyValue: String(Math.round(res * 10000) / 10000),
        subtitle: 'Đổi dung lượng dữ liệu (1024) · Bấm để sao chép',
      };
    }
  }

  // 4. Length & Weight conversion: "5 km to m", "70 kg sang lb"
  const unitMatch = normalizedInput.match(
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

  // 5. Instant Percentage phrase: "15% of 4tr8" or "20% của 50tr"
  const pctMatch = input.match(/^(\d+(?:[.,]\d+)?)\s*%\s*(?:of|của|cua)\s*(.+)$/i);
  if (pctMatch) {
    const pct = Number(pctMatch[1].replace(',', '.'));
    const base = parseFlexibleNumber(pctMatch[2]);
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

  // 6. General Arithmetic Calculator (supports VN shorthand like "4tr8 + 350k", "50tr / 12"): "125000*12", "(45+55)/2", "2^10"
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
