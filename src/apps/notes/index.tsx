import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FAB } from './components/FAB';
import { CalcEditor } from './components/CalcEditor';
import { HistoryPanel } from './components/HistoryPanel';
import { HelpPanel } from './components/HelpPanel';
import { ConfirmDialog, ConfirmDialogState } from './components/ConfirmDialog';
import { Toast } from './components/Toast';
import { compress, decompress } from './lib/compress';
import { fetchRates } from './lib/calculator';
import { Note, dbGetAll, dbAdd, dbUpdate, dbDelete, dbClear } from './lib/db';

export const appMeta = {
  name: 'Focus Writer',
  description: 'Minimalist notepad with smart calculator & URL sharing',
  category: 'Productivity' as const,
  icon: '✍️',
};

const DRAFT_KEY = 'focusWriter_draft';
const defaultDialog: ConfirmDialogState = {
  isOpen: false, title: '', message: '', onConfirm: null,
  confirmText: 'Ya', cancelText: 'Batal', isDestructive: false,
};

function useToast() {
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' as 'success' | 'error' });
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    clearTimeout(timer.current);
    setToast({ show: true, message, type });
    timer.current = setTimeout(() => setToast(t => ({ ...t, show: false })), 3000);
  }, []);
  return { toast, notify };
}

export default function App() {
  const [text, setText] = useState('');
  const [notes, setNotes] = useState<Note[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [calcMode, setCalcMode] = useState(() => localStorage.getItem('fw_calcMode') === '1');
  const [shared, setShared] = useState(false);
  const [widthIdx, setWidthIdx] = useState(() => Number(localStorage.getItem('fw_widthIdx') ?? '1'));
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>(defaultDialog);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast, notify } = useToast();

  useEffect(() => {
    fetchRates();
    const hash = window.location.hash.slice(1);
    if (hash) {
      decompress(hash).then(setText).catch(() => {
        const d = localStorage.getItem(DRAFT_KEY); if (d) setText(d);
      });
    } else {
      const d = localStorage.getItem(DRAFT_KEY); if (d) setText(d);
    }
    dbGetAll().then(setNotes).catch(() => {});
  }, []);

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, text);
    if (!text.trim()) { history.replaceState(null, '', window.location.pathname + window.location.search); return; }
    const t = setTimeout(async () => {
      try { history.replaceState(null, '', '#' + await compress(text)); } catch { /* ignore */ }
    }, 800);
    return () => clearTimeout(t);
  }, [text]);

  const closeDialog = () => setConfirmDialog(prev => ({ ...prev, isOpen: false }));

  const saveToHistory = useCallback(async () => {
    if (!text.trim()) { notify('Tulisan masih kosong.', 'error'); textareaRef.current?.focus(); return; }
    try {
      const note = await dbAdd(text.trim());
      setNotes(prev => [note, ...prev]);
      notify('Tersimpan di riwayat!');
      setText(''); textareaRef.current?.focus();
    } catch { notify('Gagal menyimpan.', 'error'); }
  }, [text, notify]);

  const handleDelete = useCallback(async (id: number) => {
    await dbDelete(id); setNotes(prev => prev.filter(n => n.id !== id)); notify('Catatan dihapus.');
  }, [notify]);

  const handleEdit = useCallback(async (id: number, content: string) => {
    await dbUpdate(id, content);
    setNotes(prev => prev.map(n => n.id === id ? { ...n, content, updatedAt: new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date()) } : n));
    notify('Catatan diperbarui.');
  }, [notify]);

  const handleShare = useCallback(async () => {
    try {
      const url = window.location.origin + window.location.pathname + '#' + await compress(text || ' ');
      await navigator.clipboard.writeText(url);
      setShared(true); notify('URL disalin ke clipboard!');
      setTimeout(() => setShared(false), 2500);
    } catch { notify('Gagal menyalin URL.', 'error'); }
  }, [text, notify]);

  const handleNew = () => {
    if (text.trim()) {
      setConfirmDialog({
        isOpen: true, title: 'Buat Dokumen Baru?',
        message: 'Tulisan Anda saat ini belum disimpan. Yakin ingin memulai dari awal?',
        confirmText: 'Buat Baru', cancelText: 'Kembali', isDestructive: true,
        onConfirm: () => { setText(''); closeDialog(); setTimeout(() => textareaRef.current?.focus(), 100); },
      });
    } else { textareaRef.current?.focus(); }
  };

  const handleClearAll = () => {
    setConfirmDialog({
      isOpen: true, title: 'Hapus Semua Riwayat?',
      message: 'Semua catatan tersimpan akan dihapus permanen.',
      confirmText: 'Hapus Semua', cancelText: 'Batal', isDestructive: true,
      onConfirm: async () => { await dbClear(); setNotes([]); notify('Semua riwayat dihapus.'); closeDialog(); setShowHistory(false); },
    });
  };

  const handleRestore = (content: string) => {
    setText(content); setShowHistory(false); notify('Teks dikembalikan ke editor');
    setTimeout(() => textareaRef.current?.focus(), 300);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); saveToHistory(); }
  };

  const WIDTHS = [
    { label: 'Narrow', max: '520px' },
    { label: 'Medium', max: '760px' },
    { label: 'Wide',   max: '1024px' },
    { label: 'Full',   max: '100%' },
  ];

  return (
    <div className="fixed inset-0 w-full h-[100dvh] bg-white font-sans overflow-hidden flex flex-col">
      {calcMode ? (
        <CalcEditor
          value={text}
          onChange={setText}
          onKeyDown={handleKeyDown}
          onCopy={(t) => { navigator.clipboard.writeText(t); notify('Disalin!'); }}
          widthIdx={widthIdx}
          onWidthChange={(i) => { setWidthIdx(i); localStorage.setItem('fw_widthIdx', String(i)); }}
        />
      ) : (
        /* ── NORMAL MODE ── */
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Width selector */}
          <div className="flex items-center gap-1 px-4 py-1.5 border-b border-slate-100 bg-slate-50/80 shrink-0">
            <span className="text-[11px] text-slate-400 mr-1 font-medium">Lebar:</span>
            {WIDTHS.map((w, i) => (
              <button
                key={w.label}
                onClick={() => { setWidthIdx(i); localStorage.setItem('fw_widthIdx', String(i)); }}
                className={`text-[11px] px-2.5 py-1 rounded-full transition-colors font-medium ${
                  widthIdx === i ? 'bg-slate-800 text-white' : 'text-slate-500 hover:bg-slate-200'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
          {/* Constrained textarea */}
          <div className="flex-1 min-h-0 flex justify-center overflow-hidden">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Mulai menulis..."
              className="flex-1 min-h-0 resize-none focus:outline-none text-slate-700 placeholder-slate-300 text-base sm:text-lg leading-relaxed bg-transparent px-6 pt-6 pb-24 md:px-10"
              style={{ maxWidth: WIDTHS[widthIdx].max, scrollbarWidth: 'thin', scrollbarColor: '#e2e8f0 transparent' }}
              spellCheck={false}
            />
          </div>
        </div>
      )}

      {/* Char count */}
      <div className="absolute bottom-3 left-4 md:left-8 pointer-events-none z-10">
        <span className={`text-[11px] font-medium tabular-nums ${text.length >= 2000 ? 'text-red-400' : 'text-slate-300'}`}>
          {text.length}/2000
        </span>
      </div>

      <FAB
        onNew={handleNew}
        onHistory={() => setShowHistory(true)}
        onShare={handleShare}
        onHelp={() => setShowHelp(true)}
        onSave={saveToHistory}
        historyCount={notes.length}
        calcMode={calcMode}
        onToggleCalc={() => setCalcMode(c => { const next = !c; localStorage.setItem('fw_calcMode', next ? '1' : '0'); return next; })}
        shared={shared}
      />

      <HistoryPanel show={showHistory} notes={notes} onClose={() => setShowHistory(false)} onRestore={handleRestore} onDelete={handleDelete} onEdit={handleEdit} onClearAll={handleClearAll} />
      <HelpPanel show={showHelp} onClose={() => setShowHelp(false)} />
      <ConfirmDialog dialog={confirmDialog} onClose={closeDialog} />
      <Toast show={toast.show} message={toast.message} type={toast.type} />
    </div>
  );
}
