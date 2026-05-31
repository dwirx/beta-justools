import React from 'react';

interface ToastProps {
  show: boolean;
  message: string;
  type: 'success' | 'error';
}

export function Toast({ show, message, type }: ToastProps) {
  return (
    <div
      className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ease-out pointer-events-none ${
        show ? 'translate-y-0 opacity-100 scale-100' : '-translate-y-10 opacity-0 scale-95'
      }`}
    >
      <div className="bg-slate-900/95 backdrop-blur-md text-white px-5 py-3 rounded-full shadow-2xl flex items-center gap-3">
        {type === 'success' ? (
          <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        ) : (
          <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        )}
        <span className="font-medium text-sm tracking-wide">{message}</span>
      </div>
    </div>
  );
}
