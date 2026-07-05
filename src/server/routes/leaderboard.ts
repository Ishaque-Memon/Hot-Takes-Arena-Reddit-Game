import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type { ErrorResponse, LeaderboardEntry, LeaderboardResponse, SplashStatsResponse } from '../../shared/api';
import type { UserStats } from '../../shared/api';

export const leaderboard = new Hono();

const TOP_N = 10;
const MIN_PLAYED_FOR_ACCURACY = 5;

// ZSET keys (global across all posts on this install)
const ZKEY_STREAK = 'lb:streak';
const ZKEY_ACCURACY = 'lb:accuracy';
// username map: lb:user:{username} -> username string (to display)
// We use the member itself as username in the ZSET

// GET /api/leaderboard
leaderboard.get('/', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>({ status: 'error', message: 'postId missing' }, 400);
  }

  const username = await reddit.getCurrentUsername();

  // Fetch top N by streak (descending = highest first)
  const [topStreakRaw, topAccRaw] = await Promise.all([
    redis.zRange(ZKEY_STREAK, 0, TOP_N - 1, { by: 'rank', reverse: true }),
    redis.zRange(ZKEY_ACCURACY, 0, TOP_N - 1, { by: 'rank', reverse: true }),
  ]);

  const streaks: LeaderboardEntry[] = topStreakRaw.map((entry, i) => ({
    username: entry.member,
    value: Math.round(entry.score),
    rank: i + 1,
  }));

  const accuracy: LeaderboardEntry[] = topAccRaw.map((entry, i) => ({
    username: entry.member,
    value: Math.round(entry.score),
    rank: i + 1,
  }));

  // Current user's own positions (1-based; null if not in ZSET)
  let myStreakRank: number | null = null;
  let myAccuracyRank: number | null = null;

  if (username) {
    const [streakRankRaw, accRankRaw] = await Promise.all([
      redis.zRank(ZKEY_STREAK, username),
      redis.zRank(ZKEY_ACCURACY, username),
    ]);
    // zRank returns 0-based ascending rank; we store scores so highest = end of list
    if (streakRankRaw !== undefined) {
      const card = await redis.zCard(ZKEY_STREAK);
      myStreakRank = card - streakRankRaw;
    }
    if (accRankRaw !== undefined) {
      const card = await redis.zCard(ZKEY_ACCURACY);
      myAccuracyRank = card - accRankRaw;
    }
  }

  return c.json<LeaderboardResponse>({
    type: 'leaderboard',
    streaks,
    accuracy,
    myStreakRank,
    myAccuracyRank,
  });
});

// GET /api/leaderboard/splash-stats — lightweight, just returns streak for splash tease
leaderboard.get('/splash-stats', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) {
    return c.json<SplashStatsResponse>({ type: 'splash-stats', streak: 0, bestStreak: 0, totalPlayed: 0 });
  }

  const statsRaw = await redis.get(`user:${username}:stats`);
  if (!statsRaw) {
    return c.json<SplashStatsResponse>({ type: 'splash-stats', streak: 0, bestStreak: 0, totalPlayed: 0 });
  }

  const stats = JSON.parse(statsRaw) as UserStats;
  return c.json<SplashStatsResponse>({
    type: 'splash-stats',
    streak: stats.streak,
    bestStreak: stats.bestStreak,
    totalPlayed: stats.totalPlayed,
  });
});

// Exported helper so game.ts can update the ZSETs on each guess
export const updateLeaderboardZSets = async (
  username: string,
  stats: UserStats
): Promise<void> => {
  const accuracy =
    stats.totalPlayed >= MIN_PLAYED_FOR_ACCURACY
      ? Math.round((stats.totalCorrect / stats.totalPlayed) * 100)
      : -1; // negative score = excluded from accuracy board until enough games

  await Promise.all([
    redis.zAdd(ZKEY_STREAK, { member: username, score: stats.bestStreak }),
    accuracy >= 0
      ? redis.zAdd(ZKEY_ACCURACY, { member: username, score: accuracy })
      : Promise.resolve(0),
  ]);
};
