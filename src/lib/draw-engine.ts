import { PRIZE_DISTRIBUTION } from './utils';

interface DrawConfig {
  type: 'random' | 'algorithmic';
  allUserScores?: number[]; // flat array of all user scores for algorithmic mode
}

/**
 * Generates 5 winning numbers for the monthly draw.
 * Uses crypto.getRandomValues for cryptographically secure randomness.
 * - Random mode: pure random selection from 1-45
 * - Algorithmic mode: weighted by score frequency (less common scores = higher chance)
 */
export function generateWinningNumbers(config: DrawConfig): number[] {
  if (config.type === 'algorithmic' && config.allUserScores?.length) {
    return algorithmicDraw(config.allUserScores);
  }
  return randomDraw();
}

function secureRandom(max: number): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % max;
}

function randomDraw(): number[] {
  const numbers = new Set<number>();
  while (numbers.size < 5) {
    numbers.add(secureRandom(45) + 1);
  }
  return Array.from(numbers).sort((a, b) => a - b);
}

function algorithmicDraw(allScores: number[]): number[] {
  // Count frequency of each score
  const freq = new Map<number, number>();
  for (let i = 1; i <= 45; i++) freq.set(i, 0);
  for (const s of allScores) {
    freq.set(s, (freq.get(s) || 0) + 1);
  }

  // Invert frequencies — less common scores get higher weight
  const maxFreq = Math.max(...freq.values()) + 1;
  let pool: { num: number; weight: number }[] = [];
  for (const [num, count] of freq) {
    pool.push({ num, weight: maxFreq - count });
  }

  // Weighted random selection — rebuild pool each iteration to avoid infinite loops
  const selected: number[] = [];

  while (selected.length < 5) {
    const totalWeight = pool.reduce((sum, w) => sum + w.weight, 0);
    let rand = secureRandom(Math.floor(totalWeight * 1000)) / 1000;

    for (const w of pool) {
      rand -= w.weight;
      if (rand <= 0) {
        selected.push(w.num);
        pool = pool.filter((p) => p.num !== w.num);
        break;
      }
    }
  }

  return selected.sort((a, b) => a - b);
}

/**
 * Given a total prize pool and jackpot rollover from prior months,
 * returns the pool amount for each tier.
 */
export function calculatePrizePools(totalPool: number, jackpotRollover: number) {
  return {
    fiveMatch: totalPool * PRIZE_DISTRIBUTION[5] + jackpotRollover,
    fourMatch: totalPool * PRIZE_DISTRIBUTION[4],
    threeMatch: totalPool * PRIZE_DISTRIBUTION[3],
  };
}

/**
 * Determines match count between a user's 5 scores and the 5 winning numbers.
 * Scores don't need to be in order — just the count of overlapping values.
 */
export function getMatchCount(userScores: number[], winningNumbers: number[]): number {
  const winSet = new Set(winningNumbers);
  return userScores.filter((s) => winSet.has(s)).length;
}
