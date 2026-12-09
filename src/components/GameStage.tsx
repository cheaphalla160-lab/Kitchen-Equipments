import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  FallingItem,
  GameState,
  HintMode,
  KITCHEN_WORDS,
  KitchenWord,
  LeaderboardEntry,
  RoundFeedback,
  WORD_META_MAP,
} from '../types/kitchen';
import { KitchenItemSprite } from './KitchenIllustrations';
import { audioEngine } from '../utils/audioEngine';

const KITCHEN_BG_SRC = '/src/assets/images/kitchen_scene_bg_1796794122755.jpg';
const CHEF_MASCOT_SRC = '/src/assets/images/chef_mascot_1796794123821.jpg';
const TROPHY_BADGE_SRC = '/src/assets/images/trophy_badge_1796794124368.jpg';

const ROUND_DURATION_SEC = 60;
const ITEMS_PER_WORD = 3;
const TOTAL_ITEMS = KITCHEN_WORDS.length * ITEMS_PER_WORD; // 15 items
const SPAWN_INTERVAL_MS = 2450; // All 15 items spawn within ~35 seconds, leaving comfortable sorting time
const COUNTER_Y_PCT = 80;

interface GameStageProps {
  studentName: string;
  onStudentNameChange: (name: string) => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSaveScore: (entry: LeaderboardEntry) => void;
  onOpenLeaderboard: () => void;
}

