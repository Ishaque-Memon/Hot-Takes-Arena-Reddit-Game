// --- Counter (template, kept for reference) ---

export type InitResponse = {
  type: 'init';
  postId: string;
  count: number;
  username: string;
};

export type IncrementResponse = {
  type: 'increment';
  postId: string;
  count: number;
};

export type DecrementResponse = {
  type: 'decrement';
  postId: string;
  count: number;
};

// --- Spot the Fake ---

export type UserStats = {
  streak: number;
  bestStreak: number;
  totalCorrect: number;
  totalPlayed: number;
};

// Distribution of guesses per option index (0–3)
export type GuessDist = [number, number, number, number];

// Pre-guess state: fakeIndex and explainer are deliberately absent
export type GameStateResponse = {
  type: 'game-state';
  roundId: string;
  topic: string;
  statements: [string, string, string, string];
  userGuess: number | null;   // null = not yet guessed
  // only present after a guess:
  fakeIndex?: number;
  explainer?: string;
  wasCorrect?: boolean;
  distribution?: GuessDist;
  stats?: UserStats;
  username: string;
};

export type GuessResponse = {
  type: 'guess';
  userGuess: number;
  fakeIndex: number;
  explainer: string;
  wasCorrect: boolean;
  distribution: GuessDist;
  stats: UserStats;
};

export type ErrorResponse = {
  status: 'error';
  message: string;
};

// --- Leaderboard ---

export type LeaderboardEntry = {
  username: string;
  value: number;   // streak count or accuracy %
  rank: number;    // 1-based position
};

export type LeaderboardResponse = {
  type: 'leaderboard';
  streaks: LeaderboardEntry[];
  accuracy: LeaderboardEntry[];
  // Current user's own position (null if not on the board)
  myStreakRank: number | null;
  myAccuracyRank: number | null;
};

// Minimal stats sent to splash (pre-game, no reveal data)
export type SplashStatsResponse = {
  type: 'splash-stats';
  streak: number;
  bestStreak: number;
  totalPlayed: number;
};

// --- Community rounds ---

export type CommunityRound = {
  id: string;
  topic: string;
  statements: [string, string, string, string];
  // fakeIndex + explainer are NEVER sent pre-guess; server strips them
  author: string;
  createdAt: number;
  playCount: number;
  fooledCount: number;  // players who guessed wrong
  flagCount: number;
  hidden: boolean;      // auto-hidden when flagCount >= FLAG_THRESHOLD
};

export type CommunityRoundPreview = {
  id: string;
  topic: string;
  author: string;
  createdAt: number;
  playCount: number;
  fooledCount: number;
};

export type SubmitRoundResponse = {
  type: 'submit-round';
  id: string;
};

export type CommRoundStateResponse = {
  type: 'comm-round-state';
  roundId: string;
  topic: string;
  statements: [string, string, string, string];
  author: string;
  playCount: number;
  fooledCount: number;
  userGuess: number | null;
  // only after a guess:
  fakeIndex?: number;
  explainer?: string;
  wasCorrect?: boolean;
  distribution?: GuessDist;
  username: string;
};

export type CommGuessResponse = {
  type: 'comm-guess';
  userGuess: number;
  fakeIndex: number;
  explainer: string;
  wasCorrect: boolean;
  distribution: GuessDist;
  playCount: number;
  fooledCount: number;
};

export type CommunityListResponse = {
  type: 'community-list';
  rounds: CommunityRoundPreview[];
};

export type MyRoundsResponse = {
  type: 'my-rounds';
  rounds: CommunityRoundPreview[];
};

export type ReportResponse = {
  type: 'report';
  flagCount: number;
  hidden: boolean;
};
