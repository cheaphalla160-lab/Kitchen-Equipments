import React, { useState } from 'react';
import { Trash2, Trophy } from 'lucide-react';
import { HintMode, LeaderboardEntry } from '../types/kitchen';

const TROPHY_BADGE_SRC = '/src/assets/images/trophy_badge_1796794124368.jpg';

interface LeaderboardViewProps {
  entries: LeaderboardEntry[];
  onClearLeaderboard: () => void;
  onPlayNow: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  entries,
  onClearLeaderboard,
  onPlayNow,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | HintMode>('all');
  const [confirmClear, setConfirmClear] = useState<boolean>(false);

  const filtered = entries.filter((entry) =>
    filterMode === 'all' ? true : entry.hintMode === filterMode,
  );

  const topScore = entries.length > 0 ? entries[0].score : 0;

  return (
    <section className="w-full max-w-[1200px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#E7E0D3] bg-[#FFFBEB] shrink-0">
            <img
              src={TROPHY_BADGE_SRC}
              alt="Classroom Kitchen Trophy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="text-xs font-medium text-[#6E5D54] mb-0.5">
              Classroom Scoreboard · Saved Locally
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2C221E]">
              Kitchen Champions Leaderboard
            </h2>
            <p className="text-sm text-[#6E5D54]">
              {entries.length > 0
                ? `${entries.length} rounds recorded · Top score: ${topScore} pts`
                : 'Complete a 60-second round to record the first student score.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F6F3EB] rounded-lg border border-[#E7E0D3]">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-white text-[#2C221E] shadow-2xs'
                  : 'text-[#6E5D54] hover:text-[#2C221E]'
              }`}
            >
              All Modes
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('picture_only')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === 'picture_only'
                  ? 'bg-white text-[#2C221E] shadow-2xs'
                  : 'text-[#6E5D54] hover:text-[#2C221E]'
              }`}
            >
              Picture Only
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('show_word')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === 'show_word'
                  ? 'bg-white text-[#2C221E] shadow-2xs'
                  : 'text-[#6E5D54] hover:text-[#2C221E]'
              }`}
            >
              Word Hint
            </button>
          </div>

          {entries.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E7E0D3] bg-white text-[#6E5D54] hover:text-[#DC2626] hover:border-[#FCA5A5] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Board</span>
            </button>
          )}

          {confirmClear && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearLeaderboard();
                  setConfirmClear(false);
                }}
                className="px-3 py-2 text-xs font-semibold rounded-lg bg-[#DC2626] text-white hover:bg-[#B91C1C] transition-colors whitespace-nowrap cursor-pointer"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-[#E7E0D3] bg-white text-[#2C221E] whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white border border-[#E7E0D3] rounded-3xl overflow-hidden shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center mx-auto mb-3">
              <Trophy className="w-6 h-6" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#2C221E] mb-1">
              No scores yet
            </h3>
            <p className="text-sm text-[#6E5D54] mb-5">
              Play a 60-second kitchen sorting round and save your score to claim #1!
            </p>
            <button
              type="button"
              onClick={onPlayNow}
              className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-display font-bold text-sm transition-colors cursor-pointer"
            >
              Play First Round
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E7E0D3] bg-[#FAF6EE] text-xs font-semibold text-[#6E5D54]">
                  <th className="py-3.5 px-5 w-20">Rank</th>
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-5">Mode</th>
                  <th className="py-3.5 px-5 text-right">Sorted</th>
                  <th className="py-3.5 px-5 text-right">Accuracy</th>
                  <th className="py-3.5 px-5 text-right">Time Left</th>
                  <th className="py-3.5 px-5 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1ECE1] text-sm">
                {filtered.map((entry, idx) => {
                  const rank = idx + 1;
                  return (
                    <tr
                      key={entry.id}
                      className={rank <= 3 ? 'bg-[#FFFDF7]' : 'bg-white'}
                    >
                      <td className="py-3.5 px-5 font-mono font-bold tabular-nums text-[#2C221E]">
                        {rank === 1 ? '1st' : rank === 2 ? '2nd' : rank === 3 ? '3rd' : `#${rank}`}
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-[#2C221E]">
                        {entry.studentName}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#6E5D54]">
                        {entry.hintMode === 'picture_only' ? 'Picture Only' : 'Word Hint'}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums text-[#2C221E]">
                        {entry.sortedCount}/{entry.totalItems}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums text-[#2C221E]">
                        {entry.accuracyPct}%
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums text-[#6E5D54]">
                        {entry.timeLeft}s
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono font-bold tabular-nums text-[#EA580C] text-base">
                        {entry.score}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
