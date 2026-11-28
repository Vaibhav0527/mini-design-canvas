import { useCallback, useState } from 'react';

const MAX_HISTORY = 30;

/**
 * Manages canvas elements state with an Undo/Redo stack.
 */
export function useCanvasHistory(initialElements = []) {
  const [elements, setElements] = useState(initialElements);
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);

  const commitElements = useCallback((updater) => {
    setElements((current) => {
      const next = typeof updater === 'function' ? updater(current) : updater;
      setPast((prevPast) => [...prevPast.slice(-(MAX_HISTORY - 1)), current]);
      setFuture([]);
      return next;
    });
  }, []);

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setElements((current) => {
        setFuture((prevFuture) => [current, ...prevFuture]);
        return previous;
      });
      return prevPast.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setElements((current) => {
        setPast((prevPast) => [...prevPast, current]);
        return next;
      });
      return prevFuture.slice(1);
    });
  }, []);

  const resetHistory = useCallback((nextElements = []) => {
    setElements(nextElements);
    setPast([]);
    setFuture([]);
  }, []);

  return {
    elements,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    commitElements,
    undo,
    redo,
    resetHistory,
  };
}
