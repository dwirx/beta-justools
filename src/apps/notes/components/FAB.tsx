import React, { useState } from 'react';

interface FABProps {
  onNew: () => void;
  onHistory: () => void;
  onShare: () => void;
  onHelp: () => void;
  onSave: () => void;
  historyCount: number;
  calcMode: boolean;
  onToggleCalc: () => void;
  shared: boolean;
}

export function FAB({ onNew, onHistory, onShare, onHelp, onSave, historyCount, calcMode, onToggleCalc, shared }: FABProps) {
  const [open, setOpen] = useState(false);

  const btn = (label: string, icon: React.ReactNode, onClick: () => void, cls = '') => (
    <button
      onClick={() => { onClick(); setOpen(false); }}
      className={`flex items-center gap-2 px-3 py-2 rounded-full text-xs font-medium shadow-lg transition-all active:scale-95 whitespace-nowrap ${cls}`}
    >
      {icon}{label}
    </button>
  );

  return (
    <div className="fixed bottom-5 right-4 z-30 flex flex-col items-end gap-2">
      {/* Expanded menu */}
      {open && (
        <div className="flex flex-col items-end gap-2 mb-1">
          {btn('Panduan', <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, onHelp, 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300')}
          {btn(shared ? 'Copied!' : 'Share', <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>, onShare, shared ? 'bg-emerald-500 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-300 hover:text-blue-600')}
          {btn(calcMode ? 'Calc ON' : 'Calc', <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>, onToggleCalc, calcMode ? 'bg-violet-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:border-violet-300 hover:text-violet-600')}
          {btn(`Riwayat${historyCount > 0 ? ` (${historyCount})` : ''}`, <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, onHistory, 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300')}
          {btn('Simpan', <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>, onSave, 'bg-blue-600 text-white hover:bg-blue-700')}
          {btn('Baru', <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>, onNew, 'bg-slate-900 text-white hover:bg-slate-700')}
        </div>
      )}

      {/* Main FAB */}
      <button
        onClick={() => setOpen(o => !o)}
        className={`w-12 h-12 rounded-full shadow-xl flex items-center justify-center transition-all active:scale-95 ${open ? 'bg-slate-800 text-white rotate-45' : 'bg-slate-900 text-white hover:bg-slate-700'}`}
      >
        <svg className="w-5 h-5 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
        </svg>
      </button>
    </div>
  );
}