function buildShuffledDeck(): Array<{ word: KitchenWord; variant: number }> {
  const deck: Array<{ word: KitchenWord; variant: number }> = [];
  for (const meta of KITCHEN_WORDS) {
    for (let v = 0; v < ITEMS_PER_WORD; v += 1) {
      deck.push({ word: meta.word, variant: v });
    }
  }
  // Fisher-Yates shuffle
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

export const GameStage: React.FC<GameStageProps> = ({
  studentName,
  onStudentNameChange,
  musicEnabled,
  onToggleMusic,
  soundEnabled,
  onToggleSound,
  onSaveScore,
  onOpenLeaderboard,
}) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [hintMode, setHintMode] = useState<HintMode>('picture_only');
  const [timeLeft, setTimeLeft] = useState<number>(ROUND_DURATION_SEC);
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [attempts, setAttempts] = useState<number>(0);
  const [correctPlacements, setCorrectPlacements] = useState<number>(0);
  const [items, setItems] = useState<FallingItem[]>([]);
  const [heldItemId, setHeldItemId] = useState<string | null>(null);
  const [speakBanner, setSpeakBanner] = useState<{ word: KitchenWord; nonce: number } | null>(null);
  const [feedback, setFeedback] = useState<RoundFeedback | null>(null);
  const [shakingPlate, setShakingPlate] = useState<KitchenWord | null>(null);
  const [hoveredPlate, setHoveredPlate] = useState<KitchenWord | null>(null);
  const [dragState, setDragState] = useState<{
    itemId: string;
    x: number;
    y: number;
  } | null>(null);
  const [scoreSaved, setScoreSaved] = useState<boolean>(false);
  const [timeBonusAwarded, setTimeBonusAwarded] = useState<number>(0);

  const deckRef = useRef<Array<{ word: KitchenWord; variant: number }>>([]);
  const spawnedCountRef = useRef<number>(0);
  const plateRefs = useRef<Record<KitchenWord, HTMLDivElement | null>>({
    bowl: null,
    plate: null,
    glass: null,
    cup: null,
    bottle: null,
  });
  const feedbackNonceRef = useRef<number>(1);
  const lastTickRef = useRef<number | null>(null);
  const spawnAccMsRef = useRef<number>(0);

  const heldItem = useMemo(
    () => items.find((item) => item.id === heldItemId) ?? null,
    [items, heldItemId],
  );

  const sortedCounts = useMemo(() => {
    const counts: Record<KitchenWord, number> = {
      bowl: 0,
      plate: 0,
      glass: 0,
      cup: 0,
      bottle: 0,
    };
    for (const item of items) {
      if (item.status === 'sorted') {
        counts[item.word] += 1;
      }
    }
    return counts;
  }, [items]);

  const totalSorted = useMemo(
    () => Object.values(sortedCounts).reduce((sum, n) => sum + n, 0),
    [sortedCounts],
  );

  const showFeedback = useCallback(
    (type: RoundFeedback['type'], word: KitchenWord, message: string, pointsDelta?: number) => {
      feedbackNonceRef.current += 1;
      setFeedback({
        id: feedbackNonceRef.current,
        type,
        word,
        message,
        pointsDelta,
      });
    },
    [],
  );

  const spawnNextItem = useCallback(() => {
    if (spawnedCountRef.current >= deckRef.current.length) return;
    const nextSpec = deckRef.current[spawnedCountRef.current];
    const index = spawnedCountRef.current;
    spawnedCountRef.current += 1;

    // Spread x across 10%..88% to prevent overlapping spawns
    const laneSlots = [12, 28, 44, 60, 76, 86, 20, 36, 52, 68, 82, 16, 48, 72, 32];
    const baseLane = laneSlots[index % laneSlots.length];
    const jitter = (Math.random() - 0.5) * 8;
    const xPct = Math.max(9, Math.min(89, baseLane + jitter));

    const newItem: FallingItem = {
      id: `item-${index}-${nextSpec.word}`,
      word: nextSpec.word,
      variant: nextSpec.variant,
      xPct,
      yPct: -6,
      speedPctPerSec: 10.5 + Math.random() * 3.2,
      swayPhase: Math.random() * Math.PI * 2,
      status: 'falling',
      caughtMidAir: false,
    };

    setItems((prev) => [...prev, newItem]);
  }, []);

  const startRound = useCallback(() => {
    deckRef.current = buildShuffledDeck();
    spawnedCountRef.current = 0;
    spawnAccMsRef.current = 0;
    lastTickRef.current = null;

    setItems([]);
    setHeldItemId(null);
    setScore(0);
    setStreak(0);
    setAttempts(0);
    setCorrectPlacements(0);
    setTimeLeft(ROUND_DURATION_SEC);
    setSpeakBanner(null);
    setFeedback(null);
    setShakingPlate(null);
    setHoveredPlate(null);
    setDragState(null);
    setScoreSaved(false);
    setTimeBonusAwarded(0);
    setGameState('PLAYING');

    if (musicEnabled) {
      audioEngine.startMusic();
    }
    // Spawn the first item immediately so action begins at once
    spawnNextItem();
  }, [musicEnabled, spawnNextItem]);

  const finishRound = useCallback(
    (remainingSeconds: number, completedAll: boolean) => {
      const bonus = completedAll ? remainingSeconds * 3 : 0;
      if (bonus > 0) {
        setScore((s) => s + bonus);
      }
      setTimeBonusAwarded(bonus);
      setDragState(null);
      setHeldItemId(null);
      setGameState('ROUND_SUMMARY');
      audioEngine.playFanfareSound();
    },
    [],
  );

  // Main animation & timer loop while PLAYING
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    let rafId = 0;
    const secondInterval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const step = (timestamp: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = timestamp;
      }
      const deltaMs = Math.min(timestamp - lastTickRef.current, 100);
      lastTickRef.current = timestamp;
      const deltaSec = deltaMs / 1000;

      spawnAccMsRef.current += deltaMs;
      if (
        spawnAccMsRef.current >= SPAWN_INTERVAL_MS &&
        spawnedCountRef.current < TOTAL_ITEMS
      ) {
        spawnAccMsRef.current -= SPAWN_INTERVAL_MS;
        spawnNextItem();
      }

      setItems((prev) =>
        prev.map((item) => {
          if (item.status !== 'falling') return item;
          const nextY = item.yPct + item.speedPctPerSec * deltaSec;
          if (nextY >= COUNTER_Y_PCT) {
            return {
              ...item,
              yPct: COUNTER_Y_PCT,
              status: 'counter',
            };
          }
          return {
            ...item,
            yPct: nextY,
          };
        }),
      );

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.clearInterval(secondInterval);
      window.cancelAnimationFrame(rafId);
      lastTickRef.current = null;
    };
  }, [gameState, spawnNextItem]);

  // End round if timer hits 0
  useEffect(() => {
    if (gameState === 'PLAYING' && timeLeft === 0) {
      finishRound(0, totalSorted >= TOTAL_ITEMS);
    }
  }, [gameState, timeLeft, totalSorted, finishRound]);

  // End round early with time bonus when all 15 items are sorted
  useEffect(() => {
    if (gameState === 'PLAYING' && totalSorted >= TOTAL_ITEMS) {
      finishRound(timeLeft, true);
    }
  }, [gameState, totalSorted, timeLeft, finishRound]);

  // Pick up an item from sky or counter into the player's hand
  const pickUpItem = useCallback(
    (itemId: string) => {
      if (gameState !== 'PLAYING') return;
      const target = items.find((i) => i.id === itemId);
      if (!target || target.status === 'sorted') return;

      const wasMidAir = target.status === 'falling';
      audioEngine.playPickupSound();

      setItems((prev) =>
        prev.map((item) => {
          // If another item was previously held, return it gently to the counter
          if (item.id === heldItemId && item.id !== itemId && item.status === 'held') {
            return { ...item, status: 'counter', yPct: COUNTER_Y_PCT };
          }
          if (item.id === itemId) {
            return {
              ...item,
              status: 'held',
              caughtMidAir: item.caughtMidAir || wasMidAir,
            };
          }
          return item;
        }),
      );
      setHeldItemId(itemId);
      showFeedback(
        'pickup',
        target.word,
        wasMidAir ? 'Nice catch! Now tap the matching plate below!' : 'Picked up! Sort it onto a plate below!',
      );
    },
    [gameState, items, heldItemId, showFeedback],
  );

  // Place held item onto one of the 5 sorting plates
  const placeOnPlate = useCallback(
    (plateWord: KitchenWord, overrideItemId?: string) => {
      if (gameState !== 'PLAYING') return;
      const activeId = overrideItemId ?? heldItemId;
      if (!activeId) {
        // If no item held, let tapping the plate read the word aloud as a helpful reminder!
        audioEngine.speakWord(plateWord);
        setSpeakBanner({ word: plateWord, nonce: Date.now() });
        return;
      }

      const item = items.find((i) => i.id === activeId);
      if (!item || item.status === 'sorted') return;

      setAttempts((a) => a + 1);

      if (item.word === plateWord) {
        const nextStreak = streak + 1;
        const basePoints = item.caughtMidAir ? 15 : 10;
        const streakBonus = Math.min(nextStreak - 1, 4) * 5;
        const earned = basePoints + streakBonus;

        setScore((s) => s + earned);
        setStreak(nextStreak);
        setCorrectPlacements((c) => c + 1);
        setItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? { ...entry, status: 'sorted' } : entry,
          ),
        );
        setHeldItemId(null);

        audioEngine.playCorrectSound(nextStreak);
        audioEngine.speakWord(plateWord);
        setSpeakBanner({ word: plateWord, nonce: Date.now() });
        showFeedback(
          'correct',
          plateWord,
          `Great! Say "${plateWord}" together!`,
          earned,
        );
      } else {
        setStreak(0);
        setScore((s) => Math.max(0, s - 2));
        setShakingPlate(plateWord);
        window.setTimeout(() => {
          setShakingPlate((cur) => (cur === plateWord ? null : cur));
        }, 340);
        audioEngine.playWrongSound();
        showFeedback(
          'wrong',
          plateWord,
          `Not "${plateWord}"! Look closely and try another plate.`,
          -2,
        );
      }
    },
    [gameState, heldItemId, items, streak, showFeedback],
  );

  // Keyboard shortcuts 1-5 for quick sorting + Space to pause
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'PLAYING') return;
      const idx = ['1', '2', '3', '4', '5'].indexOf(e.key);
      if (idx !== -1) {
        e.preventDefault();
        placeOnPlate(KITCHEN_WORDS[idx].word);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, placeOnPlate]);

  // Global pointer tracking for smooth drag-and-drop onto the 5 plates
  useEffect(() => {
    if (!dragState) return;

    const findPlateAtPoint = (clientX: number, clientY: number): KitchenWord | null => {
      for (const meta of KITCHEN_WORDS) {
        const el = plateRefs.current[meta.word];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
        ) {
          return meta.word;
        }
      }
      return null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      setDragState((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
      setHoveredPlate(findPlateAtPoint(e.clientX, e.clientY));
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dropTarget = findPlateAtPoint(e.clientX, e.clientY);
      const draggedId = dragState.itemId;
      setDragState(null);
      setHoveredPlate(null);
      if (dropTarget) {
        placeOnPlate(dropTarget, draggedId);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragState, placeOnPlate]);

  const handleSaveCurrentScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (scoreSaved) return;
    const cleanName = studentName.trim() || 'Class Star';
    const accuracyPct =
      attempts > 0 ? Math.round((correctPlacements / attempts) * 100) : 100;

    onSaveScore({
      id: `score-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      studentName: cleanName,
      score,
      sortedCount: totalSorted,
      totalItems: TOTAL_ITEMS,
      accuracyPct,
      timeLeft,
      hintMode,
      createdAt: new Date().toISOString(),
    });
    setScoreSaved(true);
  };

  const togglePause = () => {
    if (gameState === 'PLAYING') {
      setGameState('PAUSED');
      audioEngine.stopMusic();
    } else if (gameState === 'PAUSED') {
      lastTickRef.current = null;
      setGameState('PLAYING');
      if (musicEnabled) audioEngine.startMusic();
    }
  };

  const activeItemsOnStage = items.filter(
    (item) => item.status === 'falling' || item.status === 'counter',
  );
  const accuracyPct =
    attempts > 0 ? Math.round((correctPlacements / attempts) * 100) : 100;
  const timerPercent = Math.max(0, Math.min(100, (timeLeft / ROUND_DURATION_SEC) * 100));

  return (
    <section className="w-full max-w-[1200px] mx-auto">
      {/* Stage Controls & HUD Bar */}
      <div className="bg-white border border-[#E7E0D3] rounded-2xl px-4 sm:px-6 py-3 mb-4 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        {/* Left: Primary Game Metrics */}
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-28 sm:w-36">
              <div className="flex items-baseline justify-between text-xs font-medium text-[#6E5D54] mb-1">
                <span>Time Left</span>
                <span
                  className={`font-mono font-bold tabular-nums text-sm ${
                    timeLeft <= 10 && gameState === 'PLAYING'
                      ? 'text-[#DC2626]'
                      : 'text-[#2C221E]'
                  }`}
                >
                  {timeLeft}s
                </span>
              </div>
              <div className="h-2 bg-[#F1ECE1] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    timeLeft <= 10 ? 'bg-[#EF4444]' : 'bg-[#0EA5E9]'
                  }`}
                  style={{ width: `${timerPercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="h-7 w-px bg-[#E7E0D3] hidden sm:block" aria-hidden="true" />

          <div className="flex items-baseline gap-2">
            <span className="text-xs font-medium text-[#6E5D54]">Sorted</span>
            <span className="font-mono font-bold tabular-nums text-lg text-[#2C221E]">
              {totalSorted}/{TOTAL_ITEMS}
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-xs font-medium text-[#6E5D54]">Score</span>
            <span className="font-mono font-bold tabular-nums text-lg text-[#EA580C]">
              {score}
            </span>
          </div>

          {streak >= 2 && (
            <div className="text-xs font-semibold text-[#059669] tabular-nums">
              {streak}x Streak
            </div>
          )}
        </div>

        {/* Right: Teacher / Classroom Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Hint Mode Segmented Control */}
          <div className="flex items-center bg-[#F6F3EB] p-1 rounded-lg border border-[#E7E0D3]">
            <button
              type="button"
              onClick={() => setHintMode('picture_only')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hintMode === 'picture_only'
                  ? 'bg-white text-[#2C221E] shadow-xs'
                  : 'text-[#6E5D54] hover:text-[#2C221E]'
              }`}
              title="Falling items show pictures only"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Picture Only</span>
            </button>
            <button
              type="button"
              onClick={() => setHintMode('show_word')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hintMode === 'show_word'
                  ? 'bg-white text-[#2C221E] shadow-xs'
                  : 'text-[#6E5D54] hover:text-[#2C221E]'
              }`}
              title="Falling items show pictures and English words"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Word Hint</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMusic}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              musicEnabled
                ? 'bg-[#FFF7ED] border-[#FDBA74] text-[#9A3412]'
                : 'bg-white border-[#E7E0D3] text-[#6E5D54] hover:text-[#2C221E]'
            }`}
            aria-label={musicEnabled ? 'Mute background music' : 'Play background music'}
          >
            <Music className="w-3.5 h-3.5" />
            <span>{musicEnabled ? 'Music On' : 'Music Off'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              soundEnabled
                ? 'bg-[#F0F9FF] border-[#7DD3FC] text-[#075985]'
                : 'bg-white border-[#E7E0D3] text-[#6E5D54] hover:text-[#2C221E]'
            }`}
            aria-label={soundEnabled ? 'Mute voice and sounds' : 'Enable voice and sounds'}
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>{soundEnabled ? 'Voice On' : 'Voice Off'}</span>
          </button>

          {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
            <>
              <button
                type="button"
                onClick={togglePause}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E7E0D3] bg-white text-[#2C221E] hover:bg-[#FAF8F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {gameState === 'PAUSED' ? (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={startRound}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E7E0D3] bg-white text-[#6E5D54] hover:text-[#2C221E] hover:bg-[#FAF8F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restart</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Kitchen Arena + 5 Sorting Plates */}
      <div className="bg-white border border-[#E7E0D3] rounded-3xl overflow-hidden shadow-sm">
        {/* Sky / Kitchen Dropping Arena */}
        <div className="relative h-[340px] sm:h-[400px] w-full overflow-hidden select-none bg-[#FAF5E9]">
          <img
            src={KITCHEN_BG_SRC}
            alt="Sunny storybook kitchen background"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#FFFDF7]/65 via-[#FFFDF7]/30 to-[#F6E9D2]/75 pointer-events-none"
            aria-hidden="true"
          />

          {/* Top Floating Read-Aloud Prompt Banner */}
          {gameState === 'PLAYING' && speakBanner && (
            <div
              key={speakBanner.nonce}
              className="animate-pop-in absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 bg-white/95 border-2 border-[#10B981] rounded-2xl px-4 py-2 shadow-md"
            >
              <button
                type="button"
                onClick={() => audioEngine.speakWord(speakBanner.word, true)}
                className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center hover:bg-[#D1FAE5] transition-colors cursor-pointer shrink-0"
                title="Hear pronunciation again"
              >
                <Volume2 className="w-5 h-5" />
              </button>
              <div className="text-left">
                <div className="text-[11px] font-semibold text-[#059669] leading-tight">
                  Say it together! 跟着读
                </div>
                <div className="font-display text-xl font-extrabold text-[#2C221E] leading-tight flex items-baseline gap-2">
                  <span>{speakBanner.word}</span>
                  <span className="text-xs font-mono font-normal text-[#6E5D54]">
                    {WORD_META_MAP[speakBanner.word].phonetic}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Subtle Feedback Toast (Top Right) */}
          {gameState === 'PLAYING' && feedback && (
            <div
              key={feedback.id}
              className={`animate-pop-in absolute top-3 right-3 z-20 flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold shadow-sm ${
                feedback.type === 'correct'
                  ? 'bg-[#ECFDF5] border-[#6EE7B7] text-[#065F46]'
                  : feedback.type === 'wrong'
                    ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
                    : 'bg-[#F0F9FF] border-[#7DD3FC] text-[#075985]'
              }`}
            >
              {feedback.type === 'correct' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              {feedback.type === 'wrong' && <AlertCircle className="w-4 h-4 shrink-0" />}
              {feedback.type === 'pickup' && <Sparkles className="w-4 h-4 shrink-0" />}
              <span>{feedback.message}</span>
              {typeof feedback.pointsDelta === 'number' && (
                <span className="font-mono font-bold tabular-nums">
                  {feedback.pointsDelta > 0 ? `+${feedback.pointsDelta}` : feedback.pointsDelta}
                </span>
              )}
            </div>
          )}

          {/* Falling & Counter Items */}
          {gameState === 'PLAYING' &&
            activeItemsOnStage.map((item) => {
              const isCounter = item.status === 'counter';
              return (
                <button
                  key={item.id}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    pickUpItem(item.id);
                    setDragState({
                      itemId: item.id,
                      x: e.clientX,
                      y: e.clientY,
                    });
                  }}
                  style={{
                    left: `${item.xPct}%`,
                    top: `${item.yPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`absolute z-10 group flex flex-col items-center justify-center p-1.5 rounded-2xl transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#EA580C] cursor-grab active:cursor-grabbing touch-none ${
                    isCounter
                      ? 'bg-white/85 border border-[#E7E0D3] shadow-sm hover:scale-105'
                      : 'hover:scale-110'
                  }`}
                  aria-label={`Pick up ${item.word}`}
                >
                  <div className={isCounter ? '' : 'animate-float-slow'}>
                    <KitchenItemSprite
                      word={item.word}
                      variant={item.variant}
                      className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-sm"
                    />
                  </div>
                  {hintMode === 'show_word' && (
                    <span className="mt-0.5 px-2 py-0.5 rounded-md bg-white/95 border border-[#E7E0D3] text-xs font-display font-bold text-[#2C221E] shadow-2xs">
                      {item.word}
                    </span>
                  )}
                </button>
              );
            })}

          {/* Kitchen Counter Edge Line */}
          <div
            className="absolute bottom-0 inset-x-0 h-5 bg-[#E7D3B5]/90 border-t-2 border-[#C9A87C]"
            aria-hidden="true"
          />

          {/* TITLE MENU OVERLAY */}
          {gameState === 'TITLE_MENU' && (
            <div className="absolute inset-0 z-30 bg-[#FFFDF7]/92 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8">
              <div className="max-w-3xl w-full bg-white border border-[#E7E0D3] rounded-3xl p-6 sm:p-8 shadow-md grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6 items-center">
                <div className="flex flex-col items-center">
                  <div className="w-40 h-40 sm:w-44 sm:h-44 rounded-2xl overflow-hidden border border-[#E7E0D3] bg-[#FFF7ED]">
                    <img
                      src={CHEF_MASCOT_SRC}
                      alt="Little Chef Bear Mascot"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <div className="text-left">
                  <div className="text-xs font-medium text-[#6E5D54] mb-1">
                    60 Seconds · 15 Items · 5 Kitchen Words
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2C221E] tracking-tight mb-2 text-balance">
                    Catch &amp; Sort Kitchen Words!
                  </h2>
                  <p className="text-sm text-[#6E5D54] leading-relaxed mb-4">
                    Catch falling <strong className="text-[#2C221E]">bowl</strong>,{' '}
                    <strong className="text-[#2C221E]">plate</strong>,{' '}
                    <strong className="text-[#2C221E]">glass</strong>,{' '}
                    <strong className="text-[#2C221E]">cup</strong>, and{' '}
                    <strong className="text-[#2C221E]">bottle</strong> items (3 of each), sort them
                    onto the 5 plates below, and read each word aloud together!
                  </p>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                    <div className="flex-1">
                      <label
                        htmlFor="player-name-input"
                        className="block text-xs font-semibold text-[#6E5D54] mb-1"
                      >
                        Student Name (for Leaderboard)
                      </label>
                      <input
                        id="player-name-input"
                        type="text"
                        maxLength={20}
                        value={studentName}
                        onChange={(e) => onStudentNameChange(e.target.value)}
                        placeholder="e.g. Mia / Class 1A"
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D6CEC0] bg-[#FFFDF7] text-[#2C221E] focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={startRound}
                      className="px-6 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-display font-bold text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs flex items-center justify-center gap-2"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Start 60s Game</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PAUSED OVERLAY */}
          {gameState === 'PAUSED' && (
            <div className="absolute inset-0 z-30 bg-[#FFFDF7]/85 backdrop-blur-xs flex items-center justify-center p-6">
              <div className="bg-white border border-[#E7E0D3] rounded-3xl px-8 py-6 text-center shadow-md max-w-sm w-full">
                <h3 className="font-display text-2xl font-bold text-[#2C221E] mb-2">
                  Game Paused
                </h3>
                <p className="text-sm text-[#6E5D54] mb-5">
                  Take a breath! Click Resume when the class is ready.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={togglePause}
                    className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Resume Game
                  </button>
                  <button
                    type="button"
                    onClick={startRound}
                    className="px-4 py-2.5 rounded-xl border border-[#E7E0D3] bg-white text-[#2C221E] hover:bg-[#FAF8F5] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Restart
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ROUND SUMMARY / VICTORY OVERLAY */}
          {gameState === 'ROUND_SUMMARY' && (
            <div className="absolute inset-0 z-30 bg-[#FFFDF7]/92 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white border border-[#E7E0D3] rounded-3xl p-6 sm:p-7 shadow-md max-w-xl w-full grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-5 items-center">
                <div className="flex flex-col items-center">
                  <div className="w-32 h-32 rounded-2xl overflow-hidden border border-[#E7E0D3] bg-[#FFFBEB]">
                    <img
                      src={TROPHY_BADGE_SRC}
                      alt="Kitchen Star Champion Trophy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-[#059669] mb-1">
                    {totalSorted === TOTAL_ITEMS
                      ? 'All 15 Kitchen Items Sorted!'
                      : 'Time Up — Great Effort!'}
                  </div>
                  <h3 className="font-display text-2xl font-extrabold text-[#2C221E] mb-3">
                    Final Score:{' '}
                    <span className="font-mono text-[#EA580C] tabular-nums">{score}</span>
                  </h3>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#6E5D54] mb-4">
                    <span>
                      Sorted:{' '}
                      <strong className="font-mono text-[#2C221E] tabular-nums">
                        {totalSorted}/{TOTAL_ITEMS}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Accuracy:{' '}
                      <strong className="font-mono text-[#2C221E] tabular-nums">
                        {accuracyPct}%
                      </strong>
                    </span>
                    {timeBonusAwarded > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          Speed Bonus:{' '}
                          <strong className="font-mono text-[#059669] tabular-nums">
                            +{timeBonusAwarded}
                          </strong>
                        </span>
                      </>
                    )}
                  </div>

                  {!scoreSaved ? (
                    <form onSubmit={handleSaveCurrentScore} className="flex flex-col sm:flex-row gap-2 mb-3">
                      <input
                        type="text"
                        maxLength={20}
                        value={studentName}
                        onChange={(e) => onStudentNameChange(e.target.value)}
                        placeholder="Enter student name"
                        className="flex-1 px-3 py-2 text-sm rounded-xl border border-[#D6CEC0] bg-[#FFFDF7] text-[#2C221E] focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Trophy className="w-4 h-4" />
                        <span>Save Score</span>
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-3 bg-[#ECFDF5] border border-[#6EE7B7] rounded-xl px-3.5 py-2 mb-3 text-xs font-semibold text-[#065F46]">
                      <span>Saved to Classroom Leaderboard!</span>
                      <button
                        type="button"
                        onClick={onOpenLeaderboard}
                        className="underline hover:text-[#047857] cursor-pointer whitespace-nowrap"
                      >
                        View Rankings
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={startRound}
                      className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-display font-bold text-sm transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Play Again
                    </button>
                    <button
                      type="button"
                      onClick={onOpenLeaderboard}
                      className="px-4 py-2.5 rounded-xl border border-[#E7E0D3] bg-white hover:bg-[#FAF8F5] text-[#2C221E] font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Leaderboard
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Holding Dock ("Picked Up In Hand") */}
        <div className="bg-[#FAF6EE] border-t border-b border-[#E7E0D3] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[#6E5D54] whitespace-nowrap">
              Picked Up (拿在手里):
            </span>
            {heldItem ? (
              <div className="animate-pop-in flex items-center gap-2.5 bg-white border-2 border-[#0EA5E9] rounded-xl px-3 py-1 shadow-2xs">
                <KitchenItemSprite
                  word={heldItem.word}
                  variant={heldItem.variant}
                  className="w-9 h-9"
                />
                <span className="text-xs font-semibold text-[#075985]">
                  {hintMode === 'show_word'
                    ? `Place "${heldItem.word}" on its plate below!`
                    : 'Tap or drop onto the matching plate below!'}
                </span>
              </div>
            ) : (
              <span className="text-xs text-[#8D7B70]">
                {gameState === 'PLAYING'
                  ? 'Click or drag any falling kitchen item above!'
                  : 'Press Start 60s Game to begin catching.'}
              </span>
            )}
          </div>
          <div className="text-xs text-[#8D7B70] hidden md:block">
            Tip: Drag straight onto a plate, or press keys 1–5
          </div>
        </div>

        {/* 5 Sorting Plates Below */}
        <div className="p-4 sm:p-5 bg-[#FFFDF7]">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {KITCHEN_WORDS.map((meta) => {
              const count = sortedCounts[meta.word];
              const isFull = count >= ITEMS_PER_WORD;
              const isHovered = hoveredPlate === meta.word;
              const isShaking = shakingPlate === meta.word;

              return (
                <div
                  key={meta.word}
                  ref={(el) => {
                    plateRefs.current[meta.word] = el;
                  }}
                  style={{
                    backgroundColor: isHovered || isFull ? meta.surfaceHex : '#FFFFFF',
                    borderColor: isHovered ? meta.accentHex : isFull ? meta.accentHex : '#E7E0D3',
                  }}
                  className={`relative rounded-2xl border-2 p-3 flex flex-col items-center text-center transition-all duration-150 min-h-[150px] justify-between ${
                    heldItem && !isFull ? 'hover:-translate-y-0.5 hover:shadow-md' : 'hover:shadow-xs'
                  } ${isHovered ? 'scale-[1.03] shadow-md' : ''} ${
                    isShaking ? 'animate-gentle-shake border-[#EF4444]!' : ''
                  }`}
                >
                  {/* Top Row: Key hint + Speaker trigger */}
                  <div className="w-full flex items-center justify-between text-[11px] text-[#8D7B70] z-10">
                    <span className="font-mono font-semibold">[{meta.keyShortcut}]</span>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.speakWord(meta.word, true);
                        setSpeakBanner({ word: meta.word, nonce: Date.now() });
                      }}
                      className="p-1.5 rounded-lg hover:bg-[#F1ECE1] text-[#6E5D54] hover:text-[#2C221E] transition-colors cursor-pointer"
                      aria-label={`Hear "${meta.word}"`}
                      title={`Hear "${meta.word}"`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Main Plate Click Target */}
                  <button
                    type="button"
                    onClick={() => placeOnPlate(meta.word)}
                    className="w-full flex-1 flex flex-col items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#EA580C] rounded-xl py-1"
                    aria-label={`Sort onto ${meta.label} plate (${count} of ${ITEMS_PER_WORD})`}
                  >
                    <div
                      className="w-16 h-12 rounded-full border-2 border-dashed flex items-center justify-center mb-1.5"
                      style={{ borderColor: meta.borderHex, backgroundColor: meta.surfaceHex }}
                    >
                      <KitchenItemSprite
                        word={meta.word}
                        variant={0}
                        className="w-10 h-10 opacity-90"
                      />
                    </div>
                    <div className="font-display text-xl sm:text-2xl font-extrabold text-[#2C221E] leading-none">
                      {meta.label}
                    </div>
                    <div className="text-[11px] text-[#6E5D54] mt-0.5">
                      {meta.meaningZh} · {meta.phonetic}
                    </div>
                  </button>

                  {/* Bottom Progress: 3 Collected Slots */}
                  <div className="w-full flex items-center justify-center gap-1.5 pt-1.5 border-t border-[#F1ECE1]">
                    {[0, 1, 2].map((slotIdx) => {
                      const filled = slotIdx < count;
                      return (
                        <span
                          key={slotIdx}
                          style={{
                            backgroundColor: filled ? meta.accentHex : '#F1ECE1',
                          }}
                          className="w-5 h-2 rounded-full transition-colors duration-200"
                        />
                      );
                    })}
                    <span className="ml-1 font-mono text-xs font-bold tabular-nums text-[#6E5D54]">
                      {count}/{ITEMS_PER_WORD}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Drag Ghost */}
      {dragState && heldItem && (
        <div
          style={{
            left: dragState.x,
            top: dragState.y,
            transform: 'translate(-50%, -50%) scale(1.12)',
          }}
          className="fixed z-50 pointer-events-none drop-shadow-lg"
        >
          <KitchenItemSprite
            word={heldItem.word}
            variant={heldItem.variant}
            className="w-20 h-20"
          />
        </div>
      )}
    </section>
  );
};
