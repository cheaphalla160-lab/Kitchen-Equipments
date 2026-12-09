import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { KITCHEN_WORDS, KitchenWord } from '../types/kitchen';
import { KitchenItemSprite } from './KitchenIllustrations';
import { audioEngine } from '../utils/audioEngine';

interface VocabularyCardsViewProps {
  onStartPracticeRound: () => void;
}

export const VocabularyCardsView: React.FC<VocabularyCardsViewProps> = ({
  onStartPracticeRound,
}) => {
  const [activeWord, setActiveWord] = useState<KitchenWord | null>(null);

  const handleSpeak = (word: KitchenWord, slow: boolean) => {
    setActiveWord(word);
    audioEngine.speakWord(word, slow);
    window.setTimeout(() => {
      setActiveWord((cur) => (cur === word ? null : cur));
    }, 900);
  };

  return (
    <section className="w-full max-w-[1200px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <div className="text-xs font-medium text-[#6E5D54] mb-1">
            Warm-Up Flashcards · 5 Words
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2C221E] text-balance">
            Meet Our Kitchen Friends
          </h2>
          <p className="text-sm text-[#6E5D54] mt-1">
            Tap any card to hear clear English pronunciation before starting the 60-second catch game.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartPracticeRound}
          className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-display font-bold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Play Catch &amp; Sort
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {KITCHEN_WORDS.map((meta) => {
          const isSpeaking = activeWord === meta.word;
          return (
            <div
              key={meta.word}
              style={{
                borderColor: isSpeaking ? meta.accentHex : '#E7E0D3',
                backgroundColor: isSpeaking ? meta.surfaceHex : '#FFFFFF',
              }}
              className="rounded-3xl border-2 p-5 flex flex-col items-center text-center transition-all duration-150 shadow-xs"
            >
              <div
                style={{ backgroundColor: meta.surfaceHex }}
                className="w-28 h-28 rounded-2xl flex items-center justify-center mb-4"
              >
                <KitchenItemSprite word={meta.word} variant={0} className="w-24 h-24" />
              </div>

              <h3 className="font-display text-2xl font-extrabold text-[#2C221E] leading-tight">
                {meta.label}
              </h3>
              <div className="text-xs text-[#6E5D54] mt-1 mb-2">
                <span>{meta.meaningZh}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono">{meta.phonetic}</span>
              </div>
              <p className="text-xs text-[#6E5D54] leading-relaxed mb-4 flex-1">
                {meta.sentence}
              </p>

              <div className="w-full flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSpeak(meta.word, false)}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#2C221E] hover:bg-[#44352F] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Listen</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSpeak(meta.word, true)}
                  className="px-3 py-2 rounded-xl border border-[#E7E0D3] bg-[#FFFDF7] hover:bg-[#F6F3EB] text-[#2C221E] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  Slow
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
