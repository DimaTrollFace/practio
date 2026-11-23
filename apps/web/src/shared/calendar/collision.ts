import type { ClientRect, CollisionDetection } from '@dnd-kit/core';

const contains = (rect: ClientRect, x: number, y: number): boolean =>
  x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom;

/**
 * Picks the cell under the dragged event's top edge plus half a row, at its
 * horizontal centre. The start snaps to the nearest row whichever way the event
 * moves; dnd-kit's default (largest overlap) favours cells the event fully
 * covers, so a tall event dragged 1px down jumped a whole row.
 */
export const createCellCollisionDetection =
  (rowHeight: number): CollisionDetection =>
  ({ collisionRect, droppableRects, droppableContainers }) => {
    const x = collisionRect.left + collisionRect.width / 2;
    const y = collisionRect.top + rowHeight / 2;

    for (const container of droppableContainers) {
      const rect = droppableRects.get(container.id);

      if (rect && contains(rect, x, y)) {
        return [{ id: container.id, data: { droppableContainer: container } }];
      }
    }

    return [];
  };
