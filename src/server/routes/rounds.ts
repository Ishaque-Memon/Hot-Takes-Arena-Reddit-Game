import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type {
  CommGuessResponse,
  CommRoundStateResponse,
  CommunityListResponse,
  CommunityRound,
  ErrorResponse,
  GuessDist,
  MyRoundsResponse,
  ReportResponse,
  SubmitRoundResponse,
} from '../../shared/api';

export const rounds = new Hono();

// ── Constants ───────────────────────────────────────────────────────────────

const FLAG_THRESHOLD = 5;
const MAX_TOPIC_LEN = 80;
const MAX_STATEMENT_LEN = 200;
const MAX_EXPLAINER_LEN = 300;
const LIST_PAGE_SIZE = 20;

// ── Redis key helpers ────────────────────────────────────────────────────────

// Full community round data (strips fakeIndex/explainer at API boundary)
const keyRound = (id: string) => `comm:round:${id}`;
// Ordered list of all live round ids (score = createdAt timestamp)
const KEY_ROUND_IDS = 'comm:roundIds';
// Per-author list of round ids
const keyAuthorRounds = (username: string) => `comm:author:${username}:rounds`;
// Guess namespace for a community round (parallel to daily ns pattern)
const commNs = (postId: string, roundId: string) => `post:${postId}:community:${roundId}`;

// ── Helpers ─────────────────────────────────────────────────────────────────

type StoredRound = CommunityRound & { fakeIndex: 0 | 1 | 2 | 3; explainer: string };

const parseRound = (raw: string | null | undefined): StoredRound | null => {
  if (!raw) return null;
  return JSON.parse(raw) as StoredRound;
};

const parseDist = (raw: string | null | undefined): GuessDist => {
  if (!raw) return [0, 0, 0, 0];
  return JSON.parse(raw) as GuessDist;
};

const toPreview = (r: StoredRound) => ({
  id: r.id,
  topic: r.topic,
  author: r.author,
  createdAt: r.createdAt,
  playCount: r.playCount,
  fooledCount: r.fooledCount,
});

// ── POST /api/rounds/submit ──────────────────────────────────────────────────

