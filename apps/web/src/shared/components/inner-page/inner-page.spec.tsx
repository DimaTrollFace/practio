import { render, screen, within } from '@testing-library/react';
import { useId } from 'react';
import { describe, expect, it } from 'vitest';
import { HeaderSlotOutlet } from '@/shared/components/header-slot';
import { InnerPage } from './inner-page';
import { InnerPageFooter } from './inner-page-footer';

// A form deep in the page that puts its submit button into the footer.
function FormWithFooter() {
  const formId = useId();

  return (
    <form id={formId} data-testid="form">
      <input data-testid="field" />
      <InnerPageFooter>
        <button type="submit" form={formId} data-testid="submit">
          Save
        </button>
      </InnerPageFooter>
    </form>
  );
}

describe('InnerPage', () => {
  it('renders the header, the pinned top and the body', () => {
    render(
      <>
        <HeaderSlotOutlet />
        <InnerPage
          header={<h1 data-testid="title">Title</h1>}
          top={<nav data-testid="top" />}
        >
          <p data-testid="body" />
        </InnerPage>
      </>,
    );

    expect(
      within(document.getElementById('header-slot') as HTMLElement).getByTestId(
        'title',
      ),
    ).toBeTruthy();
    expect(screen.getByTestId('top')).toBeTruthy();
    expect(screen.getByTestId('body')).toBeTruthy();
  });

  it('moves footer content from deep inside the page into the footer', () => {
    render(
      <InnerPage>
        <FormWithFooter />
      </InnerPage>,
    );

    const footer = screen.getByTestId('inner-page-footer');
    expect(within(footer).getByTestId('submit')).toBeTruthy();
    expect(
      within(screen.getByTestId('form')).queryByTestId('submit'),
    ).toBeNull();
  });

  it('renders footer content nowhere outside an InnerPage', () => {
    render(
      <InnerPageFooter>
        <span data-testid="orphan" />
      </InnerPageFooter>,
    );

    expect(screen.queryByTestId('orphan')).toBeNull();
  });
});
