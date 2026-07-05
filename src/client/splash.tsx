import './index.css';

import { navigateTo } from '@devvit/web/client';
import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { getTodaysRound } from '../shared/rounds';
import type { SplashStatsResponse } from '../shared/api';

const useSplashStats = () => {
  const [stats, setStats] = useState<SplashStatsResponse | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/leaderboard/splash-stats');
        if (!res.ok) return;
        const data: SplashStatsResponse = await res.json();
        setStats(data);
      } catch {
        // non-critical — splash works fine without it
      }
    };
    void load();
  }, []);
  return stats;
};

export const Splash = () => {
  const round = getTodaysRound();
  const stats = useSplashStats();

  const hasStreak = stats !== null && stats.streak > 0;
  const isNewPlayer = stats !== null && stats.totalPlayed === 0;

  return (
    <div className="flex relative flex-col justify-center items-center min-h-screen gap-5 bg-white dark:bg-gray-900 px-5">
      <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
        Spot the Fake
      </span>

      <div className="flex flex-col items-center gap-3 text-center max-w-xs">
        <h1 className="text-xl font-extrabold text-gray-900 dark:text-white leading-tight">
          {round.topic}
        </h1>

        {/* Streak tease — shown once stats load */}
        {hasStreak ? (
          <div className="flex flex-col items-center gap-1">
            <p className="text-2xl font-extrabold text-orange-500">
              🔥 {stats.streak}-day streak
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Keep it alive — today's round is up,{' '}
              <span className="font-semibold text-gray-700 dark:text-gray-200">
                {context.username ?? 'Detective'}
              </span>
              !
            </p>
          </div>
        ) : (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {isNewPlayer
              ? `Welcome, ${context.username ?? 'Detective'}! 4 statements — only one is fake.`
              : `4 statements. 3 are real. 1 is a lie.\nCan you spot the fake, ${context.username ?? 'Redditor'}?`}
          </p>
        )}

        {/* Pulsing statement placeholders */}
        <div className="flex flex-col gap-1.5 w-full mt-1">
          {round.statements.map((_, i) => (
            <div
              key={i}
              className="h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 animate-pulse"
              style={{ animationDelay: `${i * 120}ms`, width: `${85 - i * 8}%` }}
            />
          ))}
        </div>

        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          One guess per day · Results revealed instantly
        </p>
      </div>

      <div className="flex gap-3">
        <button
          className="flex items-center justify-center bg-[#d93900] dark:bg-orange-600 text-white h-11 rounded-full cursor-pointer transition-colors px-6 font-bold text-sm hover:bg-[#c23300] dark:hover:bg-orange-700 shadow-md"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
        >
          {hasStreak ? `🔥 Play now →` : `Play today's round →`}
        </button>
        <button
          className="flex items-center justify-center border-2 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 h-11 rounded-full cursor-pointer transition-colors px-5 font-bold text-sm hover:border-orange-300 dark:hover:border-orange-700"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
        >
          🌐 Community
        </button>
      </div>

      <footer className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-3 text-[0.8em] text-gray-600 dark:text-gray-400">
        <button
          className="cursor-pointer hover:text-gray-900 dark:hover:text-white transition-colors"
          onClick={() => navigateTo('https://developers.reddit.com/docs')}
        >
          Docs
        </button>
        <span className="text-gray-300 dark:text-gray-600">|</span>
        <button
          className="cursor-pointer hover:text-gray-900 dark:hover:text-white transition-colors"
          onClick={() => navigateTo('https://www.reddit.com/r/Devvit')}
        >
          r/Devvit
        </button>
      </footer>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
