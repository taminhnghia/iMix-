import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  ListTree,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Table2,
  X,
} from 'lucide-react';

interface ExtractedTable {
  title: string;
  headers: string[];
  rows: string[][];
}

interface ExtractedPayload {
  url: string;
  title: string;
  tables: ExtractedTable[];
  emails: string[];
  phones: string[];
  images: Array<{ src: string; alt: string }>;
  headings: Array<{ level: string; text: string }>;
  files: Array<{ text: string; url: string; ext: string }>;
  loadTimeMs: number;
}

interface PageExtractorModalProps {
  open: boolean;
  pageUrl: string;
  pageTitle: string;
  onClose: () => void;
  onOpenUrl: (url: string) => void;
  onCopySuccess?: (msg: string) => void;
}

type ExtractTab = 'tables' | 'contacts' | 'images' | 'outline';

function tableToCsv(table: ExtractedTable): string {
  const esc = (v: string) => `"${(v || '').replace(/"/g, '""')}"`;
  const lines: string[] = [];
  if (table.headers.length > 0) {
    lines.push(table.headers.map(esc).join(','));
  }
  for (const row of table.rows) {
    lines.push(row.map(esc).join(','));
  }
  return `\uFEFF${lines.join('\n')}`;
}

function tableToTsv(table: ExtractedTable): string {
  const clean = (v: string) => (v || '').replace(/[\t\r\n]+/g, ' ').trim();
  const lines: string[] = [];
  if (table.headers.length > 0) {
    lines.push(table.headers.map(clean).join('\t'));
  }
  for (const row of table.rows) {
    lines.push(row.map(clean).join('\t'));
  }
  return lines.join('\n');
}

