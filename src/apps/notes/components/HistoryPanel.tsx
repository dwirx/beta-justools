import React, { useState } from 'react';
import { Note } from '../lib/db';

interface HistoryPanelProps {
  show: boolean;
  notes: Note[];
  onClose: () => void;
  onRestore: (content: string) => void;
  onDelete: (id: number) => void;
  onEdit: (id: number, content: string) => void;
  onClearAll: () => void;
}

export function HistoryPanel({ show, notes, onClose, onRestore, onDelete, onEdit, onClearAll }: HistoryPanelProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');

  const startEdit = (note: Note) => { setEditingId(note.id); setEditText(note.content); };
  const cancelEdit = () => { setEditingId(null); setEditText(''); };
  const saveEdit = (id: number) => { if (editText.trim()) { onEdit(id, editText.trim()); } setEditingId(null); };

  return (
    <>
      <div
        className={`fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-30 transition-opacity duration-300 ${show ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      <div className={`fixed top-0 right-0 h-[100dvh] bg-white w-full sm:w-96 shadow-2xl z-40 flex flex-col transition-transform duration-300 ease-out ${show ? 'translate-x-0' : 'translate-x-full'}`}>
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center shrink-0">
          <h2 className="font-semibold text-slate-800">Riwayat <span className="text-slate-400 font-normal text-sm">({notes.length})</span></h2>
          <div className="flex items-center gap-2">
            {notes.length > 0 && (
              <button onClick={onClearAll} className="text-xs font-medium text-red-500 hover:text-red-600 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 rounded-full transition-colors">
                Hapus Semua
              </button>
            )}
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {notes.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm gap-2">
              <svg className="w-10 h-10 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              <p>Belum ada catatan tersimpan</p>
            </div>
          ) : notes.map((note) => (
            <div key={note.id} className="bg-slate-50 rounded-xl border border-slate-100 hover:border-slate-200 transition-all">
              {editingId === note.id ? (
                <div className="p-3">
                  <textarea
                    value={editText}
                    onChange={e => setEditText(e.target.value)}
                    className="w-full text-sm text-slate-700 bg-white border border-blue-200 rounded-lg p-2 resize-none focus:outline-none focus:ring-2 focus:ring-blue-300"
                    rows={4}
                    autoFocus
                  />
                  <div className="flex gap-2 mt-2 justify-end">
                    <button onClick={cancelEdit} className="text-xs px-3 py-1.5 text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors">Batal</button>
                    <button onClick={() => saveEdit(note.id)} className="text-xs px-3 py-1.5 text-white bg-blue-600 hover:bg-blue-700 rounded-full transition-colors">Simpan</button>
                  </div>
                </div>
              ) : (
                <div className="p-3">
                  <p className="text-sm text-slate-600 whitespace-pre-wrap break-words leading-relaxed line-clamp-3">{note.content}</p>
                  <div className="mt-2 pt-2 border-t border-slate-100 flex justify-between items-center">
                    <span className="text-[11px] text-slate-400">{note.updatedAt ? `Diedit ${note.updatedAt}` : note.timestamp}</span>
                    <div className="flex items-center gap-1">
                      <button onClick={() => onRestore(note.content)} className="text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-full transition-colors">Gunakan</button>
                      <button onClick={() => startEdit(note)} className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-full transition-colors" title="Edit">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      </button>
                      <button onClick={() => onDelete(note.id)} className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors" title="Hapus">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
