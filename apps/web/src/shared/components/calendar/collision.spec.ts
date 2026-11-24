import type { ClientRect, DroppableContainer } from '@dnd-kit/core';
import { describe, expect, it } from 'vitest';
import { createColumnCollisionDetection, getCollisionRow } from './collision';

const ROW = 100;
const ROWS = 5;
const COLUMN = 200;

const rect = ({
  top,
  left,
  height,
}: {
  top: number;
  left: number;
  height: number;
}): ClientRect => ({
  top,
  left,
  width: COLUMN,
  height,
  right: left + COLUMN,
  bottom: top + height,
});

// Two columns of five rows.
const columns = [0, 1].map((column) => ({
  id: `column-${column}`,
  rect: rect({ top: 0, left: column * COLUMN, height: ROWS * ROW }),
}));

const detect = (dragged: { top: number; left: number; rows: number }) => {
  const collisions = createColumnCollisionDetection(ROW)({
    active: {} as never,
    pointerCoordinates: null,
    collisionRect: rect({ ...dragged, height: dragged.rows * ROW }),
    droppableRects: new Map(columns.map(({ id, rect }) => [id, rect])),
    droppableContainers: columns.map(
      ({ id }) => ({ id }) as DroppableContainer,
    ),
  });

  return collisions.map(({ id }) => `${id}/${getCollisionRow(collisions)}`);
};

describe('createColumnCollisionDetection', () => {
  it('keeps a tall event in its row after a small move down', () => {
    expect(detect({ top: ROW + 1, left: 0, rows: 3 })).toEqual(['column-0/1']);
  });

  it('snaps to the nearest row in both directions', () => {
    expect(detect({ top: ROW + 49, left: 0, rows: 3 })).toEqual(['column-0/1']);
    expect(detect({ top: ROW + 50, left: 0, rows: 3 })).toEqual(['column-0/2']);
    expect(detect({ top: ROW - 49, left: 0, rows: 3 })).toEqual(['column-0/1']);
    expect(detect({ top: ROW - 51, left: 0, rows: 3 })).toEqual(['column-0/0']);
  });

  it('picks the column under the event centre', () => {
    expect(detect({ top: 0, left: COLUMN / 2 - 1, rows: 1 })).toEqual([
      'column-0/0',
    ]);
    expect(detect({ top: 0, left: COLUMN / 2, rows: 1 })).toEqual([
      'column-1/0',
    ]);
  });

  it('finds nothing outside the grid', () => {
    expect(detect({ top: ROWS * ROW, left: 0, rows: 1 })).toEqual([]);
  });
});

describe('getCollisionRow', () => {
  it('is null without a collision', () => {
    expect(getCollisionRow(null)).toBeNull();
    expect(getCollisionRow([])).toBeNull();
  });
});
