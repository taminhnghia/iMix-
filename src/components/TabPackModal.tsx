import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FolderPlus,
  Link2,
  Package,
  Share2,
  Upload,
  X,
} from 'lucide-react';
import {
  decodeTabPackInput,
  encodeTabPackShareUrl,
  type TabPackLink,
  type TabPackPayload,
} from '../lib/powerTools';

interface OpenTabSource {
  id: string;
  title: string;
  url: string;
}

interface TabPackModalProps {
  open: boolean;
  openTabs: OpenTabSource[];
  incomingPack?: TabPackPayload | null;
  onClose: () => void;
  onLaunchPack: (pack: TabPackPayload, asTabGroup: boolean) => void;
}

export const TabPackModal: React.FC<TabPackModalProps> = ({
  open,
  openTabs,
  incomingPack,
  onClose,
  onLaunchPack,
}) => {
  const [mode, setMode] = useState<'create' | 'import'>('create');
  const [packName, setPackName] = useState('Bộ tài liệu iMix');
  const [packDesc, setPackDesc] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadedFile, setDownloadedFile] = useState(false);

  // Import state
  const [importInput, setImportInput] = useState('');
  const [parsedPack, setParsedPack] = useState<TabPackPayload | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [openAsGroup, setOpenAsGroup] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const webTabs = openTabs.filter((t) => /^https?:\/\//i.test(t.url));

  useEffect(() => {
    if (!open) return;
    if (incomingPack) {
      setMode('import');
      setParsedPack(incomingPack);
      setImportError(null);
    } else {
      setMode(webTabs.length > 0 ? 'create' : 'import');
      setSelectedIds(webTabs.map((t) => t.id));
    }
  }, [open, incomingPack]);

  if (!open) return null;

  const selectedLinks: TabPackLink[] = webTabs
    .filter((t) => selectedIds.includes(t.id))
    .map((t) => ({ title: t.title || t.url, url: t.url }));

  const buildCurrentPack = (): TabPackPayload => ({
    name: packName.trim() || 'Gói Tab iMix',
    description: packDesc.trim() || undefined,
    createdAtMs: Date.now(),
    tabs: selectedLinks,
  });

  const handleToggleTab = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopyShareLink = () => {
    if (selectedLinks.length === 0) return;
    const shareUrl = encodeTabPackShareUrl(buildCurrentPack());
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleDownloadFile = () => {
    if (selectedLinks.length === 0) return;
    const pack = buildCurrentPack();
    const blob = new Blob([JSON.stringify(pack, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeSlug = pack.name
      .toLowerCase()
      .replace(/[^a-z0-9\u00C0-\u024F\u1E00-\u1EFF]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'imix-pack';
    a.href = url;
    a.download = `${safeSlug}.imix`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloadedFile(true);
    setTimeout(() => setDownloadedFile(false), 2000);
  };

  const handleDecodeText = (raw: string) => {
    setImportInput(raw);
    if (!raw.trim()) {
      setParsedPack(null);
      setImportError(null);
      return;
    }
    const decoded = decodeTabPackInput(raw);
    if (decoded) {
      setParsedPack(decoded);
      setImportError(null);
    } else {
      setParsedPack(null);
      setImportError('Không nhận diện được link ?pack=... hoặc dữ liệu .imix hợp lệ.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      handleDecodeText(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[86vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-violet-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Package className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold truncate">
                Gói Tab Chia Sẻ (.imix Playbook)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Đóng gói nhiều trang web thành 1 link hoặc file .imix để gửi cho đồng đội
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="px-5 pt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('create')}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'create'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            Tạo gói chia sẻ ({webTabs.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('import')}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'import'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            Mở gói .imix / Dán link
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {mode === 'create' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Tên gói Tab
                  </label>
                  <input
                    type="text"
                    value={packName}
                    onChange={(e) => setPackName(e.target.value)}
                    placeholder="VD: Tài liệu Onboarding Nhân sự mới"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Mô tả ngắn (tuỳ chọn)
                  </label>
                  <input
                    type="text"
                    value={packDesc}
                    onChange={(e) => setPackDesc(e.target.value)}
                    placeholder="VD: 5 trang báo giá & thiết kế"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    Chọn các Tab muốn đóng gói ({selectedLinks.length}/{webTabs.length})
                  </span>
                  {webTabs.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIds(
                          selectedIds.length === webTabs.length ? [] : webTabs.map((t) => t.id)
                        )
                      }
                      className="text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      {selectedIds.length === webTabs.length ? 'Bỏ chọn hết' : 'Chọn tất cả'}
                    </button>
                  )}
                </div>

                {webTabs.length === 0 ? (
                  <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-1.5">
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Chưa có tab web nào đang mở trong không gian này.
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Hãy mở vài trang web trước, sau đó quay lại đây để đóng gói thành 1 link chia sẻ.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {webTabs.map((t) => {
                      const checked = selectedIds.includes(t.id);
                      return (
                        <label
                          key={t.id}
                          className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                            checked
                              ? 'bg-sky-50/70 dark:bg-sky-500/10 border-sky-300/80 dark:border-sky-500/30'
                              : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-800'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleTab(t.id)}
                            className="accent-sky-600"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold truncate">{t.title || t.url}</p>
                            <p className="text-[10px] text-slate-500 truncate font-mono">{t.url}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Export Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={selectedLinks.length === 0}
                  onClick={handleCopyShareLink}
                  className="py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  {copiedLink ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
                  {copiedLink ? 'Đã chép Link chia sẻ!' : 'Chép Link chia sẻ (?pack=...)'}
                </button>
                <button
                  type="button"
                  disabled={selectedLinks.length === 0}
                  onClick={handleDownloadFile}
                  className="py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {downloadedFile ? <Check className="w-4 h-4 text-emerald-400" /> : <Download className="w-4 h-4" />}
                  {downloadedFile ? 'Đã tải file .imix!' : 'Tải xuống file .imix'}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Nhập từ file .imix hoặc dán link chia sẻ</span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-semibold"
                  >
                    <Upload className="w-3.5 h-3.5 text-sky-500" />
                    Chọn file .imix
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".imix,.json,application/json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>

                <textarea
                  rows={3}
                  value={importInput}
                  onChange={(e) => handleDecodeText(e.target.value)}
                  placeholder="Dán link dạng https://imix.asia/?pack=... hoặc nội dung file .imix vào đây..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/40 resize-none"
                />

                {importError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{importError}</p>
                )}
              </div>

              {parsedPack && (
                <div className="rounded-xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/60 dark:bg-sky-500/10 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                        {parsedPack.name}
                      </h4>
                      {parsedPack.description && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                          {parsedPack.description}
                        </p>
                      )}
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-bold shrink-0">
                      {parsedPack.tabs.length} trang
                    </span>
                  </div>

                  <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
                    {parsedPack.tabs.map((item, idx) => (
                      <div
                        key={`${item.url}-${idx}`}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-slate-200/70 dark:border-slate-800"
                      >
                        <ExternalLink className="w-3 h-3 text-sky-500 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium truncate">{item.title}</p>
                          <p className="text-[10px] text-slate-500 truncate font-mono">{item.url}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={openAsGroup}
                      onChange={(e) => setOpenAsGroup(e.target.checked)}
                      className="accent-sky-600"
                    />
                    Tự động gom toàn bộ vào một Nhóm Tab riêng có gắn màu
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onLaunchPack(parsedPack, openAsGroup);
                        onClose();
                      }}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
                    >
                      <FolderPlus className="w-4 h-4" />
                      Mở ngay {parsedPack.tabs.length} trang này
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const url = encodeTabPackShareUrl(parsedPack);
                        navigator.clipboard?.writeText(url).catch(() => {});
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 1800);
                      }}
                      title="Chép lại link chia sẻ"
                      className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {copiedLink ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Copy className="w-4 h-4 text-slate-500" />
                      )}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
