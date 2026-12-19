import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileArchive,
  Upload,
  X,
} from 'lucide-react';
import {
  type ImixBrowserBackup,
  parseAndValidateBackup,
} from '../lib/browserBackup';
import { useLanguage } from '../contexts/LanguageContext';

interface BackupRestoreModalProps {
  open: boolean;
  counts: {
    bookmarks: number;
    flashcards: number;
    notes: number;
    autofillProfiles: number;
    zapperRules: number;
  };
  onClose: () => void;
  onExportBackup: () => void;
  onImportBackup: (data: ImixBrowserBackup, mode: 'merge' | 'replace') => Promise<void>;
}

export const BackupRestoreModal: React.FC<BackupRestoreModalProps> = ({
  open,
  counts,
  onClose,
  onExportBackup,
  onImportBackup,
}) => {
  const { t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [parsedBackup, setParsedBackup] = useState<ImixBrowserBackup | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setParsedBackup(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = parseAndValidateBackup(text);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setParsedBackup(res.data);
    } catch {
      setError(t('Không thể đọc tệp đã chọn.', 'Could not read the selected file.'));
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyImport = async () => {
    if (!parsedBackup || importing) return;
    setImporting(true);
    setError(null);
    try {
      await onImportBackup(parsedBackup, importMode);
      setParsedBackup(null);
      onClose();
    } catch {
      setError(t('Không thể khôi phục dữ liệu lúc này. Vui lòng thử lại.', 'Could not restore data right now. Please try again.'));
    } finally {
      setImporting(false);
    }
  };

  const previewZapperCount = parsedBackup
    ? Object.values(parsedBackup.zapperRules).reduce((s, arr) => s + arr.length, 0)
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <FileArchive className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-display text-sm font-semibold">
                {t('Sao lưu & Khôi phục cấu hình', 'Backup & Restore Profile')}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('1 tệp .imix-backup.json cho toàn bộ dữ liệu cá nhân', '1 .imix-backup.json file for all personal browser data')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Đóng', 'Close')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {/* Export Card */}
          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/50">
            <div className="space-y-1">
              <p className="font-semibold text-slate-900 dark:text-white">
                {t('Xuất bản sao lưu hiện tại', 'Export Current Backup')}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {t(
                  `${counts.bookmarks} dấu trang · ${counts.flashcards} flashcards · ${counts.notes} ghi chú · ${counts.autofillProfiles} hồ sơ điền nhanh · ${counts.zapperRules} quy tắc Zapper`,
                  `${counts.bookmarks} bookmarks · ${counts.flashcards} flashcards · ${counts.notes} notes · ${counts.autofillProfiles} autofill profiles · ${counts.zapperRules} Zapper rules`
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onExportBackup}
              className="w-full py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              {t('Tải tệp .imix-backup.json', 'Download .imix-backup.json')}
            </button>
          </div>

          {/* Import Card */}
          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 space-y-3">
            <div className="space-y-1">
              <p className="font-semibold text-slate-900 dark:text-white">
                {t('Khôi phục từ tệp sao lưu', 'Restore from Backup File')}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('Kiểm tra an toàn định dạng & đường dẫn trước khi áp dụng', 'Validates schema & URL safety before applying')}
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.imix-backup"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-sky-950/30 font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-sky-500" />
              {t('Chọn tệp .imix-backup.json', 'Choose .imix-backup.json file')}
            </button>

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 flex items-center gap-2 text-[11px]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {parsedBackup && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-2.5">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{t('Tệp hợp lệ — sẵn sàng khôi phục', 'Valid backup — ready to restore')}</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                  {t(
                    `${parsedBackup.bookmarks.length} dấu trang · ${parsedBackup.flashcards.length} flashcards · ${parsedBackup.notes.length} ghi chú · ${parsedBackup.autofillProfiles.length} hồ sơ · ${previewZapperCount} quy tắc Zapper · ${parsedBackup.quickTasks.length} việc cần làm`,
                    `${parsedBackup.bookmarks.length} bookmarks · ${parsedBackup.flashcards.length} flashcards · ${parsedBackup.notes.length} notes · ${parsedBackup.autofillProfiles.length} profiles · ${previewZapperCount} Zapper rules · ${parsedBackup.quickTasks.length} tasks`
                  )}
                </p>

                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                      importMode === 'merge'
                        ? 'bg-white dark:bg-slate-900 border-sky-500 text-sky-700 dark:text-sky-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    {t('Gộp thêm (Khuyên dùng)', 'Merge (Recommended)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                      importMode === 'replace'
                        ? 'bg-white dark:bg-slate-900 border-rose-500 text-rose-600 dark:text-rose-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    {t('Ghi đè toàn bộ', 'Replace All')}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={importing}
                  onClick={() => void handleApplyImport()}
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold disabled:opacity-50 transition-colors"
                >
                  {importing ? t('Đang khôi phục...', 'Restoring...') : t('Xác nhận khôi phục ngay', 'Confirm Restore')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