export const PageExtractorModal: React.FC<PageExtractorModalProps> = ({
  open,
  pageUrl,
  pageTitle,
  onClose,
  onOpenUrl,
  onCopySuccess,
}) => {
  const [activeTab, setActiveTab] = useState<ExtractTab>('tables');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ExtractedPayload | null>(null);
  const [filter, setFilter] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchExtract = async (urlToScan: string) => {
    if (!/^https?:\/\//i.test(urlToScan)) {
      setError('Hãy mở một trang web (http/https) để trích xuất bảng, SĐT, Email và hình ảnh.');
      setData(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(`/api/extract?url=${encodeURIComponent(urlToScan)}`);
      const json = (await resp.json()) as ExtractedPayload & { error?: string };
      if (!resp.ok || json.error) {
        setError(json.error || 'Không thể trích xuất dữ liệu từ trang này.');
        setData(null);
      } else {
        setData(json);
        // Smart default tab: pick first populated tab so user immediately sees value
        if (json.tables.length > 0) setActiveTab('tables');
        else if (json.emails.length + json.phones.length > 0) setActiveTab('contacts');
        else if (json.images.length > 0) setActiveTab('images');
        else setActiveTab('outline');
      }
    } catch {
      setError('Lỗi kết nối khi phân tích trang web.');
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setFilter('');
    void fetchExtract(pageUrl);
  }, [open, pageUrl]);

  const copyText = (key: string, text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    onCopySuccess?.(label);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const downloadCsv = (table: ExtractedTable, idx: number) => {
    const csv = tableToCsv(table);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `imix-table-${idx + 1}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(blobUrl);
    onCopySuccess?.(`Đã xuất ${table.title} thành file CSV (mở được bằng Excel/NexoERP)`);
  };

  const q = filter.trim().toLowerCase();

  const filteredContacts = useMemo(() => {
    if (!data) return { emails: [], phones: [] };
    return {
      emails: q ? data.emails.filter((e) => e.toLowerCase().includes(q)) : data.emails,
      phones: q ? data.phones.filter((p) => p.toLowerCase().includes(q)) : data.phones,
    };
  }, [data, q]);

  const filteredImages = useMemo(() => {
    if (!data) return [];
    return q
      ? data.images.filter(
          (i) => i.alt.toLowerCase().includes(q) || i.src.toLowerCase().includes(q)
        )
      : data.images;
  }, [data, q]);

  if (!open) return null;

  const contactCount = (data?.emails.length || 0) + (data?.phones.length || 0);
  const outlineCount = (data?.headings.length || 0) + (data?.files.length || 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
      >
        {/* Top Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold truncate">
                Trích xuất dữ liệu thông minh
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                {data?.title || pageTitle || pageUrl}
                {data ? ` · ${data.loadTimeMs}ms` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() => void fetchExtract(pageUrl)}
              title="Quét lại trang hiện tại"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Quét lại
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Segmented Navigation + Search Filter */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
            {(
              [
                { id: 'tables', label: 'Bảng Excel', count: data?.tables.length || 0, icon: Table2 },
                { id: 'contacts', label: 'SĐT & Email', count: contactCount, icon: Phone },
                { id: 'images', label: 'Hình ảnh', count: data?.images.length || 0, icon: ImageIcon },
                { id: 'outline', label: 'Mục lục & Tệp', count: outlineCount, icon: ListTree },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors tabular-nums ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  <span className="text-[10px] opacity-70">({tab.count})</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Lọc kết quả..."
              className="w-full h-8 pl-8 pr-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading && (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-sky-500" />
              <p className="text-xs font-medium">Đang phân tích cấu trúc bảng, liên hệ & hình ảnh trên trang...</p>
            </div>
          )}

          {!loading && error && (
            <div className="py-12 text-center space-y-2 max-w-md mx-auto">
              <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">{error}</p>
              <p className="text-xs text-slate-500">
                Một số trang yêu cầu đăng nhập nội bộ có thể cần bạn sao chép trực tiếp trên trang.
              </p>
            </div>
          )}

          {!loading && data && activeTab === 'tables' && (
            <div className="space-y-4">
              {data.tables.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  Không phát hiện thẻ bảng dữ liệu (&lt;table&gt;) nào trên trang này.
                </div>
              ) : (
                data.tables.map((tbl, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
                  >
                    <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-semibold tabular-nums">
                        {tbl.title}{' '}
                        <span className="font-normal text-slate-500">
                          · {tbl.rows.length} dòng
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            copyText(`tbl-${idx}`, tableToTsv(tbl), 'Đã sao chép bảng — dán thẳng vào Excel/Google Sheets!')
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {copiedKey === `tbl-${idx}` ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          Chép dán Excel
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadCsv(tbl, idx)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-sky-600 hover:bg-sky-700 text-white"
                        >
                          <Download className="w-3 h-3" />
                          Tải .CSV
                        </button>
                      </div>
                    </div>
                    <div className="overflow-x-auto max-h-64">
                      <table className="w-full text-left text-xs border-collapse">
                        {tbl.headers.length > 0 && (
                          <thead className="bg-slate-50/80 dark:bg-slate-900 sticky top-0">
                            <tr>
                              {tbl.headers.map((h, hIdx) => (
                                <th
                                  key={hIdx}
                                  className="px-3 py-2 font-semibold border-b border-slate-200 dark:border-slate-800 whitespace-nowrap"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                        )}
                        <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                          {tbl.rows.slice(0, 25).map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                            >
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="px-3 py-2 align-top max-w-[260px] truncate">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {!loading && data && activeTab === 'contacts' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    <Phone className="w-3.5 h-3.5 text-emerald-500" />
                    Số điện thoại ({filteredContacts.phones.length})
                  </span>
                  {filteredContacts.phones.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          'all-phones',
                          filteredContacts.phones.join('\n'),
                          `Đã sao chép ${filteredContacts.phones.length} số điện thoại`
                        )
                      }
                      className="text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      Chép tất cả
                    </button>
                  )}
                </div>
                {filteredContacts.phones.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">Không tìm thấy số điện thoại nào.</p>
                ) : (
                  <div className="space-y-1.5 max-h-72 overflow-y-auto">
                    {filteredContacts.phones.map((phone) => (
                      <div
                        key={phone}
                        className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs font-mono tabular-nums"
                      >
                        <span className="truncate">{phone}</span>
                        <button
                          type="button"
                          onClick={() => copyText(`ph-${phone}`, phone, `Đã sao chép ${phone}`)}
                          className="p-1 text-slate-400 hover:text-sky-500"
                        >
                          {copiedKey === `ph-${phone}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    <Mail className="w-3.5 h-3.5 text-sky-500" />
                    Địa chỉ Email ({filteredContacts.emails.length})
                  </span>
                  {filteredContacts.emails.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          'all-emails',
                          filteredContacts.emails.join('\n'),
                          `Đã sao chép ${filteredContacts.emails.length} địa chỉ email`
                        )
                      }
                      className="text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      Chép tất cả
                    </button>
                  )}
                </div>
                {filteredContacts.emails.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">Không tìm thấy địa chỉ email nào.</p>
                ) : (
                  <div className="space-y-1.5 max-h-72 overflow-y-auto">
                    {filteredContacts.emails.map((email) => (
                      <div
                        key={email}
                        className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs font-mono"
                      >
                        <span className="truncate">{email}</span>
                        <button
                          type="button"
                          onClick={() => copyText(`em-${email}`, email, `Đã sao chép ${email}`)}
                          className="p-1 text-slate-400 hover:text-sky-500"
                        >
                          {copiedKey === `em-${email}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {!loading && data && activeTab === 'images' && (
            <div>
              {filteredImages.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  Không tìm thấy hình ảnh phù hợp trên trang này.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {filteredImages.map((img, idx) => (
                    <div
                      key={`${img.src}-${idx}`}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950/60 flex flex-col"
                    >
                      <div className="aspect-video bg-slate-100 dark:bg-slate-900 overflow-hidden flex items-center justify-center">
                        <img
                          src={img.src}
                          alt={img.alt || `Ảnh ${idx + 1}`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-2 flex items-center justify-between gap-1.5">
                        <span className="text-[10px] text-slate-500 truncate flex-1">
                          {img.alt || `Ảnh #${idx + 1}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(`img-${idx}`, img.src, 'Đã sao chép link ảnh')}
                          title="Chép đường dẫn ảnh"
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500"
                        >
                          {copiedKey === `img-${idx}` ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onOpenUrl(img.src);
                            onClose();
                          }}
                          title="Mở ảnh gốc"
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!loading && data && activeTab === 'outline' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    <ListTree className="w-3.5 h-3.5 text-sky-500" />
                    Mục lục bài viết ({data.headings.length})
                  </span>
                  {data.headings.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          'toc',
                          data.headings.map((h) => `${h.level.toUpperCase()}: ${h.text}`).join('\n'),
                          'Đã sao chép mục lục bài viết'
                        )
                      }
                      className="text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      Chép mục lục
                    </button>
                  )}
                </div>
                {data.headings.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">Trang không có tiêu đề H1–H3 rõ ràng.</p>
                ) : (
                  <div className="space-y-1 max-h-72 overflow-y-auto">
                    {data.headings.map((h, i) => (
                      <div
                        key={i}
                        className={`text-xs py-1 ${
                          h.level === 'h1'
                            ? 'font-semibold text-slate-900 dark:text-white'
                            : h.level === 'h2'
                            ? 'pl-2 font-medium text-slate-700 dark:text-slate-200'
                            : 'pl-5 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {h.text}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <FileText className="w-3.5 h-3.5 text-violet-500" />
                  Tệp tài liệu & Link tải ({data.files.length})
                </span>
                {data.files.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">Không phát hiện tệp PDF/Excel/Word/ZIP trực tiếp.</p>
                ) : (
                  <div className="space-y-1.5 max-h-72 overflow-y-auto">
                    {data.files.map((f, i) => (
                      <div
                        key={`${f.url}-${i}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium truncate">{f.text}</p>
                          <p className="text-[10px] font-mono text-slate-500 truncate">{f.ext} · {f.url}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onOpenUrl(f.url);
                            onClose();
                          }}
                          className="px-2 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-semibold shrink-0"
                        >
                          Mở / Tải
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
