import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import { getTodaysRound, getTodaysDateKey } from '../../shared/rounds';
import { updateLeaderboardZSets } from './leaderboard';
import type {
  ErrorResponse,
  GameStateResponse,
  GuessDist,
  GuessResponse,
  UserStats,
} from '../../shared/api';

export const game = new Hono();

const parseStats = (raw: string | null | undefined): UserStats => {
  if (!raw) return { streak: 0, bestStreak: 0, totalCorrect: 0, totalPlayed: 0 };
  return JSON.parse(raw) as UserStats;
};

const parseDist = (raw: string | null | undefined): GuessDist => {
  if (!raw) return [0, 0, 0, 0];
  return JSON.parse(raw) as GuessDist;
};

// GET /api/game/state
// Returns today's topic + statements. fakeIndex/explainer only included if user already guessed.
game.get('/state', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>({ status: 'error', message: 'postId missing' }, 400);
  }

  const username = await reddit.getCurrentUsername();
  const round = getTodaysRound();
  const dateKey = getTodaysDateKey();
  const ns = `post:${postId}:${dateKey}:${round.id}`;

  const [userGuessRaw, distRaw, statsRaw] = await Promise.all([
    username ? redis.get(`${ns}:guess:${username}`) : Promise.resolve(null),
    redis.get(`${ns}:dist`),
    username ? redis.get(`user:${username}:stats`) : Promise.resolve(null),
  ]);

  const userGuess = userGuessRaw != null ? parseInt(userGuessRaw) : null;
  const hasGuessed = userGuess !== null;

  const response: GameStateResponse = {
    type: 'game-state',
    roundId: round.id,
    topic: round.topic,
    statements: round.statements,
    userGuess,
    username: username ?? 'anonymous',
    ...(hasGuessed && {
      fakeIndex: round.fakeIndex,
      explainer: round.explainer,
      wasCorrect: userGuess === round.fakeIndex,
      distribution: parseDist(distRaw),
      stats: parseStats(statsRaw),
    }),
  };

  return c.json<GameStateResponse>(response);
});

// POST /api/game/guess  body: { guessIndex: number }
// Records the user's guess (idempotent). Always returns the reveal.
game.post('/guess', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>({ status: 'error', message: 'postId missing' }, 400);
  }

  const username = await reddit.getCurrentUsername();
  if (!username) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Must be logged in to play' }, 401);
  }

  const body = await c.req.json<{ guessIndex: number }>();
  const { guessIndex } = body;
  if (typeof guessIndex !== 'number' || guessIndex < 0 || guessIndex > 3) {
    return c.json<ErrorResponse>({ status: 'error', message: 'guessIndex must be 0–3' }, 400);
  }

  const round = getTodaysRound();
  const dateKey = getTodaysDateKey();
  const ns = `post:${postId}:${dateKey}:${round.id}`;
  const guessKey = `${ns}:guess:${username}`;

  // Check if already guessed (idempotent)
  const existingGuessRaw = await redis.get(guessKey);
  const effectiveGuess = existingGuessRaw != null ? parseInt(existingGuessRaw) : guessIndex;
  const isFirstGuess = existingGuessRaw == null;

  if (isFirstGuess) {
    // Record guess and update distribution atomically-ish
    const distRaw = await redis.get(`${ns}:dist`);
    const dist = parseDist(distRaw);
    const cur = dist[guessIndex] ?? 0;
    dist[guessIndex] = cur + 1;

    const statsRaw = await redis.get(`user:${username}:stats`);
    const stats = parseStats(statsRaw);
    const wasCorrect = guessIndex === round.fakeIndex;

    stats.totalPlayed += 1;
    if (wasCorrect) {
      stats.totalCorrect += 1;
      stats.streak += 1;
      if (stats.streak > stats.bestStreak) {
        stats.bestStreak = stats.streak;
      }
    } else {
      stats.streak = 0;
    }

    await Promise.all([
      redis.set(guessKey, String(guessIndex)),
      redis.set(`${ns}:dist`, JSON.stringify(dist)),
      redis.set(`user:${username}:stats`, JSON.stringify(stats)),
      updateLeaderboardZSets(username, stats),
    ]);

    return c.json<GuessResponse>({
      type: 'guess',
      userGuess: guessIndex,
      fakeIndex: round.fakeIndex,
      explainer: round.explainer,
      wasCorrect,
      distribution: dist,
      stats,
    });
  }

  // Already guessed — return reveal data with existing guess
  const [distRaw, statsRaw] = await Promise.all([
    redis.get(`${ns}:dist`),
    redis.get(`user:${username}:stats`),
  ]);

  return c.json<GuessResponse>({
    type: 'guess',
    userGuess: effectiveGuess,
    fakeIndex: round.fakeIndex,
    explainer: round.explainer,
    wasCorrect: effectiveGuess === round.fakeIndex,
    distribution: parseDist(distRaw),
    stats: parseStats(statsRaw),
  });
});
