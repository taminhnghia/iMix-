export type AutofillProfileType = 'business' | 'personal';

export interface AutofillProfile {
  id: string;
  label: string;
  type: AutofillProfileType;
  fullName: string;
  companyName: string;
  taxId: string;
  email: string;
  phone: string;
  address: string;
  bankName: string;
  bankAccount: string;
  bankOwner: string;
  website: string;
  updatedAtMs: number;
}

const AUTOFILL_STORAGE_KEY = 'imix_autofill_profiles_v1';

export const STARTER_AUTOFILL_PROFILES: AutofillProfile[] = [
  {
    id: 'af-business-sample',
    label: 'Hồ sơ Xuất Hóa Đơn Công Ty',
    type: 'business',
    fullName: '',
    companyName: 'CÔNG TY TNHH GIẢI PHÁP CÔNG NGHỆ IMIX',
    taxId: '0316888999',
    email: 'ketoan@imix.asia',
    phone: '0909 000 000',
    address: 'TP. Hồ Chí Minh, Việt Nam',
    bankName: 'Vietcombank',
    bankAccount: '',
    bankOwner: 'CONG TY TNHH GIAI PHAP CONG NGHE IMIX',
    website: 'https://imix.asia',
    updatedAtMs: Date.now(),
  },
];

export function loadAutofillProfiles(): AutofillProfile[] {
  try {
    const raw = localStorage.getItem(AUTOFILL_STORAGE_KEY);
    if (!raw) return STARTER_AUTOFILL_PROFILES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return STARTER_AUTOFILL_PROFILES;
    return parsed as AutofillProfile[];
  } catch {
    return STARTER_AUTOFILL_PROFILES;
  }
}

export function saveAutofillProfiles(items: AutofillProfile[]): void {
  try {
    localStorage.setItem(AUTOFILL_STORAGE_KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // ignore storage errors
  }
}

export function formatInvoiceBlock(p: AutofillProfile): string {
  const lines: string[] = [];
  if (p.companyName) lines.push(`Đơn vị: ${p.companyName}`);
  if (p.taxId) lines.push(`Mã số thuế: ${p.taxId}`);
  if (p.address) lines.push(`Địa chỉ: ${p.address}`);
  if (p.email) lines.push(`Email nhận HĐĐT: ${p.email}`);
  if (p.phone) lines.push(`SĐT liên hệ: ${p.phone}`);
  if (p.bankAccount) {
    lines.push(
      `STK: ${p.bankAccount}${p.bankName ? ` (${p.bankName})` : ''}${p.bankOwner ? ` - ${p.bankOwner}` : ''}`
    );
  }
  return lines.join('\n');
}
