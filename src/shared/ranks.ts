export type RankName = 'Rookie' | 'Sleuth' | 'Detective' | 'Inspector' | 'Mastermind';

export type Rank = {
  name: RankName;
  emoji: string;
  minPlayed: number;
  minAccuracy: number;
};

// Ordered from lowest to highest
export const RANKS: Rank[] = [
  { name: 'Rookie',      emoji: '🔍', minPlayed: 0,  minAccuracy: 0  },
  { name: 'Sleuth',      emoji: '🕵️', minPlayed: 3,  minAccuracy: 40 },
  { name: 'Detective',   emoji: '🔎', minPlayed: 7,  minAccuracy: 55 },
  { name: 'Inspector',   emoji: '🏅', minPlayed: 15, minAccuracy: 65 },
  { name: 'Mastermind',  emoji: '🧠', minPlayed: 25, minAccuracy: 80 },
];

export type RankInfo = {
  current: Rank;
  next: Rank | null;
  accuracy: number;
  correctForNextRank: number | null;
};

export const getRank = (totalCorrect: number, totalPlayed: number): RankInfo => {
  const accuracy = totalPlayed > 0 ? Math.round((totalCorrect / totalPlayed) * 100) : 0;

  let current = RANKS[0] as Rank;
  for (const rank of RANKS) {
    if (totalPlayed >= rank.minPlayed && accuracy >= rank.minAccuracy) {
      current = rank;
    }
  }

  const currentIdx = RANKS.indexOf(current);
  const next = currentIdx < RANKS.length - 1 ? (RANKS[currentIdx + 1] ?? null) : null;

  // How many more correct answers to reach the next rank, assuming all future answers correct
  let correctForNextRank: number | null = null;
  if (next) {
    // To reach next rank we need: played >= next.minPlayed AND accuracy >= next.minAccuracy
    // accuracy = (totalCorrect + x) / (totalPlayed + x) >= next.minAccuracy / 100
    // Solve for x (additional correct guesses needed, assuming those are the next games played)
    const targetAcc = next.minAccuracy / 100;
    const playedNeeded = Math.max(0, next.minPlayed - totalPlayed);
    // If we need more games, simulate adding those as correct
    const simulatedCorrect = totalCorrect + playedNeeded;
    const simulatedPlayed = totalPlayed + playedNeeded;
    const simAcc = simulatedPlayed > 0 ? simulatedCorrect / simulatedPlayed : 0;
    if (simAcc >= targetAcc) {
      correctForNextRank = playedNeeded;
    } else {
      // Need additional correct beyond just meeting the played gate
      // (totalCorrect + x) / (totalPlayed + x) >= targetAcc
      // totalCorrect + x >= targetAcc * totalPlayed + targetAcc * x
      // x (1 - targetAcc) >= targetAcc * totalPlayed - totalCorrect
      // x >= (targetAcc * totalPlayed - totalCorrect) / (1 - targetAcc)
      const numerator = targetAcc * simulatedPlayed - simulatedCorrect;
      const denominator = 1 - targetAcc;
      const extra = denominator > 0 ? Math.ceil(numerator / denominator) : null;
      correctForNextRank = playedNeeded + (extra ?? 0);
    }
    if (correctForNextRank <= 0) correctForNextRank = 0;
  }

  return { current, next, accuracy, correctForNextRank };
};
