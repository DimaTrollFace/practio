import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { TemplateDate } from './template-date';
import { TemplateEmail } from './template-email';
import { toAvatarColor, toInitials } from './template-user';

describe('toInitials', () => {
  it('takes the first and last word of the name', () => {
    expect(toInitials('ada king lovelace')).toBe('AL');
  });

  it('takes one letter from a one-word name', () => {
    expect(toInitials('Ada')).toBe('A');
  });
});

describe('toAvatarColor', () => {
  it('gives the same name the same colour', () => {
    expect(toAvatarColor('Ada Lovelace')).toBe(toAvatarColor(' ada lovelace '));
  });

  it('gives different names different colours', () => {
    expect(toAvatarColor('Ada Lovelace')).not.toBe(
      toAvatarColor('Grace Hopper'),
    );
  });
});

describe('TemplateEmail', () => {
  it('links to the mail app', () => {
    renderWithProviders(<TemplateEmail value="ada@practio.dev" />);

    expect(screen.getByRole('link').getAttribute('href')).toBe(
      'mailto:ada@practio.dev',
    );
  });
});

describe('TemplateDate', () => {
  it('formats with the given pattern and keeps the machine-readable date', () => {
    const { container } = renderWithProviders(
      <TemplateDate value="2024-03-05T10:00:00.000Z" pattern="YYYY-MM-DD" />,
    );
    const time = container.querySelector('time');

    expect(time?.textContent).toBe('2024-03-05');
    expect(time?.getAttribute('dateTime')).toBe('2024-03-05T10:00:00.000Z');
  });
});
