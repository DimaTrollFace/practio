import type { ClientRect, DroppableContainer } from '@dnd-kit/core';
import { describe, expect, it } from 'vitest';
import { createCellCollisionDetection } from './collision';

const ROW = 100;
const COLUMN = 200;

const rect = ({ top, left }: { top: number; left: number }): ClientRect => ({
  top,
  left,
  width: COLUMN,
  height: ROW,
  right: left + COLUMN,
  bottom: top + ROW,
});

// Two columns of five rows; ids are `column-row`.
const cells = [0, 1].flatMap((column) =>
  [0, 1, 2, 3, 4].map((row) => ({
    id: `${column}-${row}`,
    rect: rect({ top: row * ROW, left: column * COLUMN }),
  })),
);

const detect = (dragged: { top: number; left: number; rows: number }) =>
  createCellCollisionDetection(ROW)({
    active: {} as never,
    pointerCoordinates: null,
    collisionRect: {
      ...rect(dragged),
      height: dragged.rows * ROW,
      bottom: dragged.top + dragged.rows * ROW,
    },
    droppableRects: new Map(cells.map(({ id, rect }) => [id, rect])),
    droppableContainers: cells.map(({ id }) => ({ id }) as DroppableContainer),
  }).map(({ id }) => id);

describe('createCellCollisionDetection', () => {
  it('keeps a tall event in its row after a small move down', () => {
    expect(detect({ top: ROW + 1, left: 0, rows: 3 })).toEqual(['0-1']);
  });

  it('snaps to the nearest row in both directions', () => {
    expect(detect({ top: ROW + 49, left: 0, rows: 3 })).toEqual(['0-1']);
    expect(detect({ top: ROW + 50, left: 0, rows: 3 })).toEqual(['0-2']);
    expect(detect({ top: ROW - 49, left: 0, rows: 3 })).toEqual(['0-1']);
    expect(detect({ top: ROW - 51, left: 0, rows: 3 })).toEqual(['0-0']);
  });

  it('picks the column under the event centre', () => {
    expect(detect({ top: 0, left: COLUMN / 2 - 1, rows: 1 })).toEqual(['0-0']);
    expect(detect({ top: 0, left: COLUMN / 2, rows: 1 })).toEqual(['1-0']);
  });

  it('finds nothing outside the grid', () => {
    expect(detect({ top: 5 * ROW, left: 0, rows: 1 })).toEqual([]);
  });
});
