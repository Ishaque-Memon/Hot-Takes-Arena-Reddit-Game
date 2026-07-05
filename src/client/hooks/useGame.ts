import { useCallback, useEffect, useState } from 'react';
import type { GameStateResponse, GuessResponse } from '../../shared/api';

type GameState = Omit<GameStateResponse, 'type'> & {
  loading: boolean;
  error: string | null;
  submitting: boolean;
};

const DEFAULT_STATE: GameState = {
  roundId: '',
  topic: '',
  statements: ['', '', '', ''],
  userGuess: null,
  username: '',
  loading: true,
  error: null,
  submitting: false,
};

export const useGame = () => {
  const [state, setState] = useState<GameState>(DEFAULT_STATE);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/game/state');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: GameStateResponse = await res.json();
      setState((prev) => ({ ...prev, ...data, loading: false, error: null }));
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to load',
      }));
    }
  }, []);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  const submitGuess = useCallback(async (guessIndex: number) => {
    // Optimistic lock — show selected state immediately
    setState((prev) => ({ ...prev, userGuess: guessIndex, submitting: true }));
    try {
      const res = await fetch('/api/game/guess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guessIndex }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: GuessResponse = await res.json();
      setState((prev) => ({
        ...prev,
        submitting: false,
        userGuess: data.userGuess,
        fakeIndex: data.fakeIndex,
        explainer: data.explainer,
        wasCorrect: data.wasCorrect,
        distribution: data.distribution,
        stats: data.stats,
      }));
    } catch (err) {
      setState((prev) => ({
        ...prev,
        submitting: false,
        userGuess: null,
        error: err instanceof Error ? err.message : 'Failed to submit guess',
      }));
    }
  }, []);

  return { ...state, submitGuess, refetch: fetchState };
};
