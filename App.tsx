
import React, { useState, useCallback } from 'react';
import { Settings, RefreshCw, Volume2, VolumeX, GraduationCap } from 'lucide-react';
import Wheel from './components/Wheel';
import QuestionModal from './components/QuestionModal';
import SettingsModal from './components/SettingsModal';
import ApiKeyModal from './components/ApiKeyModal';
import { Segment, Question, SpinSpeed, GameState } from './types';
import { PALETTE, DEFAULT_NAMES, DEFAULT_QUESTIONS } from './constants';
import { audioService } from './services/audioService';

const App: React.FC = () => {
  const [names, setNames] = useState<string[]>(DEFAULT_NAMES);
  const [questions, setQuestions] = useState<Question[]>(DEFAULT_QUESTIONS);
  const [spinSpeed, setSpinSpeed] = useState<SpinSpeed>(3000);
  const [gameState, setGameState] = useState<GameState>(GameState.IDLE);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [winnerIndex, setWinnerIndex] = useState<number | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showQuestion, setShowQuestion] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [confetti, setConfetti] = useState<{ id: number, left: string, color: string, duration: string }[]>([]);

  const segments: Segment[] = names.map((name, i) => ({
    text: name,
    color: PALETTE[i % PALETTE.length],
    textColor: PALETTE[i % PALETTE.length] === "#FFCA28" ? "#333" : "#FFF"
  }));

  const toggleSound = () => {
    const next = !isSoundEnabled;
    setIsSoundEnabled(next);
    audioService.setEnabled(next);
  };

  const handleSpinEnd = (index: number) => {
    setWinnerIndex(index);
    setGameState(GameState.QUESTION);
    
    if (questions.length > 0) {
      audioService.speak(`Mời bạn ${names[index]} trả lời câu hỏi`);
      setTimeout(() => setShowQuestion(true), 1200);
    } else {
      audioService.speak(`Chúc mừng bạn ${names[index]} đã may mắn trúng thưởng`);
      setTimeout(() => {
        setGameState(GameState.COMPLETED);
        setShowConfirmDelete(true);
      }, 1200);
    }
  };

  const createConfetti = useCallback(() => {
    const colors = ['#f00', '#0f0', '#00f', '#ff0', '#0ff'];
    const newConfetti = Array.from({ length: 60 }).map((_, i) => ({
      id: Date.now() + i,
      left: Math.random() * 100 + 'vw',
      color: colors[Math.floor(Math.random() * colors.length)],
      duration: (Math.random() * 2.5 + 1) + 's'
    }));
    setConfetti(newConfetti);
    setTimeout(() => setConfetti([]), 3500);
  }, []);

  const handleAnswer = (correct: boolean) => {
    if (correct) createConfetti();
    setShowQuestion(false);
    setShowConfirmDelete(true);
  };

  const handleSaveSettings = (newNames: string[], newQuestions: Question[], newSpeed: SpinSpeed) => {
    setNames(newNames);
    setQuestions(newQuestions);
    setSpinSpeed(newSpeed);
    setShowSettings(false);
  };

  const removeCurrentWinner = () => {
    if (winnerIndex !== null) {
      const updated = [...names];
      updated.splice(winnerIndex, 1);
      setNames(updated);
      setWinnerIndex(null);
    }
    setShowConfirmDelete(false);
    setGameState(GameState.IDLE);
  };

  const keepCurrentWinner = () => {
    setShowConfirmDelete(false);
    setGameState(GameState.IDLE);
    setWinnerIndex(null);
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-start overflow-y-auto pt-20 pb-32 px-4 bg-gradient-to-br from-[#001a1a] via-[#00332e] to-[#004d40]">
      <ApiKeyModal />

      {/* Background Decorative Blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-teal-500/10 rounded-full blur-[150px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-500/10 rounded-full blur-[150px]" />
      </div>

      {/* Floating Controls */}
      <div className="fixed top-8 left-8 z-[100]">
        <button 
          onClick={toggleSound}
          className="p-4 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md border border-white/20 shadow-2xl transition-all active:scale-90"
          title="Bật/Tắt âm thanh"
        >
          {isSoundEnabled ? <Volume2 className="w-6 h-6" /> : <VolumeX className="w-6 h-6" />}
        </button>
      </div>

      <div className="fixed top-8 right-8 z-[100]">
        <button 
          onClick={() => setShowSettings(true)}
          className="p-4 bg-blue-600 hover:bg-blue-500 text-white rounded-full shadow-2xl transition-all active:scale-90 border border-white/20"
          title="Cài đặt hệ thống"
        >
          <Settings className="w-6 h-6" />
        </button>
      </div>

      <div className="text-center mb-12 z-10 space-y-4">
        <h1 className="text-4xl md:text-6xl lg:text-8xl font-black uppercase tracking-tighter gold-metallic-text drop-shadow-[0_15px_15px_rgba(0,0,0,0.6)] animate-in slide-in-from-top-10 duration-700">
          Vòng Quay Học Tập
        </h1>
        <div className="h-2 w-48 bg-gradient-to-r from-transparent via-yellow-400/60 to-transparent mx-auto rounded-full" />
      </div>

      <div className="relative z-10 w-full max-w-full flex justify-center transform hover:scale-[1.02] transition-all duration-700">
        <Wheel 
          segments={segments} 
          spinSpeed={spinSpeed}
          isSpinning={gameState === GameState.SPINNING}
          setIsSpinning={(s) => setGameState(s ? GameState.SPINNING : GameState.IDLE)}
          onSpinEnd={handleSpinEnd}
        />
      </div>

      <div className="fixed bottom-8 right-8 z-40">
        <button 
          onClick={() => window.location.reload()}
          className="p-6 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md border border-white/20 shadow-2xl transition-all hover:rotate-180 duration-700 active:scale-90"
        >
          <RefreshCw className="w-8 h-8" />
        </button>
      </div>

      {showQuestion && winnerIndex !== null && questions.length > 0 && (
        <QuestionModal
          playerName={names[winnerIndex]}
          question={questions[Math.floor(Math.random() * questions.length)]}
          onAnswer={handleAnswer}
          onSkip={() => { setShowQuestion(false); setShowConfirmDelete(true); }}
        />
      )}

      {showConfirmDelete && winnerIndex !== null && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 p-4 backdrop-blur-2xl">
          <div className="bg-white rounded-[4rem] p-10 md:p-16 max-w-xl w-full text-center shadow-[0_50px_100px_rgba(0,0,0,0.6)] animate-in zoom-in-95">
            <div className="w-24 h-24 bg-blue-50 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 text-blue-600 shadow-inner">
              <GraduationCap size={48} />
            </div>
            <h2 className="text-4xl font-black text-gray-900 mb-4 uppercase tracking-tighter">Hoàn Thành!</h2>
            <p className="text-xl text-gray-500 mb-12 font-medium">Chúc mừng <span className="font-bold text-blue-600">{names[winnerIndex]}</span> đã được chọn!</p>
            <div className="flex flex-col gap-4">
              <button 
                onClick={removeCurrentWinner} 
                className="w-full bg-red-500 hover:bg-red-600 text-white font-black py-6 rounded-[2rem] shadow-xl shadow-red-500/20 text-lg uppercase tracking-widest transition-all active:scale-95"
              >
                Xóa tên học sinh
              </button>
              <button 
                onClick={keepCurrentWinner} 
                className="w-full bg-gray-100 text-gray-600 font-black py-5 rounded-[2rem] text-sm uppercase tracking-widest hover:bg-gray-200 transition-all"
              >
                Giữ lại danh sách
              </button>
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <SettingsModal 
          names={names}
          questions={questions}
          currentSpeed={spinSpeed}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {confetti.map(c => (
        <div key={c.id} className="confetti" style={{ left: c.left, backgroundColor: c.color, animationDuration: c.duration, top: '-20px' }} />
      ))}
    </div>
  );
};

export default App;
