import './index.css';

import { type ReactNode, StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useGame } from './hooks/useGame';
import { useCommGame } from './hooks/useCommGame';
import { getRank } from '../shared/ranks';
import type {
  CommunityListResponse,
  CommunityRoundPreview,
  GuessDist,
  LeaderboardResponse,
  MyRoundsResponse,
} from '../shared/api';

// ─── Navigation state ──────────────────────────────────────────────────────

type View =
  | { name: 'daily' }
  | { name: 'leaderboard' }
  | { name: 'community' }
  | { name: 'comm-play'; roundId: string }
  | { name: 'submit' };

// ─── Shared primitives ─────────────────────────────────────────────────────

const PageShell = ({
  eyebrow,
  title,
  onBack,
  headerRight,
  children,
}: {
  eyebrow?: string;
  title: string;
  onBack?: () => void;
  headerRight?: ReactNode;
  children: ReactNode;
}) => (
  <div className="flex flex-col min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
    <div className="px-4 pt-6 pb-4 border-b border-gray-100 dark:border-gray-800 flex items-start justify-between">
      <div className="flex items-center gap-3">
        {onBack && (
          <button
            onClick={onBack}
            className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 text-xl leading-none cursor-pointer shrink-0"
          >
            ←
          </button>
        )}
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
            {eyebrow ?? 'Spot the Fake'}
          </span>
          <h1 className="text-lg font-extrabold leading-tight mt-0.5">{title}</h1>
        </div>
      </div>
      {headerRight}
    </div>
    <div className="flex-1 overflow-y-auto px-4 py-5 flex flex-col gap-4">
      {children}
    </div>
  </div>
);

// ─── Statement cards ───────────────────────────────────────────────────────

type StatementCardProps = {
  index: number; text: string; selected: boolean; disabled: boolean;
  onSelect: (i: number) => void;
};
const StatementCard = ({ index, text, selected, disabled, onSelect }: StatementCardProps) => (
  <button
    onClick={() => !disabled && onSelect(index)}
    disabled={disabled}
    className={[
      'w-full text-left px-4 py-4 rounded-2xl border-2 text-sm leading-snug font-medium transition-all',
      disabled ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]',
      selected
        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-gray-900 dark:text-white'
        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 hover:border-orange-300 dark:hover:border-orange-700',
    ].join(' ')}
  >
    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs font-bold mr-3 shrink-0">
      {index + 1}
    </span>
    {text}
  </button>
);

