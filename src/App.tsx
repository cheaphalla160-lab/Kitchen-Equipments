import React, { useEffect, useState } from 'react';
import { GameStage } from './components/GameStage';
import { VocabularyCardsView } from './components/VocabularyCardsView';
import { LeaderboardView } from './components/LeaderboardView';
import { LeaderboardEntry } from './types/kitchen';
import { audioEngine } from './utils/audioEngine';
import {
  clearLeaderboard,
  loadLeaderboard,
  saveLeaderboardEntry,
} from './utils/leaderboardStorage';

type ActiveTab = 'game' | 'cards' | 'leaderboard';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('game');
  const [studentName, setStudentName] = useState<string>('Class Star');
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [stageResetKey, setStageResetKey] = useState<number>(0);

  useEffect(() => {
    audioEngine.setSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (!musicEnabled) {
      audioEngine.stopMusic();
    }
  }, [musicEnabled]);

  useEffect(() => {
    return () => {
      audioEngine.stopMusic();
    };
  }, []);

  const handleToggleMusic = () => {
    const next = !musicEnabled;
    setMusicEnabled(next);
    audioEngine.setMusicEnabled(next);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    audioEngine.setSoundEnabled(next);
  };

  const handleSaveScore = (entry: LeaderboardEntry) => {
    const updated = saveLeaderboardEntry(entry);
    setLeaderboard(updated);
  };

  const handleClearLeaderboard = () => {
    setLeaderboard(clearLeaderboard());
  };

  const handlePlayNow = () => {
    setActiveTab('game');
    setStageResetKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7] text-[#2C221E]">
      {/* Strict 3-Zone Top Bar */}
      <header className="w-full border-b border-[#E7E0D3] bg-white/90 backdrop-blur-xs sticky top-0 z-40">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('game');
            }}
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#2C221E] whitespace-nowrap shrink-0"
          >
            Sunny Kitchen Words
          </a>

          <nav className="flex items-center gap-5 sm:gap-7 text-sm font-medium text-[#6E5D54]">
            <button
              type="button"
              onClick={() => setActiveTab('game')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
                activeTab === 'game'
                  ? 'text-[#2C221E] font-semibold border-b-2 border-[#EA580C]'
                  : 'hover:text-[#2C221E]'
              }`}
            >
              Game Stage
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cards')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
                activeTab === 'cards'
                  ? 'text-[#2C221E] font-semibold border-b-2 border-[#EA580C]'
                  : 'hover:text-[#2C221E]'
              }`}
            >
              Word Cards
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('leaderboard')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
                activeTab === 'leaderboard'
                  ? 'text-[#2C221E] font-semibold border-b-2 border-[#EA580C]'
                  : 'hover:text-[#2C221E]'
              }`}
            >
              Leaderboard
            </button>
          </nav>

          <div className="hidden sm:flex items-center shrink-0">
            <button
              type="button"
              onClick={handlePlayNow}
              className="px-4 py-2 text-xs font-display font-bold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Round
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 sm:px-6 py-5 sm:py-6">
        {activeTab === 'game' && (
          <GameStage
            key={stageResetKey}
            studentName={studentName}
            onStudentNameChange={setStudentName}
            musicEnabled={musicEnabled}
            onToggleMusic={handleToggleMusic}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            onSaveScore={handleSaveScore}
            onOpenLeaderboard={() => setActiveTab('leaderboard')}
          />
        )}

        {activeTab === 'cards' && (
          <VocabularyCardsView onStartPracticeRound={handlePlayNow} />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView
            entries={leaderboard}
            onClearLeaderboard={handleClearLeaderboard}
            onPlayNow={handlePlayNow}
          />
        )}
      </main>

      <footer className="border-t border-[#E7E0D3] bg-[#FAF6EE] py-3 px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E5D54]">
          <span>Kitchen Vocabulary · bowl · plate · glass · cup · bottle</span>
          <span>15 Items · 60-Second Classroom Practice</span>
        </div>
      </footer>
    </div>
  );
}
