import { isEqual } from 'lodash';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useCalendar } from '../calendar-context';
import {
  type CalendarEvent,
  type CalendarInterval,
  type CalendarRect,
  type CalendarResizeEndProps,
  type CalendarResource,
  ResizeDirection,
} from '../calendar-types';
import { CALENDAR_CONSTANTS } from '../constants';
import { rectToInterval, resizeRect } from './resize-math';
import { useAutoScrollMouse } from './use-auto-scroll-mouse';

export interface ResizeStart<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  event: CalendarEvent<E>;
  resource: CalendarResource<R, W>;
  direction: ResizeDirection;
  /** The event's box in the grid. */
  rect: CalendarRect;
  /** The event's element; the pointer is measured against its edges. */
  element: HTMLElement;
}

interface ResizeActionsValue<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  startResize: (start: ResizeStart<E, R, W>) => void;
  isResizing: boolean;
}

/** The live resize; changes on every pointer step, so only the overlay reads it. */
interface ResizeStateValue {
  /** The resized times, while resizing. */
  interval: CalendarInterval | null;
  /** The resized box, while resizing. */
  overlayRect: CalendarRect | null;
  isValid: boolean;
}

const ResizeActionsContext = createContext<ResizeActionsValue | null>(null);
const ResizeStateContext = createContext<ResizeStateValue | null>(null);

export interface ResizeProviderProps<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  children: ReactNode;
  onResizeEnd?: (props: CalendarResizeEndProps<E, R, W>) => void;
}

/** Runs event resizing: tracks the pointer from `startResize` until it is released. */
export function ResizeProvider<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
>({ children, onResizeEnd }: ResizeProviderProps<E, R, W>) {
  const { config, validators } = useCalendar<E, R, W>();
  const { step, intervalHeight, intervals } = config;
  const { checkIsResizeAllowed } = validators;

  const [session, setSession] = useState<ResizeStart<E, R, W> | null>(null);
  const [overlayRect, setOverlayRect] = useState<CalendarRect | null>(null);
  const isResizing = session !== null;
  /** The pointer's last `clientY`; kept so a scroll can re-measure without a move. */
  const pointerYRef = useRef<number | null>(null);

  useAutoScrollMouse({
    isActive: isResizing,
    element: session?.element ?? null,
    isXScrollEnabled: false,
    isYScrollEnabled: true,
  });

  const startResize = useCallback((start: ResizeStart<E, R, W>) => {
    setSession(start);
    setOverlayRect(start.rect);
  }, []);

  const interval = useMemo(() => {
    if (!session || !overlayRect) return null;

    return rectToInterval({
      rect: overlayRect,
      initialRect: session.rect,
      initialInterval: session.event,
      step,
      intervalHeight,
    });
  }, [session, overlayRect, step, intervalHeight]);

  const isValid = useMemo(() => {
    if (!session || !interval) return false;

    return checkIsResizeAllowed({
      event: session.event,
      resource: session.resource,
      toInterval: interval,
      toResource: session.resource,
    });
  }, [session, interval, checkIsResizeAllowed]);

  // Measures against the event's current screen box, so it is right after the
  // container scrolls too (auto-scroll moves the event under a still pointer).
  const updateOverlay = useEffectEvent(() => {
    const pointerY = pointerYRef.current;
    if (!session || pointerY === null) return;

    const edges = session.element.getBoundingClientRect();
    const isTopEdge = session.direction === ResizeDirection.Top;
    const pointerDistance = isTopEdge
      ? edges.top - pointerY
      : pointerY - edges.bottom;
    const next = resizeRect({
      direction: session.direction,
      initialRect: session.rect,
      pointerDistance,
      intervalHeight,
      gridHeight: intervals.length * intervalHeight,
      minHeight: CALENDAR_CONSTANTS.MIN_EVENT_DURATION_STEPS * intervalHeight,
    });

    setOverlayRect((prev) => (isEqual(prev, next) ? prev : next));
  });

  /** Ends the resize without reporting it. */
  const cancelResize = useEffectEvent(() => {
    setSession(null);
    setOverlayRect(null);
  });

  const onPointerUp = useEffectEvent(() => {
    cancelResize();

    if (!session || !interval) return;
    if (!isValid) return;

    onResizeEnd?.({
      event: session.event,
      direction: session.direction,
      interval,
      resource: session.resource,
    });
  });

  useEffect(() => {
    if (!isResizing) return;

    const handleMove = (e: PointerEvent) => {
      pointerYRef.current = e.clientY;
      updateOverlay();
    };
    const handleScroll = () => updateOverlay();
    const handleUp = () => onPointerUp();
    // The browser took the pointer (touch scroll, system gesture) or the window
    // lost focus mid-resize: no pointerup will come, so don't wait for one.
    const handleCancel = () => cancelResize();
    // Scroll events don't bubble; capturing on the document sees every scroller.
    const scrollOptions = { capture: true, passive: true };

    document.addEventListener('pointermove', handleMove);
    document.addEventListener('scroll', handleScroll, scrollOptions);
    document.addEventListener('pointerup', handleUp);
    document.addEventListener('pointercancel', handleCancel);
    window.addEventListener('blur', handleCancel);

    return () => {
      document.removeEventListener('pointermove', handleMove);
      document.removeEventListener('scroll', handleScroll, scrollOptions);
      document.removeEventListener('pointerup', handleUp);
      document.removeEventListener('pointercancel', handleCancel);
      window.removeEventListener('blur', handleCancel);
      pointerYRef.current = null;
    };
    // Effect events are not dependencies; react-hooks 5 doesn't know useEffectEvent yet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isResizing]);

  // Split so events, which only start a resize, don't re-render on every step.
  const actions = useMemo(
    (): ResizeActionsValue<E, R, W> => ({ startResize, isResizing }),
    [startResize, isResizing],
  );
  const state = useMemo(
    (): ResizeStateValue => ({ interval, overlayRect, isValid }),
    [interval, overlayRect, isValid],
  );

  return (
    <ResizeActionsContext.Provider
      value={actions as unknown as ResizeActionsValue}
    >
      <ResizeStateContext.Provider value={state}>
        {children}
      </ResizeStateContext.Provider>
    </ResizeActionsContext.Provider>
  );
}

/** Starts a resize and tells whether one runs. @throws Error outside `ResizeProvider`. */
export function useResizeActions<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
>(): ResizeActionsValue<E, R, W> {
  const context = useContext(ResizeActionsContext);

  if (!context) {
    throw new Error('useResizeActions must be used within a ResizeProvider');
  }

  return context as unknown as ResizeActionsValue<E, R, W>;
}

/** The resize in progress. @throws Error outside `ResizeProvider`. */
export function useResizeState(): ResizeStateValue {
  const context = useContext(ResizeStateContext);

  if (!context) {
    throw new Error('useResizeState must be used within a ResizeProvider');
  }

  return context;
}
