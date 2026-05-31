import React from 'react';

interface FloatingActionsProps {
  onNew: () => void;
  onHistory: () => void;
  onShare: () => void;
  onHelp: () => void;
  historyCount: number;
  calcMode: boolean;
  onToggleCalc: () => void;
  shared: boolean;
}

export function FloatingActions({ onNew, onHistory, onShare, onHelp, historyCount, calcMode, onToggleCalc, shared }: FloatingActionsProps) {
  return (
    <div className="fixed bottom-5 right-4 z-20 flex flex-col items-end gap-2">
      {/* Help */}
      <button onClick={onHelp} title="Panduan" className="p-2 bg-white text-slate-500 border border-slate-200 hover:border-slate-300 hover:text-slate-800 rounded-full shadow-md transition-all active:scale-95">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
      </button>

      {/* Share */}
      <button onClick={onShare} title="Share via URL" className={`flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-full shadow-md transition-all active:scale-95 ${shared ? 'bg-emerald-500 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-300 hover:text-blue-600'}`}>
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
        {shared ? 'Copied!' : 'Share'}
      </button>

      {/* Calc */}
      <button onClick={onToggleCalc} title="Toggle Calculator" className={`flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-full shadow-md transition-all active:scale-95 ${calcMode ? 'bg-violet-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:border-violet-300 hover:text-violet-600'}`}>
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
        Calc
      </button>

      {/* History */}
      <button onClick={onHistory} title="Riwayat" className="flex items-center gap-1.5 text-xs font-medium bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-900 px-3 py-2 rounded-full shadow-md transition-all active:scale-95">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        {historyCount > 0 && <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{historyCount}</span>}
      </button>

      {/* New */}
      <button onClick={onNew} title="Dokumen Baru" className="flex items-center gap-1.5 text-xs font-medium bg-slate-900 text-white hover:bg-slate-700 px-3 py-2 rounded-full shadow-md transition-all active:scale-95">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
        Baru
      </button>
    </div>
  );
}
