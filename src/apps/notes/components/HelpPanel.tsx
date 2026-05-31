import React from 'react';

interface HelpPanelProps {
  show: boolean;
  onClose: () => void;
}

const sections = [
  {
    title: '✍️ Mode Menulis',
    items: [
      ['Ctrl + Enter', 'Simpan ke riwayat'],
      ['Tombol Baru', 'Buat dokumen baru'],
      ['Tombol Riwayat', 'Lihat & kelola catatan tersimpan'],
    ],
  },
  {
    title: '🧮 Mode Kalkulator',
    items: [
      ['# Judul', 'Buat header (reset sum)'],
      ['total / sum', 'Jumlahkan semua baris di atas'],
      ['1k, 5M, 2B', 'Ribu, juta, miliar'],
      ['$100 + 50EUR', 'Kalkulasi multi-currency'],
      ['20CAD in USD', 'Konversi mata uang'],
      ['100 + 25%', 'Tambah persentase'],
      ['25% of 100', 'Hitung persentase'],
      ['x = 500', 'Simpan variabel'],
      ['x + 100', 'Gunakan variabel'],
      ['Klik hasil', 'Salin ke clipboard'],
    ],
  },
  {
    title: '🔗 Berbagi',
    items: [
      ['Tombol Share', 'Salin URL dengan teks terkompresi'],
      ['URL hash', 'Teks tersimpan di URL secara otomatis'],
      ['localStorage', 'Draft tersimpan otomatis di browser'],
      ['IndexedDB', 'Riwayat tersimpan permanen di browser'],
    ],
  },
  {
    title: '💱 Mata Uang Didukung',
    items: [
      ['Simbol', '$ € £ ¥ ₩ ₽ ₹ ₺ ฿ ₫'],
      ['Kode ISO', 'USD EUR GBP JPY IDR dll'],
      ['Rate', 'Live dari open.er-api.com (cache 1 jam)'],
    ],
  },
];

export function HelpPanel({ show, onClose }: HelpPanelProps) {
  return (
    <>
      <div
        className={`fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-30 transition-opacity duration-300 ${show ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      <div className={`fixed top-0 left-0 h-[100dvh] bg-white w-full sm:w-96 shadow-2xl z-40 flex flex-col transition-transform duration-300 ease-out ${show ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center shrink-0">
          <h2 className="font-semibold text-slate-800">Panduan Penggunaan</h2>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {sections.map(sec => (
            <div key={sec.title}>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{sec.title}</h3>
              <div className="space-y-1">
                {sec.items.map(([key, val]) => (
                  <div key={key} className="flex justify-between items-start gap-3 py-1.5 border-b border-slate-50">
                    <code className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono shrink-0">{key}</code>
                    <span className="text-xs text-slate-500 text-right">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="bg-blue-50 rounded-xl p-3 text-xs text-blue-700 leading-relaxed">
            <strong>💡 Tips:</strong> Mulai baris dengan <code className="bg-blue-100 px-1 rounded"># Judul</code> untuk membuat header. Tulis <code className="bg-blue-100 px-1 rounded">total</code> di baris baru untuk menjumlahkan semua angka di atas header tersebut.
          </div>
        </div>
      </div>
    </>
  );
}