type RevealCardProps = { index: number; text: string; isFake: boolean; wasUserPick: boolean; pct: number };
const RevealCard = ({ index, text, isFake, wasUserPick, pct }: RevealCardProps) => {
  let borderColor = 'border-gray-200 dark:border-gray-700';
  let bg = 'bg-white dark:bg-gray-800';
  let badge: string | null = null;
  let barColor = 'bg-gray-300 dark:bg-gray-600';
  if (isFake) {
    borderColor = 'border-red-400 dark:border-red-600';
    bg = 'bg-red-50 dark:bg-red-950/30';
    badge = wasUserPick ? '✓ Fake — you got it!' : '✗ This was the fake';
    barColor = 'bg-red-400 dark:bg-red-500';
  } else if (wasUserPick) {
    borderColor = 'border-yellow-400 dark:border-yellow-600';
    bg = 'bg-yellow-50 dark:bg-yellow-950/30';
    badge = 'Your pick — actually real';
    barColor = 'bg-yellow-400 dark:bg-yellow-500';
  }
  return (
    <div className={`w-full rounded-2xl border-2 ${borderColor} ${bg} px-4 py-3 text-sm`}>
      <div className="flex items-start gap-3">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs font-bold shrink-0 mt-0.5">
          {index + 1}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-gray-800 dark:text-gray-100 font-medium leading-snug">{text}</p>
          {badge && (
            <p className={`text-xs font-bold mt-1 ${isFake ? 'text-red-600 dark:text-red-400' : 'text-yellow-600 dark:text-yellow-400'}`}>
              {badge}
            </p>
          )}
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs text-gray-400 dark:text-gray-500 w-8 text-right">{pct}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Stats strip ───────────────────────────────────────────────────────────

const StatsStrip = ({ wasCorrect, streak, totalCorrect, totalPlayed }: {
  wasCorrect: boolean; streak: number; totalCorrect: number; totalPlayed: number;
}) => {
  const { accuracy, current, next, correctForNextRank } = getRank(totalCorrect, totalPlayed);
  const streakLabel =
    streak >= 7 ? `🔥🔥 ${streak}-day streak` :
    streak >= 3 ? `🔥 ${streak}-day streak` :
    streak === 1 ? '🔥 1-day streak' :
    streak === 0 && wasCorrect ? '🔥 Streak started!' : 'Streak reset';

  return (
    <div className={`rounded-2xl border px-5 py-4 flex flex-col gap-3 ${wasCorrect ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800' : 'bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800'}`}>
      <p className={`text-xl font-extrabold text-center ${wasCorrect ? 'text-green-600 dark:text-green-400' : 'text-orange-600 dark:text-orange-400'}`}>
        {wasCorrect ? '🎯 Nailed it!' : '😵 Fooled you!'}
      </p>
      <p className={`text-center text-sm font-bold ${streak > 0 ? 'text-orange-500' : 'text-gray-400 dark:text-gray-500'}`}>
        {streakLabel}
      </p>
      <div className="flex justify-center gap-4 text-xs text-gray-500 dark:text-gray-400">
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-base font-extrabold text-gray-800 dark:text-white">{accuracy}%</span>
          <span>accuracy</span>
        </div>
        <div className="w-px bg-gray-200 dark:bg-gray-700" />
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-base font-extrabold text-gray-800 dark:text-white">{totalPlayed}</span>
          <span>played</span>
        </div>
        <div className="w-px bg-gray-200 dark:bg-gray-700" />
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-base font-extrabold text-gray-800 dark:text-white">{totalCorrect}</span>
          <span>correct</span>
        </div>
      </div>
      <div className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-white/60 dark:bg-gray-800/60">
        <span className="text-xl">{current.emoji}</span>
        <div className="flex flex-col">
          <span className="text-xs font-extrabold text-gray-700 dark:text-gray-200 uppercase tracking-wide">{current.name}</span>
          {next && correctForNextRank !== null && correctForNextRank > 0 && (
            <span className="text-xs text-gray-400 dark:text-gray-500">{correctForNextRank} more correct → {next.name}</span>
          )}
          {next && correctForNextRank === 0 && (
            <span className="text-xs text-green-500 font-bold">Ready to rank up to {next.name}!</span>
          )}
          {!next && <span className="text-xs text-gray-400 dark:text-gray-500">Maximum rank achieved</span>}
        </div>
      </div>
    </div>
  );
};

// ─── Distribution helper ───────────────────────────────────────────────────

const toPcts = (dist: GuessDist): [number, number, number, number] => {
  const total = dist.reduce((s, n) => s + n, 0);
  if (total === 0) return [25, 25, 25, 25];
  return dist.map((n) => Math.round((n / total) * 100)) as [number, number, number, number];
};

// ─── Leaderboard view ──────────────────────────────────────────────────────

const BoardSection = ({ title, subtitle, entries, unit, myRank, currentUser }: {
  title: string; subtitle?: string;
  entries: LeaderboardResponse['streaks']; unit: string;
  myRank: number | null; currentUser: string;
}) => (
  <div>
    <div className="mb-2">
      <h2 className="text-sm font-extrabold text-gray-800 dark:text-gray-100">{title}</h2>
      {subtitle && <p className="text-xs text-gray-400 dark:text-gray-500">{subtitle}</p>}
    </div>
    {entries.length === 0 ? (
      <p className="text-xs text-gray-400 dark:text-gray-500 py-2">No entries yet.</p>
    ) : (
      <div className="flex flex-col gap-1.5">
        {entries.map((entry) => {
          const isMe = entry.username === currentUser;
          return (
            <div key={entry.username} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm ${isMe ? 'bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800' : 'bg-gray-50 dark:bg-gray-800'}`}>
              <span className={`w-6 text-center font-extrabold text-xs ${entry.rank <= 3 ? 'text-orange-500' : 'text-gray-400 dark:text-gray-500'}`}>
                {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : `#${entry.rank}`}
              </span>
              <span className={`flex-1 font-medium truncate ${isMe ? 'text-orange-600 dark:text-orange-400 font-bold' : 'text-gray-700 dark:text-gray-200'}`}>
                {isMe ? `u/${entry.username} (you)` : `u/${entry.username}`}
              </span>
              <span className="font-extrabold text-gray-800 dark:text-white">{entry.value}{unit}</span>
            </div>
          );
        })}
        {myRank !== null && !entries.some((e) => e.username === currentUser) && (
          <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm bg-orange-50 dark:bg-orange-950/40 border border-dashed border-orange-200 dark:border-orange-700 mt-1">
            <span className="w-6 text-center font-extrabold text-xs text-gray-400">#{myRank}</span>
            <span className="flex-1 font-bold text-orange-600 dark:text-orange-400 truncate">u/{currentUser} (you)</span>
            <span className="text-xs text-gray-400">not in top 10</span>
          </div>
        )}
      </div>
    )}
  </div>
);

const LeaderboardView = ({ username, onBack }: { username: string; onBack: () => void }) => {
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/leaderboard');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setData(await res.json() as LeaderboardResponse);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load');
      } finally { setLoading(false); }
    };
    void load();
  }, []);

  return (
    <PageShell title="Leaderboard" onBack={onBack}>
      {loading && <p className="text-center text-sm text-gray-400 animate-pulse pt-8">Loading…</p>}
      {error && <p className="text-center text-sm text-red-500 pt-8">{error}</p>}
      {data && (
        <>
          <BoardSection title="🔥 Longest Streaks" entries={data.streaks} unit=" days" myRank={data.myStreakRank} currentUser={username} />
          <BoardSection title="🎯 Sharpest Detectives" subtitle="min 5 games played" entries={data.accuracy} unit="%" myRank={data.myAccuracyRank} currentUser={username} />
          {data.streaks.length === 0 && data.accuracy.length === 0 && (
            <p className="text-center text-sm text-gray-400 py-8">No detectives ranked yet — be the first!</p>
          )}
        </>
      )}
    </PageShell>
  );
};

