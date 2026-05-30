import React, { useState, useMemo, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  Calendar, Wallet, Users, Download, Edit2, 
  CheckCircle2, XCircle, PieChart, Home, Clock, 
  BarChart2, Settings, User, DollarSign, Bookmark,
  ArrowDownLeft, FileText, Bell, Shield, LogOut, ChevronRight
} from 'lucide-react';

// --- FIREBASE IMPORTS ---
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';

// Inisialisasi Firebase (di luar komponen utama)
let app, auth, db, appId;
try {
  const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
  appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
  
  if (firebaseConfig) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
} catch (e) {
  console.error("Firebase init error:", e);
}

// Data awal (Mock Data Default)
const initialMembers = [
  { id: 1, name: 'Wahyu', amount: 120000, hasPaid: true, date: '2026-03-01T10:30:00' },
  { id: 2, name: 'Ages', amount: 120000, hasPaid: true, date: '2026-03-02T14:15:00' },
  { id: 3, name: 'Cak Edi', amount: 0, hasPaid: false, date: null },
  { id: 4, name: 'Manda', amount: 120000, hasPaid: true, date: '2026-03-05T09:00:00' },
  { id: 5, name: 'Nisa', amount: 0, hasPaid: false, date: null },
  { id: 6, name: 'Cak Sugeng', amount: 120000, hasPaid: true, date: '2026-03-10T16:45:00' },
  { id: 7, name: 'Mbak Wiwik', amount: 120000, hasPaid: true, date: '2026-03-12T11:20:00' },
];

const DEFAULT_FEE = 120000;

// Helper Utilities
const formatRupiah = (number) => {
  if (number === 0) return '-';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 2,
  }).format(number);
};

