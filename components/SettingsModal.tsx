
import React, { useState, useRef, useEffect } from 'react';
import { Question, SpinSpeed } from '../types';
import { Trash2, X, AlertTriangle, ListChecks, ClipboardPaste, Sparkles, Cpu, Settings } from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";

interface SettingsModalProps {
  names: string[];
  questions: Question[];
  currentSpeed: SpinSpeed;
  onSave: (names: string[], questions: Question[], speed: SpinSpeed) => void;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ names, questions, currentSpeed, onSave, onClose }) => {
  const [activeTab, setActiveTab] = useState<'students' | 'questions' | 'config'>('students');
  const [namesText, setNamesText] = useState(names.join('\n'));
  
  const [rawInputText, setRawInputText] = useState('');
  const [aiTopic, setAiTopic] = useState('');
  const [currentQuestions, setCurrentQuestions] = useState<Question[]>(questions);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  
  const [speed, setSpeed] = useState<SpinSpeed>(currentSpeed);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === 'questions' && (window as any).MathJax && previewRef.current) {
      setTimeout(() => {
        (window as any).MathJax.typesetPromise([previewRef.current]).catch((err: any) => console.log("MathJax Error:", err));
      }, 100);
    }
  }, [currentQuestions, activeTab]);

  const handleAiAction = async (topicOrText: string, mode: 'extract' | 'create') => {
    const input = topicOrText.trim();
    if (!input) {
      setStatusMessage(mode === 'create' ? "Vui lòng nhập chủ đề cần tạo câu hỏi!" : "Vui lòng dán văn bản câu hỏi trước!");
      return;
    }

    setIsProcessing(true);
    setStatusMessage(mode === 'create' ? `Đang soạn thảo 10 câu hỏi mới: ${input}...` : "Đang trích xuất dữ liệu câu hỏi...");

    try {
      const apiKey = process.env.API_KEY || localStorage.getItem('GEMINI_API_KEY') || '';
      const ai = new GoogleGenAI({ apiKey });
      
      const systemInstruction = mode === 'create'
        ? "Bạn là một giáo viên chuyên nghiệp tại Việt Nam. Nhiệm vụ của bạn là tạo ra các câu hỏi trắc nghiệm chuẩn GDPT 2018."
        : "Bạn là chuyên gia trích xuất dữ liệu. Chuyển văn bản thô sang mảng JSON câu hỏi trắc nghiệm.";

      const prompt = mode === 'create' 
        ? `Hãy tạo 10 câu hỏi trắc nghiệm về chủ đề: "${input}". 
           Yêu cầu:
           - Trả về danh sách dưới dạng mảng JSON.
           - Cấu trúc: { "q": "nội dung", "options": ["A", "B", "C", "D"], "correct": 0-3 }.
           - SỬ DỤNG LATEX CHO CÔNG THỨC: bọc trong $...$. 
           - QUAN TRỌNG: Với các lệnh như \\ce hoặc \\frac, bạn PHẢI sử dụng 2 dấu gạch chéo ngược trong chuỗi JSON (ví dụ: "$\\ce{H2O}$" hoặc "$\\frac{1}{2}$").
           - Ngôn ngữ: Tiếng Việt 100%.`
        : `Trích xuất các câu hỏi trắc nghiệm từ văn bản sau sang định dạng JSON mảng các đối tượng {q, options, correct}. 
           QUAN TRỌNG: Đảm bảo các ký tự gạch chéo ngược (backslash) trong LaTeX được viết kép (ví dụ: \\\\ce).
           Văn bản: ${input}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          systemInstruction: systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                q: { type: Type.STRING },
                options: { 
                  type: Type.ARRAY, 
                  items: { type: Type.STRING } 
                },
                correct: { type: Type.INTEGER }
              },
              required: ["q", "options", "correct"]
            }
          }
        },
      });

      const text = response.text;
      if (text) {
        const data = JSON.parse(text);
        if (Array.isArray(data)) {
          setCurrentQuestions(data);
          setStatusMessage(`Đã ${mode === 'create' ? 'tạo' : 'trích xuất'} thành công ${data.length} câu hỏi!`);
        }
      }
    } catch (err: any) {
      console.error(err);
      setStatusMessage("Lỗi AI: " + (err.message || "Không xác định"));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSave = () => {
    const finalNames = namesText.split('\n').map(n => n.trim()).filter(n => n !== '');
    onSave(finalNames, currentQuestions, speed);
  };

  const labels = ['A', 'B', 'C', 'D'];

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="bg-white rounded-[2rem] w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="p-6 border-b flex justify-between items-center bg-gray-50">
          <h2 className="text-2xl font-black text-gray-800 flex items-center gap-3">
            <Cpu className="text-blue-600" /> CÀI ĐẶT HỆ THỐNG
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition">
            <X size={24} />
          </button>
        </div>

        <div className="flex border-b text-sm font-bold uppercase tracking-widest">
          <button 
            onClick={() => setActiveTab('students')}
            className={`flex-1 py-4 flex items-center justify-center gap-2 border-b-4 transition ${activeTab === 'students' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
          >
            <ListChecks size={18} /> Học Sinh
          </button>
          <button 
            onClick={() => setActiveTab('questions')}
            className={`flex-1 py-4 flex items-center justify-center gap-2 border-b-4 transition ${activeTab === 'questions' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
          >
            <Sparkles size={18} /> Câu Hỏi (AI)
          </button>
          <button 
            onClick={() => setActiveTab('config')}
            className={`flex-1 py-4 flex items-center justify-center gap-2 border-b-4 transition ${activeTab === 'config' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
          >
            <Settings size={18} /> Cấu Hình
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8">
          {activeTab === 'students' && (
            <div className="space-y-4">
              <label className="block text-sm font-bold text-gray-500 uppercase tracking-widest">Danh sách học sinh (Mỗi dòng một tên)</label>
              <textarea 
                value={namesText}
                onChange={(e) => setNamesText(e.target.value)}
                className="w-full h-80 p-6 bg-gray-50 border-2 border-gray-100 rounded-3xl focus:border-blue-500 outline-none font-bold text-black shadow-inner resize-none placeholder:text-gray-400"
                placeholder="Nhập tên học sinh..."
              />
            </div>
          )}

          {activeTab === 'questions' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-blue-50 p-6 rounded-3xl border border-blue-100 space-y-4">
                  <h3 className="font-bold text-blue-800 flex items-center gap-2">
                    <Sparkles size={18} /> Tạo bằng chủ đề
                  </h3>
                  <input 
                    type="text"
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    placeholder="Ví dụ: Đạo hàm lớp 11, Hóa hữu cơ..."
                    className="w-full p-4 rounded-xl border-2 border-blue-200 outline-none focus:border-blue-500 font-bold text-black placeholder:text-gray-400"
                  />
                  <button 
                    disabled={isProcessing}
                    onClick={() => handleAiAction(aiTopic, 'create')}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-3 rounded-xl transition disabled:opacity-50 uppercase tracking-widest"
                  >
                    {isProcessing ? 'Đang tạo...' : 'Tạo 10 câu hỏi'}
                  </button>
                </div>

                <div className="bg-purple-50 p-6 rounded-3xl border border-purple-100 space-y-4">
                  <h3 className="font-bold text-purple-800 flex items-center gap-2">
                    <ClipboardPaste size={18} /> Trích xuất văn bản
                  </h3>
                  <textarea 
                    value={rawInputText}
                    onChange={(e) => setRawInputText(e.target.value)}
                    placeholder="Dán nội dung câu hỏi trắc nghiệm thô vào đây..."
                    className="w-full h-24 p-4 rounded-xl border-2 border-purple-200 outline-none focus:border-purple-500 resize-none font-bold text-black placeholder:text-gray-400"
                  />
                  <button 
                    disabled={isProcessing}
                    onClick={() => handleAiAction(rawInputText, 'extract')}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white font-black py-3 rounded-xl transition disabled:opacity-50 uppercase tracking-widest"
                  >
                    {isProcessing ? 'Đang trích xuất...' : 'Trích xuất ngay'}
                  </button>
                </div>
              </div>

              {statusMessage && (
                <div className="p-4 bg-orange-50 border border-orange-200 text-orange-700 rounded-2xl flex items-center gap-3 text-sm font-bold">
                  <AlertTriangle size={18} /> {statusMessage}
                </div>
              )}

              <div ref={previewRef} className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-gray-800 uppercase tracking-widest text-sm">Xem trước bộ câu hỏi ({currentQuestions.length})</h3>
                  <button onClick={() => setCurrentQuestions([])} className="text-red-500 hover:text-red-700 text-xs font-bold uppercase">Xóa tất cả</button>
                </div>
                {currentQuestions.map((q, i) => (
                  <div key={i} className="p-6 bg-gray-50 rounded-2xl border border-gray-100 relative group">
                    <button 
                      onClick={() => setCurrentQuestions(curr => curr.filter((_, idx) => idx !== i))}
                      className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition"
                    >
                      <Trash2 size={18} />
                    </button>
                    <p className="font-bold text-black mb-4 pr-8"><span className="text-blue-600">Câu {i+1}:</span> {q.q}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                      {q.options.map((opt, oi) => (
                        <div key={oi} className={`p-2 rounded-lg ${oi === q.correct ? 'bg-green-100 text-green-800 border border-green-200 font-bold' : 'text-gray-700 font-medium'}`}>
                          {labels[oi]}. {opt}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'config' && (
            <div className="space-y-6">
              <label className="block text-sm font-bold text-gray-500 uppercase tracking-widest">Tốc độ quay vòng quay</label>
              <div className="grid grid-cols-3 gap-4">
                {[1000, 3000, 5000].map((s) => (
                  <button
                    key={s}
                    onClick={() => setSpeed(s as SpinSpeed)}
                    className={`py-6 rounded-3xl border-4 font-black transition-all ${speed === s ? 'border-blue-600 bg-blue-50 text-blue-600' : 'border-gray-100 text-gray-400 hover:border-gray-200'}`}
                  >
                    {s === 1000 ? 'NHANH' : (s === 3000 ? 'VỪA' : 'CHẬM')}
                    <div className="text-[10px] opacity-60 mt-1">({s/1000} giây)</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-8 border-t bg-gray-50 flex gap-4">
          <button 
            onClick={handleSave}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white font-black py-5 rounded-3xl shadow-xl shadow-green-500/20 uppercase tracking-widest transition-all active:scale-95"
          >
            Lưu Thay Đổi
          </button>
          <button 
            onClick={onClose}
            className="px-10 bg-gray-200 hover:bg-gray-300 text-gray-600 font-bold py-5 rounded-3xl uppercase tracking-widest transition-all"
          >
            Hủy
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
