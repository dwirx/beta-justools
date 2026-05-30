import React, { useState, useEffect, useRef } from 'react';
import { FileDown, Moon, Sun, Github, Languages, Tent, FileText, Upload } from 'lucide-react';

export default function App() {
  const [isDark, setIsDark] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Fungsi untuk menangani proses pengunduhan gambar
  const downloadImage = (file) => {
    if (!file) return;

    // Memastikan file adalah gambar
    if (!file.type.startsWith('image/')) {
      alert('File yang dimasukkan bukan gambar.');
      return;
    }

    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    
    // Menetapkan nama file unduhan
    const extension = file.type.split('/')[1] || 'png';
    a.download = file.name && file.name !== 'image.png' 
      ? file.name 
      : `gambar-unduhan-${Date.now()}.${extension}`;
      
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Menangani event paste (CTRL+V) dari seluruh window
  useEffect(() => {
    const handlePaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          downloadImage(file);
          // Mencegah paste default jika kita menangani gambar
          e.preventDefault(); 
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  // Menangani Drag & Drop
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      downloadImage(files[0]);
    }
  };

  // Menangani klik pada area dropzone
  const handleClick = () => {
    fileInputRef.current?.click();
  };

  // Menangani pemilihan file melalui input
  const handleFileChange = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      downloadImage(files[0]);
    }
    // Reset nilai input agar file yang sama bisa dipilih lagi jika perlu
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-4 sm:p-8 transition-colors duration-300 ${isDark ? 'bg-[#111111] text-white' : 'bg-gray-50 text-gray-900'}`}>
      
      {/* Kontainer Utama Dropzone */}
      <div 
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          w-full max-w-5xl h-[60vh] min-h-[400px] 
          flex flex-col items-center justify-center 
          border-2 border-dashed rounded-lg cursor-pointer 
          transition-all duration-200 ease-in-out group
          ${isDragging 
            ? (isDark ? 'border-pink-500 bg-[#1a1a1a]' : 'border-pink-500 bg-pink-50') 
            : (isDark ? 'border-gray-600 hover:border-gray-400 bg-transparent hover:bg-[#151515]' : 'border-gray-400 hover:border-gray-600 bg-white hover:bg-gray-100')
          }
        `}
      >
        <div className="flex flex-col items-center space-y-6 text-center px-4">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight">
            TEMPEL GAMBAR UNTUK MENGUNDUH
          </h1>
          
          <FileDown 
            size={48} 
            strokeWidth={1.5} 
            className={`transition-transform duration-300 group-hover:scale-110 ${isDark ? 'text-white' : 'text-gray-800'}`} 
          />
          
          <p className={`text-sm italic mt-8 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Anda juga bisa klik di sini
          </p>
        </div>

        {/* Input file tersembunyi */}
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept="image/*" 
          className="hidden" 
        />
      </div>

      {/* Instruksi Tambahan */}
      <div className="mt-8 text-center text-sm sm:text-base">
        <p className={isDark ? 'text-gray-300' : 'text-gray-600'}>
          Gunakan kombinasi tombol <span className="font-semibold text-pink-600 dark:text-pink-500">CTRL+V</span> untuk menempelkan gambar dari papan klip Anda.
        </p>
      </div>

      {/* Navigasi / Ikon Bawah */}
      <div className="mt-8 flex flex-col items-center space-y-4">
        {/* Ikon Baris 1 */}
        <div className="flex items-center space-x-4">
          <button className={`p-2 rounded-md hover:bg-black/10 dark:hover:bg-white/10 transition-colors ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`} aria-label="Tent">
            <Tent size={20} />
          </button>
          <button className={`p-2 rounded-md hover:bg-black/10 dark:hover:bg-white/10 transition-colors ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`} aria-label="Document">
            <FileText size={20} />
          </button>
        </div>

        {/* Ikon Baris 2 */}
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => setIsDark(!isDark)}
            className={`p-2 rounded-md hover:bg-black/10 dark:hover:bg-white/10 transition-colors ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`} 
            aria-label="Toggle Theme"
          >
            {isDark ? <Moon size={20} /> : <Sun size={20} />}
          </button>
          <button className={`p-2 rounded-md hover:bg-black/10 dark:hover:bg-white/10 transition-colors ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`} aria-label="GitHub">
            <Github size={20} />
          </button>
          <button className={`p-2 rounded-md hover:bg-black/10 dark:hover:bg-white/10 transition-colors ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`} aria-label="Languages">
            <Languages size={20} />
          </button>
        </div>
      </div>
      
    </div>
  );
}