// ─── Community round card ──────────────────────────────────────────────────

const RoundCard = ({ round, onPlay }: { round: CommunityRoundPreview; onPlay: (id: string) => void }) => {
  const foolPct = round.playCount > 0 ? Math.round((round.fooledCount / round.playCount) * 100) : 0;
  return (
    <button
      onClick={() => onPlay(round.id)}
      className="w-full text-left p-4 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-orange-300 dark:hover:border-orange-700 active:scale-[0.99] transition-all cursor-pointer"
    >
      <p className="font-bold text-sm text-gray-900 dark:text-white truncate">{round.topic}</p>
      <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-400 dark:text-gray-500">
        <span>by u/{round.author}</span>
        <span>·</span>
        <span>{round.playCount} plays</span>
        {round.playCount > 0 && <><span>·</span><span>😵 {foolPct}% fooled</span></>}
      </div>
    </button>
  );
};

// ─── Submit round form ─────────────────────────────────────────────────────

const SubmitRoundForm = ({ onBack, onSubmitted }: { onBack: () => void; onSubmitted: () => void }) => {
  const [topic, setTopic] = useState('');
  const [stmts, setStmts] = useState(['', '', '', '']);
  const [fakeIndex, setFakeIndex] = useState<number | null>(null);
  const [explainer, setExplainer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setStmt = (i: number, val: string) =>
    setStmts((prev) => prev.map((s, idx) => (idx === i ? val : s)));

  const handleSubmit = async () => {
    setError(null);
    if (!topic.trim()) { setError('Topic is required'); return; }
    if (stmts.some((s) => !s.trim())) { setError('All 4 statements must be filled in'); return; }
    const unique = new Set(stmts.map((s) => s.trim()));
    if (unique.size < 4) { setError('All 4 statements must be different'); return; }
    if (fakeIndex === null) { setError('Mark which statement is the fake one'); return; }

    setSubmitting(true);
    try {
      const res = await fetch('/api/rounds/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim(),
          statements: stmts.map((s) => s.trim()) as [string, string, string, string],
          fakeIndex,
          explainer: explainer.trim(),
        }),
      });
      if (!res.ok) {
        const err = await res.json() as { message?: string };
        throw new Error(err.message ?? `HTTP ${res.status}`);
      }
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell title="Create a Round" onBack={onBack}>
      <p className="text-xs text-gray-500 dark:text-gray-400 -mt-2">
        Write 4 statements about a topic. Mark the fake one. Other players will try to spot it!
      </p>

      {/* Topic */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Topic</label>
        <input
          type="text"
          maxLength={80}
          placeholder="e.g. Sharks, The Moon, Coffee…"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="px-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400"
        />
      </div>

      {/* Statements */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
          Statements — tap the fake one to mark it
        </label>
        {stmts.map((s, i) => (
          <div key={i} className="flex gap-2 items-start">
            <button
              type="button"
              onClick={() => setFakeIndex(fakeIndex === i ? null : i)}
              className={[
                'shrink-0 mt-2 w-7 h-7 rounded-full border-2 text-xs font-extrabold transition-all cursor-pointer',
                fakeIndex === i
                  ? 'border-red-500 bg-red-500 text-white'
                  : 'border-gray-300 dark:border-gray-600 text-gray-400 hover:border-red-400',
              ].join(' ')}
              title="Mark as fake"
            >
              {fakeIndex === i ? '✗' : (i + 1)}
            </button>
            <input
              type="text"
              maxLength={200}
              placeholder={`Statement ${i + 1}${fakeIndex === i ? ' (the fake)' : ''}`}
              value={s}
              onChange={(e) => setStmt(i, e.target.value)}
              className={[
                'flex-1 px-3 py-2.5 text-sm rounded-xl border bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2',
                fakeIndex === i
                  ? 'border-red-400 dark:border-red-600 focus:ring-red-400'
                  : 'border-gray-200 dark:border-gray-700 focus:ring-orange-400',
              ].join(' ')}
            />
          </div>
        ))}
        <p className="text-xs text-gray-400 dark:text-gray-500">
          {fakeIndex !== null ? `Statement ${fakeIndex + 1} is marked as the fake.` : 'Tap a number button to mark that statement as the fake.'}
        </p>
      </div>

      {/* Explainer (optional) */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
          Why it's fake <span className="font-normal normal-case">(optional — shown after players guess)</span>
        </label>
        <input
          type="text"
          maxLength={300}
          placeholder="One line explaining why statement X is false…"
          value={explainer}
          onChange={(e) => setExplainer(e.target.value)}
          className="px-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400"
        />
      </div>

      {error && (
        <p className="text-sm text-red-500 text-center">{error}</p>
      )}

      <button
        onClick={() => void handleSubmit()}
        disabled={submitting}
        className="w-full py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-sm transition-colors disabled:opacity-50 cursor-pointer"
      >
        {submitting ? 'Submitting…' : 'Publish round'}
      </button>
    </PageShell>
  );
};

// ─── Community hub (list + my rounds) ─────────────────────────────────────

const CommunityHubView = ({
  onBack,
  onPlay,
  onCreate,
}: {
  onBack: () => void;
  onPlay: (id: string) => void;
  onCreate: () => void;
}) => {
  const [listData, setListData] = useState<CommunityListResponse | null>(null);
  const [myData, setMyData] = useState<MyRoundsResponse | null>(null);
  const [tab, setTab] = useState<'browse' | 'mine'>('browse');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [listRes, myRes] = await Promise.all([
          fetch('/api/rounds/list'),
          fetch('/api/rounds/my'),
        ]);
        if (!listRes.ok) throw new Error(`HTTP ${listRes.status}`);
        const [listJson, myJson] = await Promise.all([listRes.json(), myRes.json()]) as [CommunityListResponse, MyRoundsResponse];
        setListData(listJson);
        setMyData(myJson);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const rounds = tab === 'browse' ? (listData?.rounds ?? []) : (myData?.rounds ?? []);

  return (
    <PageShell
      title="Community Rounds"
      onBack={onBack}
      headerRight={
        <button
          onClick={onCreate}
          className="text-xs font-bold text-orange-500 hover:text-orange-600 cursor-pointer mt-1 shrink-0"
        >
          + Create
        </button>
      }
    >
      {/* Tabs */}
      <div className="flex gap-2 -mt-1">
        {(['browse', 'mine'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={[
              'px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer',
              tab === t
                ? 'bg-orange-500 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-orange-50 dark:hover:bg-orange-950/30',
            ].join(' ')}
          >
            {t === 'browse' ? 'Browse' : 'My Rounds'}
          </button>
        ))}
      </div>

      {loading && <p className="text-center text-sm text-gray-400 animate-pulse pt-8">Loading…</p>}
      {error && <p className="text-center text-sm text-red-500 pt-4">{error}</p>}

      {!loading && !error && rounds.length === 0 && (
        <div className="text-center py-10 flex flex-col items-center gap-3">
          <p className="text-sm text-gray-400 dark:text-gray-500">
            {tab === 'browse' ? 'No community rounds yet.' : "You haven't created any rounds yet."}
          </p>
          <button
            onClick={onCreate}
            className="px-5 py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm cursor-pointer transition-colors"
          >
            Create the first one →
          </button>
        </div>
      )}

      {!loading && rounds.length > 0 && (
        <div className="flex flex-col gap-2">
          {tab === 'mine' && (
            <p className="text-xs text-gray-400 dark:text-gray-500 -mb-1">
              Tap a round to see how players are doing on it.
            </p>
          )}
          {rounds.map((r) => (
            <RoundCard key={r.id} round={r} onPlay={onPlay} />
          ))}
        </div>
      )}
    </PageShell>
  );
};

// ─── Community round play view ─────────────────────────────────────────────

const CommPlayView = ({ roundId, onBack }: { roundId: string; onBack: () => void }) => {
  const {
    loading, error, submitting, reported,
    topic, statements, author, playCount, fooledCount,
    userGuess, fakeIndex, explainer, wasCorrect, distribution,
    submitGuess, report,
  } = useCommGame(roundId);

  const hasRevealed = userGuess !== null && fakeIndex !== undefined;
  const pcts = hasRevealed && distribution ? toPcts(distribution) : null;
  const foolPct = playCount > 0 ? Math.round((fooledCount / playCount) * 100) : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white dark:bg-gray-900">
        <p className="text-gray-400 text-sm animate-pulse">Loading…</p>
      </div>
    );
  }

  if (error) {
    return (
      <PageShell title="Community Round" onBack={onBack}>
        <p className="text-red-500 text-sm text-center pt-8">{error}</p>
      </PageShell>
    );
  }

  return (
    <PageShell
      title={topic}
      eyebrow="Community Round"
      onBack={onBack}
      headerRight={
        !hasRevealed ? undefined : (
          reported ? (
            <span className="text-xs text-gray-400 mt-1">Reported</span>
          ) : (
            <button
              onClick={() => void report()}
              className="text-xs text-gray-400 hover:text-red-500 cursor-pointer mt-1 shrink-0"
            >
              🚩 Report
            </button>
          )
        )
      }
    >
      <p className="text-xs text-gray-400 dark:text-gray-500 -mt-2">
        by u/{author} · {playCount} plays
      </p>

      {!hasRevealed && (
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center">One of these is fake. Which one?</p>
      )}

      <div className="flex flex-col gap-3">
        {!hasRevealed
          ? statements.map((text, i) => (
              <StatementCard
                key={i} index={i} text={text}
                selected={userGuess === i}
                disabled={submitting || userGuess !== null}
                onSelect={(idx) => void submitGuess(idx)}
              />
            ))
          : statements.map((text, i) => (
              <RevealCard
                key={i} index={i} text={text}
                isFake={fakeIndex !== undefined && i === fakeIndex}
                wasUserPick={i === userGuess}
                pct={pcts ? (pcts[i] ?? 25) : 25}
              />
            ))}
      </div>

      {submitting && (
        <p className="text-center text-xs text-gray-400 animate-pulse">Locking in your answer…</p>
      )}

      {hasRevealed && wasCorrect !== undefined && (
        <>
          {/* Simple result banner (no daily streak — community rounds don't affect streak) */}
          <div className={`rounded-2xl border px-5 py-4 text-center ${wasCorrect ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800' : 'bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800'}`}>
            <p className={`text-xl font-extrabold ${wasCorrect ? 'text-green-600 dark:text-green-400' : 'text-orange-600 dark:text-orange-400'}`}>
              {wasCorrect ? '🎯 Nailed it!' : '😵 Fooled you!'}
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              {foolPct}% of {playCount} player{playCount !== 1 ? 's' : ''} were fooled by this round
            </p>
          </div>

          {explainer && (
            <div className="rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-wide text-gray-400 dark:text-gray-500 mb-1">Why it's fake</p>
              <p className="text-sm text-gray-700 dark:text-gray-200 leading-snug">{explainer}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">— u/{author}</p>
            </div>
          )}
        </>
      )}
    </PageShell>
  );
};

