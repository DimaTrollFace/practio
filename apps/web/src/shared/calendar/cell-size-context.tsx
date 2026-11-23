import {
  createContext,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  useContext,
  useMemo,
  useState,
} from 'react';

interface CellSizeContextValue {
  /** Width of one resource column in pixels; 0 until the header is measured. */
  cellWidth: number;
  setCellWidth: Dispatch<SetStateAction<number>>;
}

const CellSizeContext = createContext<CellSizeContextValue | null>(null);

/** Holds the measured column width; it changes with the calendar's width, apart from the props. */
export function CellSizeProvider({ children }: { children: ReactNode }) {
  const [cellWidth, setCellWidth] = useState(0);
  const value = useMemo(() => ({ cellWidth, setCellWidth }), [cellWidth]);

  return (
    <CellSizeContext.Provider value={value}>
      {children}
    </CellSizeContext.Provider>
  );
}

/** @throws Error outside `CellSizeProvider`. */
export function useCellSize(): CellSizeContextValue {
  const context = useContext(CellSizeContext);

  if (!context) {
    throw new Error('useCellSize must be used within a CellSizeProvider');
  }

  return context;
}
