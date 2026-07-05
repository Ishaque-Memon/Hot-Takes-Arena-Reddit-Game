import { useCallback, useEffect, useState } from 'react';
import type { CommGuessResponse, CommRoundStateResponse } from '../../shared/api';

type CommGameState = Omit<CommRoundStateResponse, 'type'> & {
  loading: boolean;
  error: string | null;
  submitting: boolean;
  reported: boolean;
};

const makeDefault = (roundId: string): CommGameState => ({
  roundId,
  topic: '',
  statements: ['', '', '', ''],
  author: '',
  playCount: 0,
  fooledCount: 0,
  userGuess: null,
  username: '',
  loading: true,
  error: null,
  submitting: false,
  reported: false,
});

export const useCommGame = (roundId: string) => {
  const [state, setState] = useState<CommGameState>(() => makeDefault(roundId));

  const fetchState = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await fetch(`/api/rounds/${roundId}/state`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: CommRoundStateResponse = await res.json();
      setState((prev) => ({ ...prev, ...data, loading: false, error: null }));
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to load',
      }));
    }
  }, [roundId]);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  const submitGuess = useCallback(async (guessIndex: number) => {
    setState((prev) => ({ ...prev, userGuess: guessIndex, submitting: true }));
    try {
      const res = await fetch(`/api/rounds/${roundId}/guess`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guessIndex }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: CommGuessResponse = await res.json();
      setState((prev) => ({
        ...prev,
        submitting: false,
        userGuess: data.userGuess,
        fakeIndex: data.fakeIndex,
        explainer: data.explainer,
        wasCorrect: data.wasCorrect,
        distribution: data.distribution,
        playCount: data.playCount,
        fooledCount: data.fooledCount,
      }));
    } catch (err) {
      setState((prev) => ({
        ...prev,
        submitting: false,
        userGuess: null,
        error: err instanceof Error ? err.message : 'Failed to submit',
      }));
    }
  }, [roundId]);

  const report = useCallback(async () => {
    try {
      const res = await fetch(`/api/rounds/${roundId}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setState((prev) => ({ ...prev, reported: true }));
    } catch {
      // non-critical
    }
  }, [roundId]);

  return { ...state, submitGuess, report };
};