rounds.post('/submit', async (c) => {
  const { postId } = context;
  if (!postId) return c.json<ErrorResponse>({ status: 'error', message: 'postId missing' }, 400);

  const username = await reddit.getCurrentUsername();
  if (!username) return c.json<ErrorResponse>({ status: 'error', message: 'Must be logged in' }, 401);

  const body = await c.req.json<{
    topic: string;
    statements: [string, string, string, string];
    fakeIndex: number;
    explainer?: string;
  }>();

  // Validate topic
  const topic = body.topic?.trim().slice(0, MAX_TOPIC_LEN);
  if (!topic) return c.json<ErrorResponse>({ status: 'error', message: 'Topic is required' }, 400);

  // Validate statements
  if (!Array.isArray(body.statements) || body.statements.length !== 4) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Exactly 4 statements required' }, 400);
  }
  const statements = body.statements.map((s) => s?.trim().slice(0, MAX_STATEMENT_LEN)) as [string, string, string, string];
  if (statements.some((s) => !s)) {
    return c.json<ErrorResponse>({ status: 'error', message: 'All 4 statements must be non-empty' }, 400);
  }
  const unique = new Set(statements);
  if (unique.size < 4) {
    return c.json<ErrorResponse>({ status: 'error', message: 'All 4 statements must be distinct' }, 400);
  }

  // Validate fakeIndex
  const fakeIndex = body.fakeIndex;
  if (typeof fakeIndex !== 'number' || fakeIndex < 0 || fakeIndex > 3) {
    return c.json<ErrorResponse>({ status: 'error', message: 'fakeIndex must be 0–3' }, 400);
  }

  const explainer = body.explainer?.trim().slice(0, MAX_EXPLAINER_LEN) ?? '';

  // Generate id
  const id = `c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const now = Date.now();

  const round: StoredRound = {
    id,
    topic,
    statements,
    fakeIndex: fakeIndex as 0 | 1 | 2 | 3,
    explainer,
    author: username,
    createdAt: now,
    playCount: 0,
    fooledCount: 0,
    flagCount: 0,
    hidden: false,
  };

  // Persist: store round data, add to global ZSET (score = timestamp for recency), add to author list
  const authorRoundsRaw = await redis.get(keyAuthorRounds(username));
  const authorRounds: string[] = authorRoundsRaw ? JSON.parse(authorRoundsRaw) : [];
  authorRounds.unshift(id);

  await Promise.all([
    redis.set(keyRound(id), JSON.stringify(round)),
    redis.zAdd(KEY_ROUND_IDS, { member: id, score: now }),
    redis.set(keyAuthorRounds(username), JSON.stringify(authorRounds)),
  ]);

  return c.json<SubmitRoundResponse>({ type: 'submit-round', id });
});

// ── GET /api/rounds/list — recent community rounds (paginated by cursor) ─────

rounds.get('/list', async (c) => {
  const { postId } = context;
  if (!postId) return c.json<ErrorResponse>({ status: 'error', message: 'postId missing' }, 400);

  // Fetch top LIST_PAGE_SIZE by recency (highest score = newest)
  const entries = await redis.zRange(KEY_ROUND_IDS, 0, LIST_PAGE_SIZE - 1, {
    by: 'rank',
    reverse: true,
  });

  const roundDatas = await Promise.all(entries.map((e) => redis.get(keyRound(e.member))));
  const visible = roundDatas
    .map(parseRound)
    .filter((r): r is StoredRound => r !== null && !r.hidden)
    .map(toPreview);

  return c.json<CommunityListResponse>({ type: 'community-list', rounds: visible });
});

// ── GET /api/rounds/my — rounds submitted by the current user ────────────────

rounds.get('/my', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return c.json<MyRoundsResponse>({ type: 'my-rounds', rounds: [] });

  const authorRoundsRaw = await redis.get(keyAuthorRounds(username));
  const ids: string[] = authorRoundsRaw ? JSON.parse(authorRoundsRaw) : [];

  const roundDatas = await Promise.all(ids.slice(0, 20).map((id) => redis.get(keyRound(id))));
  const rounds = roundDatas
    .map(parseRound)
    .filter((r): r is StoredRound => r !== null)
    .map(toPreview);

  return c.json<MyRoundsResponse>({ type: 'my-rounds', rounds });
});

// ── GET /api/rounds/:id/state ────────────────────────────────────────────────

rounds.get('/:id/state', async (c) => {
  const { postId } = context;
  if (!postId) return c.json<ErrorResponse>({ status: 'error', message: 'postId missing' }, 400);

  const roundId = c.req.param('id');
  const roundRaw = await redis.get(keyRound(roundId));
  const round = parseRound(roundRaw);
  if (!round) return c.json<ErrorResponse>({ status: 'error', message: 'Round not found' }, 404);
  if (round.hidden) return c.json<ErrorResponse>({ status: 'error', message: 'This round has been removed' }, 410);

  const username = await reddit.getCurrentUsername();
  const ns = commNs(postId, roundId);

  const [userGuessRaw, distRaw] = await Promise.all([
    username ? redis.get(`${ns}:guess:${username}`) : Promise.resolve(null),
    redis.get(`${ns}:dist`),
  ]);

  const userGuess = userGuessRaw != null ? parseInt(userGuessRaw) : null;
  const hasGuessed = userGuess !== null;

  const response: CommRoundStateResponse = {
    type: 'comm-round-state',
    roundId: round.id,
    topic: round.topic,
    statements: round.statements,
    author: round.author,
    playCount: round.playCount,
    fooledCount: round.fooledCount,
    userGuess,
    username: username ?? 'anonymous',
    ...(hasGuessed && {
      fakeIndex: round.fakeIndex,
      explainer: round.explainer,
      wasCorrect: userGuess === round.fakeIndex,
      distribution: parseDist(distRaw),
    }),
  };

  return c.json<CommRoundStateResponse>(response);
});

// ── POST /api/rounds/:id/guess ───────────────────────────────────────────────

rounds.post('/:id/guess', async (c) => {
  const { postId } = context;
  if (!postId) return c.json<ErrorResponse>({ status: 'error', message: 'postId missing' }, 400);

  const username = await reddit.getCurrentUsername();
  if (!username) return c.json<ErrorResponse>({ status: 'error', message: 'Must be logged in' }, 401);

  const roundId = c.req.param('id');
  const roundRaw = await redis.get(keyRound(roundId));
  const round = parseRound(roundRaw);
  if (!round) return c.json<ErrorResponse>({ status: 'error', message: 'Round not found' }, 404);
  if (round.hidden) return c.json<ErrorResponse>({ status: 'error', message: 'This round has been removed' }, 410);

  const body = await c.req.json<{ guessIndex: number }>();
  const { guessIndex } = body;
  if (typeof guessIndex !== 'number' || guessIndex < 0 || guessIndex > 3) {
    return c.json<ErrorResponse>({ status: 'error', message: 'guessIndex must be 0–3' }, 400);
  }

  const ns = commNs(postId, roundId);
  const guessKey = `${ns}:guess:${username}`;

  const existingRaw = await redis.get(guessKey);
  const effectiveGuess = existingRaw != null ? parseInt(existingRaw) : guessIndex;
  const isFirstGuess = existingRaw == null;

  if (isFirstGuess) {
    const distRaw = await redis.get(`${ns}:dist`);
    const dist = parseDist(distRaw);
    const cur = dist[guessIndex] ?? 0;
    dist[guessIndex] = cur + 1;

    const wasCorrect = guessIndex === round.fakeIndex;
    round.playCount += 1;
    if (!wasCorrect) round.fooledCount += 1;

    await Promise.all([
      redis.set(guessKey, String(guessIndex)),
      redis.set(`${ns}:dist`, JSON.stringify(dist)),
      redis.set(keyRound(roundId), JSON.stringify(round)),
    ]);

    return c.json<CommGuessResponse>({
      type: 'comm-guess',
      userGuess: guessIndex,
      fakeIndex: round.fakeIndex,
      explainer: round.explainer,
      wasCorrect,
      distribution: dist,
      playCount: round.playCount,
      fooledCount: round.fooledCount,
    });
  }

  const distRaw = await redis.get(`${ns}:dist`);
  return c.json<CommGuessResponse>({
    type: 'comm-guess',
    userGuess: effectiveGuess,
    fakeIndex: round.fakeIndex,
    explainer: round.explainer,
    wasCorrect: effectiveGuess === round.fakeIndex,
    distribution: parseDist(distRaw),
    playCount: round.playCount,
    fooledCount: round.fooledCount,
  });
});

// ── POST /api/rounds/:id/report ──────────────────────────────────────────────

rounds.post('/:id/report', async (c) => {
  const { postId } = context;
  if (!postId) return c.json<ErrorResponse>({ status: 'error', message: 'postId missing' }, 400);

  const username = await reddit.getCurrentUsername();
  if (!username) return c.json<ErrorResponse>({ status: 'error', message: 'Must be logged in' }, 401);

  const roundId = c.req.param('id');

  // One report per user per round
  const reportKey = `comm:round:${roundId}:reported:${username}`;
  const alreadyReported = await redis.get(reportKey);
  if (alreadyReported) {
    const roundRaw = await redis.get(keyRound(roundId));
    const round = parseRound(roundRaw);
    return c.json<ReportResponse>({
      type: 'report',
      flagCount: round?.flagCount ?? 0,
      hidden: round?.hidden ?? false,
    });
  }

  const roundRaw = await redis.get(keyRound(roundId));
  const round = parseRound(roundRaw);
  if (!round) return c.json<ErrorResponse>({ status: 'error', message: 'Round not found' }, 404);

  round.flagCount += 1;
  if (round.flagCount >= FLAG_THRESHOLD) {
    round.hidden = true;
  }

  await Promise.all([
    redis.set(keyRound(roundId), JSON.stringify(round)),
    redis.set(reportKey, '1'),
  ]);

  return c.json<ReportResponse>({
    type: 'report',
    flagCount: round.flagCount,
    hidden: round.hidden,
  });
});
