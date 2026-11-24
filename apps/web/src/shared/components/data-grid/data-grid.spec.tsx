import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DataGridSegment } from './data-grid-segment';

describe('DataGridSegment', () => {
  it('marks only fill segments', () => {
    render(
      <>
        <DataGridSegment data-testid="plain" />
        <DataGridSegment data-testid="fill" isFilling />
      </>,
    );

    expect(screen.getByTestId('plain').hasAttribute('data-fill')).toBe(false);
    expect(screen.getByTestId('fill').getAttribute('data-fill')).toBe('true');
  });
});
