import { useCallback, useState } from 'react';

const MAX_HISTORY = 30;

/**
 * Manages canvas elements state with a pure StrictMode-safe Undo/Redo stack.
 */
export function useCanvasHistory(initialElements = []) {
  const [history, setHistory] = useState({
    past: [],
    present: initialElements,
    future: [],
  });

  const commitElements = useCallback((updater) => {
    setHistory((prev) => {
      const next = typeof updater === 'function' ? updater(prev.present) : updater;
      return {
        past: [...prev.past.slice(-(MAX_HISTORY - 1)), prev.present],
        present: next,
        future: [],
      };
    });
  }, []);

  const undo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: [prev.present, ...prev.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[0];
      return {
        past: [...prev.past, prev.present],
        present: next,
        future: prev.future.slice(1),
      };
    });
  }, []);

  const resetHistory = useCallback((nextElements = []) => {
    setHistory({
      past: [],
      present: nextElements,
      future: [],
    });
  }, []);

  return {
    elements: history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    commitElements,
    undo,
    redo,
    resetHistory,
  };
}
