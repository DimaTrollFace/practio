import { useDndMonitor } from '@dnd-kit/core';
import {
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from 'react';

const DragStateContext = createContext<boolean | null>(null);

/**
 * Whether an event is being dragged. `useDndContext` changes on every
 * collision while a drag moves, so cells that only need this flag read it
 * here and re-render when a drag starts and ends, not on every step.
 * Must sit inside `DndContext`.
 */
export function DragStateProvider({ children }: { children: ReactNode }) {
  const [isDragging, setIsDragging] = useState(false);

  const monitor = useMemo(() => {
    const stop = () => {
      setIsDragging(false);
    };

    return {
      onDragStart: () => {
        setIsDragging(true);
      },
      onDragEnd: stop,
      onDragCancel: stop,
    };
  }, []);
  useDndMonitor(monitor);

  return (
    <DragStateContext.Provider value={isDragging}>
      {children}
    </DragStateContext.Provider>
  );
}

/** True while an event in the surrounding `Calendar` is being dragged. */
export function useCalendarIsDragging(): boolean {
  const isDragging = useContext(DragStateContext);
  if (isDragging === null) {
    throw new Error('useCalendarIsDragging must be used inside a Calendar');
  }

  return isDragging;
}
