import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DataGridContainer } from './data-grid-container';
import { DataGridSegment } from './data-grid-segment';

describe('DataGridContainer', () => {
  it('renders segments in order', () => {
    render(
      <DataGridContainer data-testid="container">
        <DataGridSegment>filters</DataGridSegment>
        <DataGridSegment fill>view</DataGridSegment>
        <DataGridSegment>pagination</DataGridSegment>
      </DataGridContainer>,
    );

    const segments = Array.from(screen.getByTestId('container').children);

    expect(segments.map((s) => s.textContent)).toEqual([
      'filters',
      'view',
      'pagination',
    ]);
  });

  it('keeps its own class next to a caller class', () => {
    render(<DataGridContainer data-testid="container" className="custom" />);

    const container = screen.getByTestId('container');

    expect(container.classList).toContain('custom');
    expect(container.className).toMatch(/root/);
  });
});

describe('DataGridSegment', () => {
  it('marks only fill segments', () => {
    render(
      <>
        <DataGridSegment data-testid="plain" />
        <DataGridSegment data-testid="fill" fill />
      </>,
    );

    expect(screen.getByTestId('plain').hasAttribute('data-fill')).toBe(false);
    expect(screen.getByTestId('fill').getAttribute('data-fill')).toBe('true');
  });

  it('keeps its own class next to a caller class', () => {
    render(<DataGridSegment data-testid="segment" className="custom" />);

    const segment = screen.getByTestId('segment');

    expect(segment.classList).toContain('custom');
    expect(segment.className).toMatch(/root/);
  });
});
