import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  CornerDownLeft,
  Languages,
  Loader2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  BILINGUAL_EMAIL_TEMPLATES,
  polishTextWithTone,
  type EmailTone,
} from '../lib/emailTemplates';
import { detectIsVietnamese } from '../lib/flashcards';

interface EmailWriterPanelProps {
  canInsertIntoPage: boolean;
  onInsertText?: (text: string) => void;
}

export const EmailWriterPanel: React.FC<EmailWriterPanelProps> = ({
  canInsertIntoPage,
  onInsertText,
}) => {
  const [lang, setLang] = useState<'vi' | 'en'>('vi');
  const [tone, setTone] = useState<EmailTone>('formal');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [bilingualPreview, setBilingualPreview] = useState<{ subject: string; body: string } | null>(
    null
  );
  const [translating, setTranslating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = (id: string, text: string) => {
    if (!text.trim()) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const applyTemplate = (tplId: string) => {
    const found = BILINGUAL_EMAIL_TEMPLATES.find((t) => t.id === tplId);
    if (!found) return;
    if (lang === 'vi') {
      setSubject(found.subjectVi);
      setBody(found.bodyVi);
      setBilingualPreview({ subject: found.subjectEn, body: found.bodyEn });
    } else {
      setSubject(found.subjectEn);
      setBody(found.bodyEn);
      setBilingualPreview({ subject: found.subjectVi, body: found.bodyVi });
    }
  };

  const handlePolish = () => {
    if (!body.trim()) return;
    const isVi = detectIsVietnamese(body);
    setLang(isVi ? 'vi' : 'en');
    setBody(polishTextWithTone(body, isVi ? 'vi' : 'en', tone));
  };

  const handleTranslateBilingual = async () => {
    const cleanBody = body.trim();
    const cleanSubject = subject.trim();
    if (!cleanBody && !cleanSubject) return;
    setTranslating(true);
    const isVi = detectIsVietnamese(cleanBody || cleanSubject);
    const target = isVi ? 'en' : 'vi';

    const translateChunk = async (txt: string): Promise<string> => {
      if (!txt.trim()) return '';
      const res = await fetch(
        `/api/translate?text=${encodeURIComponent(txt.slice(0, 560))}&to=${target}`
      );
      if (!res.ok) return txt;
      const data = (await res.json()) as { translated?: string };
      return (data.translated || txt).trim();
    };

    try {
      const translatedSubject = cleanSubject ? await translateChunk(cleanSubject) : '';
      const paragraphs = cleanBody
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean)
        .slice(0, 8);
      const translatedParts: string[] = [];
      for (const p of paragraphs) {
        translatedParts.push(await translateChunk(p));
      }
      setBilingualPreview({
        subject: translatedSubject,
        body: translatedParts.join('\n\n'),
      });
    } finally {
      setTranslating(false);
    }
  };

  const fullEmail = [subject.trim() ? `Tiêu đề: ${subject.trim()}` : '', body.trim()]
    .filter(Boolean)
    .join('\n\n');

  const fullTranslated = bilingualPreview
    ? [
        bilingualPreview.subject.trim() ? `Subject: ${bilingualPreview.subject.trim()}` : '',
        bilingualPreview.body.trim(),
      ]
        .filter(Boolean)
        .join('\n\n')
    : '';

  return (
    <div className="space-y-4">
      {/* Language & Tone Controls */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-950">
          <button
            type="button"
            onClick={() => setLang('vi')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
              lang === 'vi'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-500'
            }`}
          >
            Tiếng Việt
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
              lang === 'en'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-500'
            }`}
          >
            English
          </button>
        </div>

        <div className="flex items-center gap-1">
          {(
            [
              { id: 'formal', label: 'Trang trọng' },
              { id: 'friendly', label: 'Thân thiện' },
              { id: 'concise', label: 'Ngắn gọn' },
            ] as Array<{ id: EmailTone; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTone(t.id)}
              className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors ${
                tone === t.id
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Curated Bilingual Business Templates */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold text-slate-500">Mẫu Email công việc song ngữ có sẵn</p>
        <div className="grid grid-cols-2 gap-1.5">
          {BILINGUAL_EMAIL_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl.id)}
              className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950/70 hover:bg-sky-50 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 text-left transition-colors"
            >
              <span className="text-[10px] font-semibold text-sky-600 dark:text-sky-400 block">
                {tpl.category}
              </span>
              <span className="text-[11px] font-medium text-slate-800 dark:text-slate-200 line-clamp-1">
                {tpl.title}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Editor */}
      <div className="space-y-2">
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder={lang === 'vi' ? 'Tiêu đề email...' : 'Email subject...'}
          className="w-full px-3 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-sky-500"
        />
        <textarea
          rows={6}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Nhập ý chính tiếng Việt hoặc tiếng Anh thô — bấm Chuẩn hóa hoặc Dịch Song ngữ bên dưới..."
          className="w-full p-3 rounded-xl text-xs leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-sky-500 resize-y"
        />
      </div>

      {/* Primary Action Row */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={!body.trim()}
          onClick={handlePolish}
          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 disabled:opacity-40 hover:opacity-90"
        >
          <Wand2 className="w-3.5 h-3.5" />
          Chuẩn hóa câu
        </button>
        <button
          type="button"
          disabled={(!body.trim() && !subject.trim()) || translating}
          onClick={() => void handleTranslateBilingual()}
          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-40"
        >
          {translating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Languages className="w-3.5 h-3.5" />
          )}
          Dịch Việt ↔ Anh
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={!fullEmail}
          onClick={() => copyText('main', fullEmail)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
        >
          {copiedId === 'main' ? (
            <Check className="w-3.5 h-3.5 text-emerald-500" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          {copiedId === 'main' ? 'Đã chép' : 'Chép bản gốc'}
        </button>
        {canInsertIntoPage && onInsertText && (
          <button
            type="button"
            disabled={!body.trim()}
            onClick={() => onInsertText(body.trim())}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-40"
            title="Chèn trực tiếp vào ô đang đặt con trỏ trên Gmail/Zalo/ERP"
          >
            <CornerDownLeft className="w-3.5 h-3.5" />
            Chèn vào trang
          </button>
        )}
      </div>

      {/* Bilingual Translation Result Card */}
      {bilingualPreview && (bilingualPreview.subject || bilingualPreview.body) && (
        <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              <Sparkles className="w-3.5 h-3.5" />
              Bản dịch Song ngữ
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const prevSub = subject;
                  const prevBody = body;
                  setSubject(bilingualPreview.subject);
                  setBody(bilingualPreview.body);
                  setBilingualPreview({ subject: prevSub, body: prevBody });
                }}
                title="Đảo bản dịch lên khung soạn chính"
                className="p-1 rounded text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => copyText('translated', fullTranslated)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-500/30 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
              >
                {copiedId === 'translated' ? 'Đã chép' : 'Chép bản dịch'}
              </button>
              {canInsertIntoPage && onInsertText && (
                <button
                  type="button"
                  onClick={() => onInsertText(bilingualPreview.body.trim())}
                  className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-semibold"
                >
                  Chèn
                </button>
              )}
            </div>
          </div>

          {bilingualPreview.subject && (
            <p className="text-xs font-semibold text-slate-900 dark:text-white">
              {bilingualPreview.subject}
            </p>
          )}
          <p className="text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
            {bilingualPreview.body}
          </p>
        </div>
      )}
    </div>
  );
};
