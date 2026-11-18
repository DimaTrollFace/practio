import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useId } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { HeaderSlotOutlet } from '../header-slot';
import { InnerPage } from './inner-page';
import { InnerPageFooter } from './inner-page-footer';

// A form deep in the page that puts its submit button into the footer.
function FormWithFooter({ onSubmit }: { onSubmit: () => void }) {
  const formId = useId();

  return (
    <form
      id={formId}
      data-testid="form"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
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
        <FormWithFooter onSubmit={vi.fn()} />
      </InnerPage>,
    );

    const footer = screen.getByTestId('inner-page-footer');
    expect(within(footer).getByTestId('submit')).toBeTruthy();
    expect(
      within(screen.getByTestId('form')).queryByTestId('submit'),
    ).toBeNull();
  });

  it('leaves the footer empty when nothing renders into it', () => {
    render(
      <InnerPage>
        <p />
      </InnerPage>,
    );

    // Empty, so the `:empty` rule hides the bar.
    expect(screen.getByTestId('inner-page-footer').childElementCount).toBe(0);
  });

  it('submits the form from the footer button', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <InnerPage>
        <FormWithFooter onSubmit={onSubmit} />
      </InnerPage>,
    );

    await user.click(screen.getByTestId('submit'));

    expect(onSubmit).toHaveBeenCalledTimes(1);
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
