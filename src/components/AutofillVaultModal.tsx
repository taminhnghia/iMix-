import React, { useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileCheck2,
  Plus,
  Trash2,
  User,
  Wand2,
  X,
} from 'lucide-react';
import {
  formatInvoiceBlock,
  type AutofillProfile,
  type AutofillProfileType,
} from '../lib/autofillVault';

interface AutofillVaultModalProps {
  open: boolean;
  profiles: AutofillProfile[];
  canAutoInject: boolean;
  onClose: () => void;
  onSaveProfile: (profile: AutofillProfile) => void;
  onDeleteProfile: (id: string) => void;
  onAutoFillPage: (profile: AutofillProfile) => void;
}

const EMPTY_FORM: Omit<AutofillProfile, 'id' | 'updatedAtMs'> = {
  label: '',
  type: 'business',
  fullName: '',
  companyName: '',
  taxId: '',
  email: '',
  phone: '',
  address: '',
  bankName: '',
  bankAccount: '',
  bankOwner: '',
  website: '',
};

export const AutofillVaultModal: React.FC<AutofillVaultModalProps> = ({
  open,
  profiles,
  canAutoInject,
  onClose,
  onSaveProfile,
  onDeleteProfile,
  onAutoFillPage,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [hideSensitive, setHideSensitive] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const maskValue = (val: string) => {
    if (!val) return '';
    if (!hideSensitive) return val;
    if (val.length <= 4) return '••••';
    return `${val.slice(0, 3)}••••${val.slice(-3)}`;
  };

  const copyText = (key: string, text: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const startCreate = (type: AutofillProfileType) => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, type });
    setShowForm(true);
  };

  const startEdit = (p: AutofillProfile) => {
    setEditingId(p.id);
    setForm({
      label: p.label,
      type: p.type,
      fullName: p.fullName,
      companyName: p.companyName,
      taxId: p.taxId,
      email: p.email,
      phone: p.phone,
      address: p.address,
      bankName: p.bankName,
      bankAccount: p.bankAccount,
      bankOwner: p.bankOwner,
      website: p.website,
    });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      form.label.trim() ||
      (form.type === 'business'
        ? form.companyName.trim() || 'Hồ sơ Doanh nghiệp'
        : form.fullName.trim() || 'Hồ sơ Cá nhân');
    onSaveProfile({
      ...form,
      label,
      id: editingId || `af-${Date.now()}`,
      updatedAtMs: Date.now(),
    });
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold">
                Kho Hồ sơ Điền Biểu Mẫu 1 Chạm (Smart Autofill)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Lưu cục bộ MST, địa chỉ xuất hóa đơn, STK ngân hàng, thông tin cá nhân
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHideSensitive((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
              title="Ẩn/hiện MST và số tài khoản khi có người ngồi cạnh"
            >
              {hideSensitive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {hideSensitive ? 'Hiện số' : 'Che số'}
            </button>
            <button
              type="button"
              onClick={() => startCreate('business')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm hồ sơ
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">
                  {editingId ? 'Chỉnh sửa hồ sơ' : 'Tạo hồ sơ điền nhanh mới'}
                </span>
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, type: 'business' }))}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                      form.type === 'business' ? 'bg-indigo-600 text-white' : 'text-slate-500'
                    }`}
                  >
                    Doanh nghiệp
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, type: 'personal' }))}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                      form.type === 'personal' ? 'bg-indigo-600 text-white' : 'text-slate-500'
                    }`}
                  >
                    Cá nhân
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={form.label}
                  onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                  placeholder="Tên gợi nhớ (VD: Hóa đơn Công ty A, Hồ sơ Cá nhân)"
                  className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                />
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  placeholder="Họ và tên người liên hệ"
                  className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                />
                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
                  placeholder="Tên Công ty / Tổ chức"
                  className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                />
                <input
                  type="text"
                  value={form.taxId}
                  onChange={(e) => setForm((f) => ({ ...f, taxId: e.target.value }))}
                  placeholder="Mã số thuế (MST) / CCCD"
                  className="px-3 py-2 rounded-xl text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="Email (nhận HĐĐT / đăng ký)"
                  className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                />
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="Số điện thoại"
                  className="px-3 py-2 rounded-xl text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                />
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="Địa chỉ xuất hóa đơn / giao hàng"
                  className="sm:col-span-2 px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                />
                <input
                  type="text"
                  value={form.bankName}
                  onChange={(e) => setForm((f) => ({ ...f, bankName: e.target.value }))}
                  placeholder="Ngân hàng (VD: Vietcombank, Techcombank)"
                  className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                />
                <input
                  type="text"
                  value={form.bankAccount}
                  onChange={(e) => setForm((f) => ({ ...f, bankAccount: e.target.value }))}
                  placeholder="Số tài khoản ngân hàng"
                  className="px-3 py-2 rounded-xl text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                />
                <input
                  type="text"
                  value={form.bankOwner}
                  onChange={(e) => setForm((f) => ({ ...f, bankOwner: e.target.value }))}
                  placeholder="Chủ tài khoản (IN HOA KHÔNG DẤU)"
                  className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                />
                <input
                  type="text"
                  value={form.website}
                  onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                  placeholder="Website (VD: https://imix.asia)"
                  className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  Lưu hồ sơ cục bộ
                </button>
              </div>
            </form>
          )}

          {/* Saved Profiles */}
          <div className="space-y-3">
            {profiles.map((p) => {
              const fields: Array<{ key: string; label: string; value: string; sensitive?: boolean }> = [
                { key: 'company', label: 'Đơn vị', value: p.companyName },
                { key: 'tax', label: 'MST / CCCD', value: p.taxId, sensitive: true },
                { key: 'name', label: 'Họ tên', value: p.fullName },
                { key: 'email', label: 'Email', value: p.email },
                { key: 'phone', label: 'SĐT', value: p.phone },
                { key: 'address', label: 'Địa chỉ', value: p.address },
                {
                  key: 'bank',
                  label: 'Ngân hàng',
                  value: p.bankAccount
                    ? `${p.bankAccount}${p.bankName ? ` · ${p.bankName}` : ''}`
                    : '',
                  sensitive: true,
                },
              ].filter((f) => Boolean(f.value));

              return (
                <div
                  key={p.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          p.type === 'business'
                            ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400'
                            : 'bg-sky-500/12 text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        {p.type === 'business' ? (
                          <Building2 className="w-3.5 h-3.5" />
                        ) : (
                          <User className="w-3.5 h-3.5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-xs font-semibold truncate">{p.label}</h3>
                        <p className="text-[10px] text-slate-500">
                          {p.type === 'business' ? 'Hồ sơ Doanh nghiệp / Xuất hóa đơn' : 'Hồ sơ Cá nhân'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {canAutoInject && (
                        <button
                          type="button"
                          onClick={() => {
                            onAutoFillPage(p);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
                          title="Tự động điền thông tin này vào các ô form trên trang web đang mở"
                        >
                          <Wand2 className="w-3 h-3" />
                          Điền vào form trang
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => copyText(`block-${p.id}`, formatInvoiceBlock(p))}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                      >
                        {copiedKey === `block-${p.id}` ? (
                          <Check className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {copiedKey === `block-${p.id}` ? 'Đã chép bộ' : 'Chép trọn bộ'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="px-2 py-1.5 rounded-lg text-[11px] font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProfile(p.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                        title="Xóa hồ sơ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {fields.map((f) => {
                      const copyId = `${p.id}-${f.key}`;
                      return (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => copyText(copyId, f.value)}
                          title="Bấm để sao chép nhanh"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 hover:bg-sky-50 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2 text-left transition-colors"
                        >
                          <div className="min-w-0">
                            <span className="text-[10px] text-slate-400 block">{f.label}</span>
                            <span className="text-xs font-medium truncate block">
                              {f.sensitive ? maskValue(f.value) : f.value}
                            </span>
                          </div>
                          {copiedKey === copyId ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <Copy className="w-3 h-3 text-slate-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
