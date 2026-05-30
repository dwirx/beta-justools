import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  Calendar, Wallet, Users, Download, Edit2,
  CheckCircle2, XCircle, PieChart, Home, Clock,
  BarChart2, Settings, User, DollarSign, Bookmark,
  ArrowDownLeft, FileText, Bell, Shield, LogOut, ChevronRight,
  TrendingUp, AlertCircle, Sparkles
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';

// Firebase init
let app: ReturnType<typeof initializeApp> | undefined;
let auth: ReturnType<typeof getAuth> | undefined;
let db: ReturnType<typeof getFirestore> | undefined;
let appId = 'default-app-id';
try {
  const cfg = typeof (window as any).__firebase_config !== 'undefined'
    ? JSON.parse((window as any).__firebase_config) : null;
  appId = typeof (window as any).__app_id !== 'undefined' ? (window as any).__app_id : 'default-app-id';
  if (cfg) { app = initializeApp(cfg); auth = getAuth(app); db = getFirestore(app); }
} catch { /* no firebase */ }

// ─── Types ────────────────────────────────────────────────────────────────────
interface Member { id: number; name: string; amount: number; hasPaid: boolean; date: string | null; }

// ─── Constants ────────────────────────────────────────────────────────────────
const DEFAULT_FEE = 120000;
const initialMembers: Member[] = [
  { id: 1, name: 'Wahyu',      amount: 120000, hasPaid: true,  date: '2026-03-01T10:30:00' },
  { id: 2, name: 'Ages',       amount: 120000, hasPaid: true,  date: '2026-03-02T14:15:00' },
  { id: 3, name: 'Cak Edi',    amount: 0,      hasPaid: false, date: null },
  { id: 4, name: 'Manda',      amount: 120000, hasPaid: true,  date: '2026-03-05T09:00:00' },
  { id: 5, name: 'Nisa',       amount: 0,      hasPaid: false, date: null },
  { id: 6, name: 'Cak Sugeng', amount: 120000, hasPaid: true,  date: '2026-03-10T16:45:00' },
  { id: 7, name: 'Mbak Wiwik', amount: 120000, hasPaid: true,  date: '2026-03-12T11:20:00' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatRupiah = (n: number) =>
  n === 0 ? '-' : new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

const AVATAR_COLORS = [
  ['#6366f1','#e0e7ff'], ['#0ea5e9','#e0f2fe'], ['#f59e0b','#fef3c7'],
  ['#10b981','#d1fae5'], ['#ef4444','#fee2e2'], ['#ec4899','#fce7f3'], ['#14b8a6','#ccfbf1'],
];
const getAvatarStyle = (name: string) => {
  const i = (name.charCodeAt(0) + name.charCodeAt(name.length - 1)) % AVATAR_COLORS.length;
  return { color: AVATAR_COLORS[i][0], bg: AVATAR_COLORS[i][1] };
};

const formatDate = (d: string | null) => {
  if (!d) return '';
  return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

// ─── Download: render to canvas natively (no external lib) ───────────────────
async function downloadReport(members: Member[], stats: ReturnType<typeof calcStats>) {
  const W = 800, PAD = 40;
  const ROW_H = 56;
  const H = 420 + members.length * ROW_H + 80;

  const canvas = document.createElement('canvas');
  canvas.width = W * 2; canvas.height = H * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  // BG
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, W, H);

  // Header gradient
  const grad = ctx.createLinearGradient(0, 0, W, 120);
  grad.addColorStop(0, '#4f46e5');
  grad.addColorStop(1, '#7c3aed');
  ctx.fillStyle = grad;
  roundRect(ctx, 0, 0, W, 160, 0);

  // Title
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Laporan Kas Digital', PAD, 52);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Maret 2026  •  Dibuat ' + new Date().toLocaleDateString('id-ID'), PAD, 76);

  // Stats cards
  const cards = [
    { label: 'Total Kas', value: formatRupiah(stats.totalCash), color: '#4f46e5' },
    { label: 'Sudah Bayar', value: `${stats.paidCount} / ${stats.totalMembers}`, color: '#10b981' },
    { label: 'Progres', value: `${stats.progressPercentage}%`, color: '#f59e0b' },
  ];
  const cW = (W - PAD * 2 - 24) / 3;
  cards.forEach((c, i) => {
    const x = PAD + i * (cW + 12), y = 120;
    ctx.fillStyle = '#fff';
    roundRect(ctx, x, y, cW, 80, 12);
    ctx.fill();
    ctx.fillStyle = c.color;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(c.value, x + 14, y + 38);
    ctx.fillStyle = '#64748b';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(c.label, x + 14, y + 58);
  });

  // Progress bar
  const barY = 224, barH = 10;
  ctx.fillStyle = '#e2e8f0';
  roundRect(ctx, PAD, barY, W - PAD * 2, barH, 5); ctx.fill();
  ctx.fillStyle = '#4f46e5';
  roundRect(ctx, PAD, barY, (W - PAD * 2) * stats.progressPercentage / 100, barH, 5); ctx.fill();

  // Table header
  const tY = 260;
  ctx.fillStyle = '#f1f5f9';
  roundRect(ctx, PAD, tY, W - PAD * 2, 36, 8); ctx.fill();
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('NAMA', PAD + 16, tY + 23);
  ctx.fillText('JUMLAH', PAD + 280, tY + 23);
  ctx.fillText('STATUS', PAD + 480, tY + 23);
  ctx.fillText('TANGGAL', PAD + 600, tY + 23);

  // Rows
  members.forEach((m, i) => {
    const ry = tY + 36 + i * ROW_H;
    ctx.fillStyle = i % 2 === 0 ? '#fff' : '#f8fafc';
    ctx.fillRect(PAD, ry, W - PAD * 2, ROW_H);

    // Avatar
    const av = getAvatarStyle(m.name);
    ctx.fillStyle = av.bg;
    ctx.beginPath(); ctx.arc(PAD + 28, ry + ROW_H / 2, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = av.color;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.name.charAt(0).toUpperCase(), PAD + 28, ry + ROW_H / 2 + 5);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#1e293b';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(m.name, PAD + 52, ry + ROW_H / 2 + 5);

    ctx.fillStyle = m.hasPaid ? '#10b981' : '#94a3b8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(m.hasPaid ? formatRupiah(m.amount) : '-', PAD + 280, ry + ROW_H / 2 + 5);

    // Badge
    const bx = PAD + 480, by = ry + ROW_H / 2 - 11;
    ctx.fillStyle = m.hasPaid ? '#d1fae5' : '#fee2e2';
    roundRect(ctx, bx, by, 70, 22, 11); ctx.fill();
    ctx.fillStyle = m.hasPaid ? '#059669' : '#ef4444';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.hasPaid ? '✓ SUDAH' : '✗ BELUM', bx + 35, by + 15);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(m.date ? formatDate(m.date) : '-', PAD + 600, ry + ROW_H / 2 + 5);

    // divider
    ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(PAD, ry + ROW_H); ctx.lineTo(W - PAD, ry + ROW_H); ctx.stroke();
  });

  // Footer
  const fY = tY + 36 + members.length * ROW_H + 20;
  ctx.fillStyle = '#64748b';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Kas Digital • ' + new Date().toLocaleString('id-ID'), W / 2, fY);

  const link = document.createElement('a');
  link.download = `Laporan-Kas-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png', 1.0);
  link.click();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function calcStats(members: Member[]) {
  const totalMembers = members.length;
  const paidMembers = members.filter(m => m.hasPaid);
  const paidCount = paidMembers.length;
  const unpaidCount = totalMembers - paidCount;
  const totalCash = paidMembers.reduce((s, m) => s + m.amount, 0);
  const totalExpected = totalMembers * DEFAULT_FEE;
  const progressPercentage = Math.round((paidCount / totalMembers) * 100);
  return { totalCash, paidCount, totalMembers, progressPercentage, unpaidCount, totalExpected };
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [currentTab, setCurrentTab] = useState('beranda');
  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [isEditMode, setIsEditMode] = useState(false);
  const [toast, setToast] = useState('');
  const [user, setUser] = useState<any>(null);

  const stats = useMemo(() => calcStats(members), [members]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }, []);

  // Firebase auth
  useEffect(() => {
    if (!auth) return;
    const init = async () => {
      try {
        const token = (window as any).__initial_auth_token;
        if (token) await signInWithCustomToken(auth!, token);
        else await signInAnonymously(auth!);
      } catch { /* offline */ }
    };
    init();
    return onAuthStateChanged(auth, setUser);
  }, []);

  // Firestore sync
  useEffect(() => {
    if (!user || !db) return;
    const ref = doc(db, 'artifacts', appId, 'users', user.uid, 'kas_data', 'members');
    const unsub = onSnapshot(ref, snap => {
      if (snap.exists()) setMembers(snap.data().members);
      else setDoc(ref, { members: initialMembers });
    });
    return unsub;
  }, [user]);

  const togglePayment = useCallback(async (id: number) => {
    if (!isEditMode) return;
    const next = members.map(m => m.id !== id ? m : {
      ...m, hasPaid: !m.hasPaid,
      amount: !m.hasPaid ? DEFAULT_FEE : 0,
      date: !m.hasPaid ? new Date().toISOString() : null,
    });
    setMembers(next);
    if (user && db) {
      const ref = doc(db, 'artifacts', appId, 'users', user.uid, 'kas_data', 'members');
      await setDoc(ref, { members: next }).catch(console.error);
    }
    showToast(!members.find(m => m.id === id)?.hasPaid ? '✅ Ditandai sudah bayar' : '↩️ Dibatalkan');
  }, [isEditMode, members, user, showToast]);

  const handleDownload = useCallback(async () => {
    showToast('⏳ Membuat laporan...');
    try {
      await downloadReport(members, stats);
      showToast('✅ Laporan berhasil diunduh!');
    } catch {
      showToast('❌ Gagal mengunduh laporan.');
    }
  }, [members, stats, showToast]);

  // ── Beranda ──────────────────────────────────────────────────────────────────
  const renderBeranda = () => (
    <div className="pb-28 animate-in fade-in duration-300">
      {/* Hero Header */}
      <div className="relative bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-600 px-6 pt-12 pb-20 overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-4 right-4 w-32 h-32 rounded-full bg-white/30 blur-2xl" />
          <div className="absolute bottom-0 left-8 w-24 h-24 rounded-full bg-violet-300 blur-xl" />
        </div>
        <div className="relative flex justify-between items-start">
          <div>
            <p className="text-indigo-200 text-xs font-semibold tracking-widest uppercase mb-1">Kas Digital</p>
            <h1 className="text-3xl font-bold text-white leading-tight">Manajemen Kas</h1>
            <p className="text-indigo-200 text-sm mt-1">Kelola kas dengan mudah & rapi</p>
          </div>
          <div className="bg-white/15 backdrop-blur-sm border border-white/20 text-white px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5">
            <Calendar size={13} />
            Mar 2026
          </div>
        </div>
      </div>

      {/* Summary Card */}
      <div className="-mt-12 mx-4 bg-white rounded-2xl shadow-xl shadow-indigo-100/60 border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center">
              <Wallet size={24} className="text-indigo-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Total Kas Terkumpul</p>
              <p className="text-2xl font-bold text-gray-900">{formatRupiah(stats.totalCash)}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400">Target</p>
            <p className="text-sm font-semibold text-gray-600">{formatRupiah(stats.totalExpected)}</p>
          </div>
        </div>

        {/* Progress */}
        <div className="mb-3">
          <div className="flex justify-between text-xs text-gray-500 mb-1.5">
            <span>{stats.paidCount} dari {stats.totalMembers} anggota sudah bayar</span>
            <span className="font-bold text-indigo-600">{stats.progressPercentage}%</span>
          </div>
          <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-700"
              style={{ width: `${stats.progressPercentage}%` }}
            />
          </div>
        </div>

        {/* Mini stats */}
        <div className="grid grid-cols-3 gap-2 mt-4">
          {[
            { label: 'Sudah Bayar', val: stats.paidCount, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Belum Bayar', val: stats.unpaidCount, color: 'text-red-500', bg: 'bg-red-50' },
            { label: 'Progres', val: `${stats.progressPercentage}%`, color: 'text-indigo-600', bg: 'bg-indigo-50' },
          ].map(s => (
            <div key={s.label} className={`${s.bg} rounded-xl p-2.5 text-center`}>
              <p className={`text-lg font-bold ${s.color}`}>{s.val}</p>
              <p className="text-[10px] text-gray-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-3 px-4 mt-4">
        <button
          type="button"
          onClick={handleDownload}
          className="bg-gradient-to-r from-rose-500 to-pink-500 text-white py-3.5 rounded-2xl font-semibold flex items-center justify-center gap-2 shadow-lg shadow-rose-200 active:scale-95 transition-transform"
        >
          <Download size={18} />
          Unduh Laporan
        </button>
        <button
          type="button"
          onClick={() => setIsEditMode(e => !e)}
          className={`${isEditMode ? 'bg-gradient-to-r from-indigo-700 to-violet-700 ring-2 ring-indigo-300 ring-offset-2' : 'bg-gradient-to-r from-indigo-500 to-violet-500'} text-white py-3.5 rounded-2xl font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 active:scale-95 transition-transform`}
        >
          <Edit2 size={18} />
          {isEditMode ? 'Selesai Edit' : 'Edit Kas'}
        </button>
      </div>

      {/* Edit mode banner */}
      {isEditMode && (
        <div className="mx-4 mt-3 bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2.5 flex items-center gap-2">
          <Sparkles size={14} className="text-indigo-500 shrink-0" />
          <p className="text-xs text-indigo-700 font-medium">Mode Edit Aktif — ketuk nama anggota untuk ubah status</p>
        </div>
      )}

      {/* Members List */}
      <div className="mx-4 mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-50 flex items-center justify-between">
          <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
            <Users size={15} className="text-indigo-500" />
            Daftar Anggota
          </h2>
          <span className="text-xs text-gray-400">{stats.totalMembers} anggota</span>
        </div>

        <div className="divide-y divide-gray-50">
          {members.map(m => {
            const av = getAvatarStyle(m.name);
            return (
              <div
                key={m.id}
                onClick={() => togglePayment(m.id)}
                className={`flex items-center px-5 py-3.5 transition-colors ${isEditMode ? 'cursor-pointer active:bg-indigo-50 hover:bg-gray-50' : ''}`}
              >
                {/* Avatar */}
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0"
                  style={{ background: av.bg, color: av.color }}
                >
                  {m.name.charAt(0).toUpperCase()}
                </div>

                {/* Name */}
                <div className="ml-3 flex-1 min-w-0">
                  <p className="font-semibold text-gray-800 text-sm truncate">{m.name}</p>
                  {m.date && <p className="text-[10px] text-gray-400 mt-0.5">{formatDate(m.date)}</p>}
                </div>

                {/* Amount */}
                <p className={`text-sm font-bold mr-3 ${m.hasPaid ? 'text-emerald-600' : 'text-gray-300'}`}>
                  {m.hasPaid ? formatRupiah(m.amount) : '-'}
                </p>

                {/* Badge */}
                {m.hasPaid ? (
                  <span className="bg-emerald-50 text-emerald-600 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shrink-0">
                    <CheckCircle2 size={11} /> SUDAH
                  </span>
                ) : (
                  <span className="bg-red-50 text-red-500 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shrink-0">
                    <XCircle size={11} /> BELUM
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer total */}
      <div className="mx-4 mt-4 bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl p-4 flex items-center justify-between shadow-lg shadow-indigo-200">
        <div className="flex items-center gap-3">
          <div className="bg-white/20 p-2 rounded-xl">
            <TrendingUp size={18} className="text-white" />
          </div>
          <div>
            <p className="text-indigo-200 text-xs">Total Kas</p>
            <p className="text-white font-bold text-lg">{formatRupiah(stats.totalCash)}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-indigo-200 text-xs">Sisa Target</p>
          <p className="text-white font-semibold text-sm">{formatRupiah(stats.totalExpected - stats.totalCash)}</p>
        </div>
      </div>
    </div>
  );

  // ── Riwayat ───────────────────────────────────────────────────────────────────
  const renderRiwayat = () => {
    const history = members.filter(m => m.hasPaid && m.date)
      .sort((a, b) => new Date(b.date!).getTime() - new Date(a.date!).getTime());
    return (
      <div className="pb-28 min-h-screen bg-gray-50 animate-in fade-in duration-300">
        <div className="bg-white pt-12 pb-4 px-6 shadow-sm sticky top-0 z-10 border-b border-gray-100">
          <h1 className="text-2xl font-bold text-gray-900">Riwayat Transaksi</h1>
          <p className="text-gray-400 text-sm mt-0.5">Aktivitas pembayaran kas anggota</p>
        </div>
        <div className="px-4 mt-5 space-y-3">
          {history.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <Clock size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Belum ada riwayat pembayaran</p>
            </div>
          ) : history.map((item, idx) => {
            const av = getAvatarStyle(item.name);
            return (
              <div key={idx} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0"
                  style={{ background: av.bg, color: av.color }}>
                  {item.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-800 text-sm">{item.name} <span className="font-normal text-gray-400">bayar kas</span></p>
                  <p className="text-xs text-gray-400 mt-0.5">{formatDate(item.date)}</p>
                </div>
                <span className="font-bold text-emerald-600 text-sm shrink-0">+{formatRupiah(item.amount)}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ── Laporan ───────────────────────────────────────────────────────────────────
  const renderLaporan = () => (
    <div className="pb-28 min-h-screen bg-gray-50 animate-in fade-in duration-300">
      <div className="bg-white pt-12 pb-4 px-6 shadow-sm sticky top-0 z-10 border-b border-gray-100">
        <h1 className="text-2xl font-bold text-gray-900">Laporan Keuangan</h1>
        <p className="text-gray-400 text-sm mt-0.5">Ringkasan kas bulan Maret 2026</p>
      </div>
      <div className="px-4 mt-5 space-y-4">
        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { icon: FileText, label: 'Terkumpul', val: formatRupiah(stats.totalCash), color: 'indigo', bg: 'bg-indigo-50', ic: 'text-indigo-600' },
            { icon: BarChart2, label: 'Sisa Target', val: formatRupiah(stats.totalExpected - stats.totalCash), color: 'orange', bg: 'bg-orange-50', ic: 'text-orange-500' },
            { icon: Users, label: 'Sudah Bayar', val: `${stats.paidCount} orang`, color: 'emerald', bg: 'bg-emerald-50', ic: 'text-emerald-600' },
            { icon: AlertCircle, label: 'Belum Bayar', val: `${stats.unpaidCount} orang`, color: 'red', bg: 'bg-red-50', ic: 'text-red-500' },
          ].map(({ icon: Icon, label, val, bg, ic }) => (
            <div key={label} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
              <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center mb-3`}>
                <Icon size={16} className={ic} />
              </div>
              <p className="text-xs text-gray-500 mb-1">{label}</p>
              <p className="text-sm font-bold text-gray-900">{val}</p>
            </div>
          ))}
        </div>

        {/* Progress bars */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-gray-800 mb-4 text-sm">Status Pembayaran</h3>
          {[
            { label: `Sudah Bayar (${stats.paidCount})`, pct: stats.progressPercentage, color: 'bg-emerald-500', text: 'text-emerald-600' },
            { label: `Belum Bayar (${stats.unpaidCount})`, pct: 100 - stats.progressPercentage, color: 'bg-red-400', text: 'text-red-500' },
          ].map(b => (
            <div key={b.label} className="mb-4 last:mb-0">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-gray-600">{b.label}</span>
                <span className={`font-bold ${b.text}`}>{b.pct}%</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full ${b.color} rounded-full transition-all duration-700`} style={{ width: `${b.pct}%` }} />
              </div>
            </div>
          ))}
        </div>

        {/* Unpaid list */}
        {stats.unpaidCount > 0 && (
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-gray-800 mb-3 text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
              Menunggu Pembayaran
            </h3>
            <div className="space-y-3">
              {members.filter(m => !m.hasPaid).map(m => (
                <div key={m.id} className="flex justify-between items-center text-sm border-b border-gray-50 pb-2.5 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500">
                      {m.name.charAt(0)}
                    </div>
                    <span className="text-gray-700">{m.name}</span>
                  </div>
                  <span className="text-red-500 font-semibold">{formatRupiah(DEFAULT_FEE)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // ── Pengaturan ────────────────────────────────────────────────────────────────
  const renderPengaturan = () => (
    <div className="pb-28 min-h-screen bg-gray-50 animate-in fade-in duration-300">
      <div className="bg-white pt-12 pb-4 px-6 shadow-sm sticky top-0 z-10 border-b border-gray-100">
        <h1 className="text-2xl font-bold text-gray-900">Pengaturan</h1>
        <p className="text-gray-400 text-sm mt-0.5">Konfigurasi aplikasi kas</p>
      </div>
      <div className="px-4 mt-5 space-y-4">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center">
            <User size={28} className="text-indigo-600" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900">Admin Bendahara</h3>
            <p className="text-sm text-gray-400 mt-0.5">Cloud Sync: <span className="text-emerald-500 font-semibold">Aktif</span></p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden divide-y divide-gray-50">
          {[
            { icon: Wallet, label: 'Nominal Kas Default', val: formatRupiah(DEFAULT_FEE), bg: 'bg-blue-50', ic: 'text-blue-500' },
            { icon: Bell, label: 'Notifikasi WhatsApp', val: 'Aktif', bg: 'bg-orange-50', ic: 'text-orange-500' },
            { icon: Shield, label: 'Keamanan Data', val: 'Terenkripsi', bg: 'bg-emerald-50', ic: 'text-emerald-500' },
          ].map(({ icon: Icon, label, val, bg, ic }) => (
            <button
              type="button"
              key={label}
              onClick={() => showToast('Fitur ini dalam pengembangan')}
              className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition text-left"
            >
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center`}>
                  <Icon size={16} className={ic} />
                </div>
                <span className="text-sm font-medium text-gray-800">{label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">{val}</span>
                <ChevronRight size={15} className="text-gray-300" />
              </div>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="w-full bg-red-50 text-red-600 py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-100 transition active:scale-95"
          onClick={() => showToast('Fitur logout dalam pengembangan')}
        >
          <LogOut size={18} />
          Keluar dari Aplikasi
        </button>
      </div>
    </div>
  );

  // ── Nav items ─────────────────────────────────────────────────────────────────
  const navItems = [
    { id: 'beranda',    icon: Home,     label: 'Beranda' },
    { id: 'riwayat',   icon: Clock,    label: 'Riwayat' },
    { id: 'laporan',   icon: BarChart2, label: 'Laporan' },
    { id: 'pengaturan',icon: Settings,  label: 'Pengaturan' },
  ] as const;

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 relative shadow-2xl overflow-hidden font-sans">
      {currentTab === 'beranda'    && renderBeranda()}
      {currentTab === 'riwayat'   && renderRiwayat()}
      {currentTab === 'laporan'   && renderLaporan()}
      {currentTab === 'pengaturan'&& renderPengaturan()}

      {/* Bottom Nav */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/95 backdrop-blur-md border-t border-gray-100 px-2 py-2 flex justify-around items-center z-50 shadow-lg">
        {navItems.map(({ id, icon: Icon, label }) => {
          const active = currentTab === id;
          return (
            <button
              type="button"
              key={id}
              onClick={() => { setCurrentTab(id); setIsEditMode(false); }}
              className={`flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl transition-all duration-200 ${active ? 'bg-indigo-50' : 'hover:bg-gray-50'}`}
            >
              <Icon size={21} className={active ? 'text-indigo-600' : 'text-gray-400'} />
              <span className={`text-[10px] font-semibold ${active ? 'text-indigo-600' : 'text-gray-400'}`}>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 bg-gray-900/90 backdrop-blur-sm text-white px-5 py-2.5 rounded-full text-sm shadow-xl z-50 animate-in slide-in-from-top-4 whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}
