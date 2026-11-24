import type { ClientRect, Collision, CollisionDetection } from '@dnd-kit/core';

const checkIsInside = (rect: ClientRect, x: number, y: number): boolean => {
  const isInsideX = x >= rect.left && x < rect.right;
  const isInsideY = y >= rect.top && y < rect.bottom;

  return isInsideX && isInsideY;
};

/**
 * Picks the column under the dragged event's horizontal centre and, in the
 * collision's `data.row`, the row under its top edge plus half a row. The start
 * snaps to the nearest row whichever way the event moves; dnd-kit's default
 * (largest overlap) favoured rows the event fully covers, so a tall event
 * dragged 1px down jumped a whole row.
 *
 * Columns, not cells, are the drop targets: dnd-kit re-renders every droppable
 * whenever the target changes, and a column count is far below a cell count.
 */
export const createColumnCollisionDetection =
  (rowHeight: number): CollisionDetection =>
  ({ collisionRect, droppableRects, droppableContainers }) => {
    const x = collisionRect.left + collisionRect.width / 2;
    const y = collisionRect.top + rowHeight / 2;

    for (const container of droppableContainers) {
      const rect = droppableRects.get(container.id);
      if (!rect) continue;
      if (!checkIsInside(rect, x, y)) continue;

      const row = Math.floor((y - rect.top) / rowHeight);

      return [
        { id: container.id, data: { droppableContainer: container, row } },
      ];
    }

    return [];
  };

/** The row `createColumnCollisionDetection` picked, or null when nothing is under the event. */
export const getCollisionRow = (
  collisions: Collision[] | null,
): number | null => {
  const row: unknown = collisions?.[0]?.data?.row;

  return typeof row === 'number' ? row : null;
};
