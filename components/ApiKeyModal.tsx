
import React, { useEffect, useState } from 'react';
import { Key, ExternalLink, AlertCircle, Save } from 'lucide-react';

const ApiKeyModal: React.FC = () => {
  const [hasKey, setHasKey] = useState<boolean>(false);
  const [inputKey, setInputKey] = useState<string>('');

  useEffect(() => {
    const checkKey = () => {
      const storedKey = localStorage.getItem('GEMINI_API_KEY');
      // Ưu tiên key từ biến môi trường của hệ thống (Vercel)
      if (process.env.API_KEY) {
        setHasKey(true);
      } else if (storedKey) {
        // Nếu không có biến môi trường nhưng có localStorage, gán tạm vào process.env để các service sử dụng
        (window as any).process = (window as any).process || { env: {} };
        (window as any).process.env = (window as any).process.env || {};
        (window as any).process.env.API_KEY = storedKey;
        setHasKey(true);
      }
    };
    checkKey();
    const interval = setInterval(checkKey, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleSaveKey = () => {
    if (!inputKey.trim()) {
      alert("Vui lòng nhập API Key!");
      return;
    }
    localStorage.setItem('GEMINI_API_KEY', inputKey.trim());
    (window as any).process = (window as any).process || { env: {} };
    (window as any).process.env = (window as any).process.env || {};
    (window as any).process.env.API_KEY = inputKey.trim();
    setHasKey(true);
    window.location.reload();
  };

  const handleOpenSelectKey = async () => {
    if ((window as any).aistudio?.openSelectKey) {
      await (window as any).aistudio.openSelectKey();
      setHasKey(true);
    }
  };

  if (hasKey) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-xl p-4">
      <div className="bg-white rounded-[3rem] p-10 max-w-lg w-full text-center shadow-[0_50px_100px_rgba(0,0,0,0.5)] animate-in zoom-in-95 duration-500">
        <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center mx-auto mb-8 text-blue-600">
          <Key size={40} />
        </div>
        <h2 className="text-3xl font-black text-gray-900 mb-4 uppercase tracking-tighter">Cấu hình API Key</h2>
        <p className="text-gray-500 mb-8 font-medium leading-relaxed">
          Vui lòng nhập khóa Gemini API để sử dụng tính năng AI soạn câu hỏi tự động.
        </p>
        
        <div className="space-y-6">
          <div className="relative">
            <input 
              type="text"
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              className="w-full p-6 border-4 border-gray-100 rounded-[2rem] focus:border-blue-500 outline-none font-bold text-black shadow-inner bg-gray-50 pr-16"
              placeholder="Dán API Key tại đây..."
            />
            <Key className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400" size={24} />
          </div>

          <button 
            onClick={handleSaveKey}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-6 rounded-[2rem] shadow-xl shadow-blue-500/20 flex items-center justify-center gap-4 transition-all active:scale-95 uppercase tracking-widest text-lg"
          >
            <Save size={24} /> LƯU KHÓA API
          </button>
          
          <div className="flex flex-col gap-3">
            <a 
              href="https://aistudio.google.com/app/apikey" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 text-xs font-bold text-blue-500 hover:underline uppercase tracking-widest"
            >
              Lấy khóa API miễn phí tại đây <ExternalLink size={14} />
            </a>

            {(window as any).aistudio?.openSelectKey && (
              <button 
                onClick={handleOpenSelectKey}
                className="text-[10px] font-black text-gray-400 hover:text-blue-600 uppercase tracking-widest transition-colors"
              >
                Hoặc chọn từ Google AI Studio
              </button>
            )}
          </div>
        </div>

        <div className="mt-10 p-5 bg-blue-50 rounded-2xl border border-blue-100 flex items-start gap-4 text-left">
          <AlertCircle className="text-blue-500 flex-shrink-0" size={20} />
          <p className="text-[11px] text-blue-700 font-bold leading-relaxed">
            API Key được lưu trong trình duyệt của bạn. Nếu bạn đã cài đặt qua Vercel Environment Variable (GEMINI_API_KEY), hệ thống sẽ ưu tiên dùng biến đó.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ApiKeyModal;