// ─── Daily game view ───────────────────────────────────────────────────────

const DailyGameView = ({
  onLeaderboard,
  onCommunity,
  onUsernameKnown,
}: {
  onLeaderboard: () => void;
  onCommunity: () => void;
  onUsernameKnown: (u: string) => void;
}) => {
  const {
    loading, error, submitting,
    topic, statements, userGuess,
    fakeIndex, explainer, wasCorrect, distribution, stats,
    username, submitGuess,
  } = useGame();

  useEffect(() => {
    if (username) onUsernameKnown(username);
  }, [username, onUsernameKnown]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white dark:bg-gray-900">
        <p className="text-gray-400 text-sm animate-pulse">Loading today's round…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white dark:bg-gray-900">
        <p className="text-red-500 text-sm px-6 text-center">{error}</p>
      </div>
    );
  }

  const hasRevealed = userGuess !== null && fakeIndex !== undefined;
  const pcts = hasRevealed && distribution ? toPcts(distribution) : null;

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
      <div className="px-4 pt-6 pb-4 border-b border-gray-100 dark:border-gray-800 flex items-start justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-orange-500">Spot the Fake</span>
          <h1 className="text-xl font-extrabold mt-1 leading-tight">{topic}</h1>
          {username && <p className="text-xs text-gray-400 mt-0.5">u/{username}</p>}
        </div>
        {hasRevealed && (
          <button onClick={onLeaderboard} className="text-xs font-bold text-orange-500 hover:text-orange-600 cursor-pointer mt-1 shrink-0">
            🏆 Board
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-5 flex flex-col gap-4">
        {!hasRevealed && (
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center">One of these is fake. Which one?</p>
        )}

        <div className="flex flex-col gap-3">
          {!hasRevealed
            ? statements.map((text, i) => (
                <StatementCard key={i} index={i} text={text}
                  selected={userGuess === i}
                  disabled={submitting || userGuess !== null}
                  onSelect={(idx) => void submitGuess(idx)}
                />
              ))
            : statements.map((text, i) => (
                <RevealCard key={i} index={i} text={text}
                  isFake={fakeIndex !== undefined && i === fakeIndex}
                  wasUserPick={i === userGuess}
                  pct={pcts ? (pcts[i] ?? 25) : 25}
                />
              ))}
        </div>

        {submitting && (
          <p className="text-center text-xs text-gray-400 animate-pulse">Locking in your answer…</p>
        )}

        {hasRevealed && stats && wasCorrect !== undefined && (
          <>
            <StatsStrip wasCorrect={wasCorrect} streak={stats.streak} totalCorrect={stats.totalCorrect} totalPlayed={stats.totalPlayed} />

            {explainer && (
              <div className="rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-4 py-3">
                <p className="text-xs font-bold uppercase tracking-wide text-gray-400 dark:text-gray-500 mb-1">Why it's fake</p>
                <p className="text-sm text-gray-700 dark:text-gray-200 leading-snug">{explainer}</p>
              </div>
            )}

            <button onClick={onLeaderboard} className="w-full py-3 rounded-2xl border-2 border-orange-200 dark:border-orange-800 text-orange-500 dark:text-orange-400 font-bold text-sm hover:bg-orange-50 dark:hover:bg-orange-950/30 transition-colors cursor-pointer">
              🏆 See the Leaderboard
            </button>

            <button onClick={onCommunity} className="w-full py-3 rounded-2xl border-2 border-indigo-200 dark:border-indigo-800 text-indigo-500 dark:text-indigo-400 font-bold text-sm hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition-colors cursor-pointer">
              🌐 Community Rounds
            </button>

            <p className="text-center text-xs text-gray-400 dark:text-gray-500 pb-2">Come back tomorrow for a new round!</p>
          </>
        )}
      </div>
    </div>
  );
};

// ─── Root App ──────────────────────────────────────────────────────────────

export const App = () => {
  const [view, setView] = useState<View>({ name: 'daily' });
  const [username, setUsername] = useState('');

  const go = useCallback((v: View) => setView(v), []);

  if (view.name === 'leaderboard') {
    return <LeaderboardView username={username} onBack={() => go({ name: 'daily' })} />;
  }

  if (view.name === 'community') {
    return (
      <CommunityHubView
        onBack={() => go({ name: 'daily' })}
        onPlay={(id) => go({ name: 'comm-play', roundId: id })}
        onCreate={() => go({ name: 'submit' })}
      />
    );
  }

  if (view.name === 'comm-play') {
    return <CommPlayView roundId={view.roundId} onBack={() => go({ name: 'community' })} />;
  }

  if (view.name === 'submit') {
    return (
      <SubmitRoundForm
        onBack={() => go({ name: 'community' })}
        onSubmitted={() => go({ name: 'community' })}
      />
    );
  }

  return (
    <DailyGameView
      onLeaderboard={() => go({ name: 'leaderboard' })}
      onCommunity={() => go({ name: 'community' })}
      onUsernameKnown={setUsername}
    />
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