const getAvatarColor = (name) => {
  const colors = [
    'bg-purple-100 text-purple-600', 'bg-blue-100 text-blue-600',
    'bg-orange-100 text-orange-600', 'bg-green-100 text-green-600',
    'bg-red-100 text-red-600', 'bg-pink-100 text-pink-600', 'bg-teal-100 text-teal-600'
  ];
  const charCode = name.charCodeAt(0) + name.charCodeAt(name.length - 1);
  return colors[charCode % colors.length];
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export default function App() {
  const [currentTab, setCurrentTab] = useState('beranda');
  const [members, setMembers] = useState(initialMembers);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [user, setUser] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false); // State untuk menyembunyikan elemen saat difoto

  // --- 1. MEMUAT MODUL PENGAMBILAN FOTO (html2canvas) ---
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    script.async = true;
    document.body.appendChild(script);
    return () => {
      if (document.body.contains(script)) document.body.removeChild(script);
    };
  }, []);

  // --- 2. SISTEM LOGIN OTOMATIS & PENYIMPANAN DATA (CLOUD) ---
  useEffect(() => {
    if (!auth) return;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error('Auth error', error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // Sinkronisasi Data Real-time
  useEffect(() => {
    if (!user || !db) return;
    const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'kas_data', 'members');
    
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        setMembers(docSnap.data().members);
      } else {
        // Jika belum ada data di cloud, simpan data default
        setDoc(docRef, { members: initialMembers });
      }
    }, (error) => {
      console.error("Firestore sync error:", error);
    });

    return () => unsubscribe();
  }, [user]);

  // Kalkulasi data secara dinamis
  const { totalCash, paidCount, totalMembers, progressPercentage, unpaidCount, totalExpected } = useMemo(() => {
    const totalMembers = members.length;
    const paidMembers = members.filter(m => m.hasPaid);
    const paidCount = paidMembers.length;
    const unpaidCount = totalMembers - paidCount;
    const totalCash = paidMembers.reduce((sum, m) => sum + m.amount, 0);
    const totalExpected = totalMembers * DEFAULT_FEE;
    const progressPercentage = Math.round((paidCount / totalMembers) * 100);
    return { totalCash, paidCount, totalMembers, progressPercentage, unpaidCount, totalExpected };
  }, [members]);

  // Handler ubah status pembayaran
  const togglePaymentStatus = async (id) => {
    if (!isEditMode) return;
    
    const newMembers = members.map(member => {
      if (member.id === id) {
        const newStatus = !member.hasPaid;
        return {
          ...member,
          hasPaid: newStatus,
          amount: newStatus ? DEFAULT_FEE : 0,
          date: newStatus ? new Date().toISOString() : null
        };
      }
      return member;
    });

    // Update state lokal (biar cepat/optimistic UI)
    setMembers(newMembers);

    // Simpan ke Cloud Database (permanen)
    if (user && db) {
      const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'kas_data', 'members');
      try {
        await setDoc(docRef, { members: newMembers });
      } catch (e) {
        console.error("Error saving to cloud:", e);
      }
    }
  };

  const showNotification = (msg) => {
    setToastMessage(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  // Handler untuk mengunduh foto Beranda
  const handleDownload = async () => {
    if (!window.html2canvas) {
      showNotification("Sistem unduhan sedang dimuat. Coba beberapa detik lagi.");
      return;
    }
    
    setIsCapturing(true); // Sembunyikan elemen tertentu sebelum dipotret
    showNotification("Memproses gambar...");

    // Jeda sedikit untuk memberi waktu React mengubah state isCapturing
    setTimeout(async () => {
      try {
        const element = document.getElementById('capture-area');
        const canvas = await window.html2canvas(element, { 
          scale: 2, 
          useCORS: true,
          backgroundColor: '#f9fafb' // Warna bg-gray-50
        });
        
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `Laporan-Kas-${new Date().getTime()}.png`;
        link.href = dataUrl;
        link.click();
        
        showNotification("Foto berhasil diunduh!");
      } catch (error) {
        console.error("Download error", error);
        showNotification("Gagal mengunduh foto.");
      } finally {
        setIsCapturing(false); // Kembalikan elemen seperti semula
      }
    }, 300);
  };

  // --- RENDER HALAMAN BERANDA ---
  const renderBeranda = () => (
    <div id="capture-area" className={`animate-in fade-in duration-300 bg-gray-50 ${isCapturing ? 'pb-10 pt-4 px-2' : 'pb-24'}`}>
      
      {/* Jika difoto, tambahkan judul Laporan kecil di atas */}
      {isCapturing && (
        <div className="text-center text-gray-400 text-xs mb-4 font-semibold tracking-widest">
          BUKTI LAPORAN KAS DIGITAL
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="bg-gradient-to-br from-blue-400 to-indigo-600 px-6 pt-10 pb-16 rounded-b-[2.5rem]">
        <div className="flex justify-between items-start mb-2">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1">Manajemen Kas</h1>
            <p className="text-blue-100 text-sm">Kelola kas dengan mudah dan rapi</p>
          </div>
          <button className="bg-white/20 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-sm font-medium flex items-center gap-1">
            <Calendar size={16} />
            Mar 2026
          </button>
        </div>
      </div>

      {/* SUMMARY CARD */}
      <div className="-mt-10 mx-5 bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-5 border border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-[#f4f3ff] flex items-center justify-center text-indigo-500">
            <Wallet size={28} />
          </div>
          <div>
            <p className="text-gray-500 text-sm font-medium mb-0.5">Total Kas</p>
            <h2 className="text-xl font-bold text-gray-900">{formatRupiah(totalCash).replace('Rp', 'Rp ')}</h2>
          </div>
        </div>
        <div className="bg-gray-50 p-3 rounded-xl min-w-[120px]">
          <div className="flex items-center gap-2 mb-2">
            <div className="bg-indigo-500 text-white rounded-full p-1">
              <Users size={12} />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 leading-tight">{paidCount} dari {totalMembers} anggota</p>
              <p className="text-[10px] text-gray-500">sudah bayar</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-green-500 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progressPercentage}%` }}
              ></div>
            </div>
            <span className="text-[10px] font-bold text-gray-500">{progressPercentage}%</span>
          </div>
        </div>
      </div>

      {/* ACTION BUTTONS (Sembunyikan saat di-foto) */}
      {!isCapturing && (
        <div className="grid grid-cols-2 gap-4 px-5 mt-6" data-html2canvas-ignore>
          <button 
            onClick={handleDownload}
            className="bg-[#ff5b69] hover:bg-rose-500 text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 shadow-sm transition active:scale-95"
          >
            <Download size={18} />
            Unduh Foto
          </button>
          <button 
            onClick={() => setIsEditMode(!isEditMode)}
            className={`${isEditMode ? 'bg-indigo-700 ring-2 ring-indigo-300 ring-offset-2' : 'bg-[#6366f1]'} hover:bg-indigo-600 text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 shadow-sm transition active:scale-95`}
          >
            <Edit2 size={18} />
            {isEditMode ? 'Selesai Edit' : 'Edit Kas'}
          </button>
        </div>
      )}

      {/* MEMBERS LIST */}
      <div className={`bg-white mx-5 mt-6 rounded-2xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.02)] border border-gray-100 relative ${isCapturing ? 'mt-4' : ''}`}>
        {isEditMode && !isCapturing && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-md animate-pulse">
            MODE EDIT AKTIF: Klik nama untuk ubah
          </div>
        )}
        
        <div className="flex items-center justify-between text-gray-400 text-xs font-semibold mb-3 border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2 w-[45%]"><User size={14} /> Nama</div>
          <div className="flex items-center gap-1 w-[30%]"><DollarSign size={14} /> Jumlah</div>
          <div className="flex items-center gap-1 w-[25%] justify-end"><Bookmark size={14} /> Status</div>
        </div>

        <div className="space-y-1">
          {members.map((member) => (
            <div 
              key={member.id} 
              onClick={() => togglePaymentStatus(member.id)}
              className={`flex items-center justify-between py-3 border-b border-gray-50 last:border-0 transition-colors ${isEditMode ? 'cursor-pointer hover:bg-indigo-50 rounded-lg px-2 -mx-2' : ''}`}
            >
              <div className="flex items-center gap-3 w-[45%]">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${getAvatarColor(member.name)}`}>
                  {member.name.charAt(0).toUpperCase()}
                </div>
                <span className="font-medium text-gray-800 text-sm truncate">{member.name}</span>
              </div>
              
              <div className="w-[30%] text-sm text-gray-600 font-medium">
                {formatRupiah(member.amount)}
              </div>
              
              <div className="w-[25%] flex justify-end">
                {member.hasPaid ? (
                  <span className="bg-green-100 text-green-600 text-[10px] font-bold px-2 py-1.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 size={12} fill="currentColor" className="text-green-100 bg-green-600 rounded-full" />
                    SUDAH
                  </span>
                ) : (
                  <span className="bg-red-100 text-red-500 text-[10px] font-bold px-2 py-1.5 rounded-full flex items-center gap-1">
                    <XCircle size={12} fill="currentColor" className="text-red-100 bg-red-500 rounded-full" />
                    Belum
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FOOTER TOTAL SUMMARY */}
      <div className="bg-white mx-5 mt-6 rounded-2xl p-4 shadow-[0_8px_30px_rgb(0,0,0,0.02)] border border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-100 text-indigo-600 p-2 rounded-full">
            <PieChart size={20} />
          </div>
          <span className="font-medium text-gray-800">Total Kas</span>
        </div>
        <span className="text-xl font-bold text-[#0b1b3d]">{formatRupiah(totalCash).replace('Rp', 'Rp ')}</span>
      </div>
    </div>
  );

  // --- RENDER HALAMAN RIWAYAT ---
  const renderRiwayat = () => {
    const history = members
      .filter(m => m.hasPaid && m.date)
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    return (
      <div className="pb-24 min-h-screen bg-gray-50 animate-in fade-in duration-300">
        <div className="bg-white pt-10 pb-4 px-6 shadow-sm sticky top-0 z-10">
          <h1 className="text-2xl font-bold text-gray-900">Riwayat Transaksi</h1>
          <p className="text-gray-500 text-sm">Aktivitas pembayaran kas anggota</p>
        </div>

        <div className="px-5 mt-6 space-y-4">
          {history.length === 0 ? (
            <div className="text-center py-10 text-gray-400">Belum ada riwayat pembayaran.</div>
          ) : (
            history.map((item, idx) => (
              <div key={idx} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                    <ArrowDownLeft size={20} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-800 text-sm">{item.name} <span className="font-normal text-gray-500">bayar kas</span></h3>
                    <p className="text-xs text-gray-400 mt-0.5">{formatDate(item.date)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-bold text-green-600 text-sm">+{formatRupiah(item.amount)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  // --- RENDER HALAMAN LAPORAN ---
  const renderLaporan = () => (
    <div className="pb-24 min-h-screen bg-gray-50 animate-in fade-in duration-300">
      <div className="bg-white pt-10 pb-4 px-6 shadow-sm sticky top-0 z-10">
        <h1 className="text-2xl font-bold text-gray-900">Laporan Keuangan</h1>
        <p className="text-gray-500 text-sm">Ringkasan kas bulan Maret 2026</p>
      </div>

      <div className="px-5 mt-6">
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 mb-2">
              <FileText size={16} />
            </div>
            <p className="text-xs text-gray-500 mb-1">Terkumpul</p>
            <p className="text-sm font-bold text-gray-900">{formatRupiah(totalCash)}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 mb-2">
              <BarChart2 size={16} />
            </div>
            <p className="text-xs text-gray-500 mb-1">Sisa Target</p>
            <p className="text-sm font-bold text-gray-900">{formatRupiah(totalExpected - totalCash)}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 mb-6">
          <h3 className="font-bold text-gray-800 mb-4 text-sm">Status Pembayaran Anggota</h3>
          
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Sudah Bayar ({paidCount})</span>
            <span className="text-sm font-bold text-green-500">{progressPercentage}%</span>
          </div>
          <div className="w-full h-2 bg-gray-100 rounded-full mb-4">
            <div className="h-full bg-green-500 rounded-full" style={{ width: `${progressPercentage}%` }}></div>
          </div>

          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Belum Bayar ({unpaidCount})</span>
            <span className="text-sm font-bold text-red-400">{100 - progressPercentage}%</span>
          </div>
          <div className="w-full h-2 bg-gray-100 rounded-full">
            <div className="h-full bg-red-400 rounded-full" style={{ width: `${100 - progressPercentage}%` }}></div>
          </div>
        </div>

        {unpaidCount > 0 && (
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-gray-800 mb-3 text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500"></span>
              Menunggu Pembayaran
            </h3>
            <div className="space-y-3">
              {members.filter(m => !m.hasPaid).map(member => (
                <div key={member.id} className="flex justify-between items-center text-sm border-b border-gray-50 pb-2 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500">
                      {member.name.charAt(0)}
                    </div>
                    <span className="text-gray-700">{member.name}</span>
                  </div>
                  <span className="text-red-500 font-medium">Rp120.000</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // --- RENDER HALAMAN PENGATURAN ---
  const renderPengaturan = () => (
    <div className="pb-24 min-h-screen bg-gray-50 animate-in fade-in duration-300">
      <div className="bg-white pt-10 pb-4 px-6 shadow-sm sticky top-0 z-10">
        <h1 className="text-2xl font-bold text-gray-900">Pengaturan</h1>
        <p className="text-gray-500 text-sm">Konfigurasi aplikasi kas</p>
      </div>

      <div className="px-5 mt-6 space-y-6">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
            <User size={32} />
          </div>
          <div>
            <h3 className="font-bold text-gray-900">Admin Bendahara</h3>
            <p className="text-sm text-gray-500">Cloud Sync: <span className="text-green-500 font-bold text-xs">Aktif</span></p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-50 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition" onClick={() => showNotification("Fitur ini dalam pengembangan")}>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-500"><Wallet size={16} /></div>
              <span className="text-sm font-medium text-gray-800">Nominal Kas Default</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">Rp120.000</span>
              <ChevronRight size={16} className="text-gray-300" />
            </div>
          </div>
          
          <div className="p-4 border-b border-gray-50 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-orange-50 flex items-center justify-center text-orange-500"><Bell size={16} /></div>
              <span className="text-sm font-medium text-gray-800">Notifikasi WhatsApp</span>
            </div>
            <div className="w-10 h-5 bg-indigo-500 rounded-full relative cursor-pointer shadow-inner">
              <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full shadow"></div>
            </div>
          </div>
        </div>

        <button className="w-full bg-red-50 text-red-600 py-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-100 transition">
          <LogOut size={18} />
          Keluar dari Aplikasi
        </button>

      </div>
    </div>
  );

  const navItems = [
    { id: 'beranda', icon: Home, label: 'Beranda' },
    { id: 'riwayat', icon: Clock, label: 'Riwayat' },
    { id: 'laporan', icon: BarChart2, label: 'Laporan' },
    { id: 'pengaturan', icon: Settings, label: 'Pengaturan' }
  ];

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 relative shadow-2xl overflow-hidden font-sans text-gray-800">
      
      {/* RENDER KONTEN */}
      {currentTab === 'beranda' && renderBeranda()}
      {currentTab === 'riwayat' && renderRiwayat()}
      {currentTab === 'laporan' && renderLaporan()}
      {currentTab === 'pengaturan' && renderPengaturan()}

      {/* BOTTOM NAVIGATION FIXED (disembunyikan saat sedang mengambil foto) */}
      {!isCapturing && (
        <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-100 px-6 py-3 flex justify-between items-center z-50">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            
            return (
              <button 
                key={item.id}
                onClick={() => {
                  setCurrentTab(item.id);
                  setIsEditMode(false);
                }}
                className={`flex flex-col items-center gap-1 transition-colors duration-200 ${isActive ? 'text-indigo-600' : 'text-gray-400 hover:text-gray-600'}`}
              >
                <Icon size={22} className={isActive ? 'fill-indigo-600/20' : ''} />
                <span className={`text-[10px] ${isActive ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
                <div className={`w-4 h-0.5 rounded-full mt-0.5 transition-all duration-300 ${isActive ? 'bg-indigo-600 opacity-100 scale-100' : 'bg-transparent opacity-0 scale-0'}`}></div>
              </button>
            )
          })}
        </div>
      )}

      {/* TOAST NOTIFICATION */}
      {showToast && (
        <div className="fixed top-10 left-1/2 -translate-x-1/2 bg-gray-900/90 backdrop-blur-sm text-white px-5 py-2.5 rounded-full text-sm shadow-xl z-50 animate-in slide-in-from-top-5 whitespace-nowrap">
          {toastMessage}
        </div>
      )}

    </div>
  );
}


