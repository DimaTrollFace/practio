import { groupBy, sortBy } from 'lodash';
import type { CalendarEvent } from './calendar-types';

/** Where an event sits across its column: lane `index` of `count` equal lanes. */
export interface EventLane {
  index: number;
  count: number;
}

/** An event that overlaps nothing takes the whole column. */
export const SINGLE_LANE: EventLane = { index: 0, count: 1 };

interface LaneAssignment {
  /** The lane of each event, by event id. */
  lanes: Map<string, number>;
  count: number;
}

/**
 * Puts each event in the first lane that is free when it starts. `events`
 * must be sorted by start.
 */
const assignLanes = <E>(events: CalendarEvent<E>[]): LaneAssignment => {
  const lanes = new Map<string, number>();
  const laneEnds: number[] = [];

  events.forEach((event) => {
    const freeLane = laneEnds.findIndex((end) => end <= event.start);
    const isNewLane = freeLane === -1;
    const lane = isNewLane ? laneEnds.length : freeLane;

    laneEnds[lane] = event.end;
    lanes.set(event.id, lane);
  });

  return { lanes, count: laneEnds.length };
};

/**
 * Splits sorted events into clusters: runs of events joined by overlaps. Each
 * cluster shares one lane count, so its events line up.
 */
const findClusters = <E>(events: CalendarEvent<E>[]): CalendarEvent<E>[][] => {
  const clusters: CalendarEvent<E>[][] = [];
  let clusterEnd = -Infinity;

  events.forEach((event) => {
    const cluster = clusters.at(-1);
    const isOverlapping = event.start < clusterEnd;
    const isJoiningCluster = cluster !== undefined && isOverlapping;

    if (isJoiningCluster) {
      cluster.push(event);
      clusterEnd = Math.max(clusterEnd, event.end);
      return;
    }

    clusters.push([event]);
    clusterEnd = event.end;
  });

  return clusters;
};

interface LayoutClusterOptions<E> {
  cluster: CalendarEvent<E>[];
  result: Map<string, EventLane>;
}

/**
 * Events that hold their time come first. Those that free it start after them
 * and never take lane 0, so a time that only they cover keeps room to pick it.
 */
const layoutCluster = <E>({ cluster, result }: LayoutClusterOptions<E>) => {
  const holding = cluster.filter((event) => !event.isTimeFree);
  const yielding = cluster.filter((event) => event.isTimeFree);
  const holdingLanes = assignLanes(holding);
  const yieldingLanes = assignLanes(yielding);
  const firstYieldingLane = Math.max(1, holdingLanes.count);
  const isAnyYielding = yielding.length > 0;
  const count = isAnyYielding
    ? firstYieldingLane + yieldingLanes.count
    : holdingLanes.count;

  holdingLanes.lanes.forEach((index, id) => {
    result.set(id, { index, count });
  });
  yieldingLanes.lanes.forEach((lane, id) => {
    const index = firstYieldingLane + lane;

    result.set(id, { index, count });
  });
};

/**
 * The lane of every event, by id. Overlapping events in a column sit side by
 * side instead of on top of each other. Events are placed by time of day, so
 * the overlap ignores their date, as the grid does.
 */
export const layoutEvents = <E>(
  events: CalendarEvent<E>[],
): Map<string, EventLane> => {
  const result = new Map<string, EventLane>();
  const byResource = groupBy(events, (event) => event.resourceId);

  Object.values(byResource).forEach((columnEvents) => {
    // Longer events first among equal starts, so they get the outer lanes.
    const sorted = sortBy(columnEvents, [
      (event) => event.start,
      (event) => -event.end,
    ]);

    findClusters(sorted).forEach((cluster) => {
      layoutCluster({ cluster, result });
    });
  });

  return result;
};
