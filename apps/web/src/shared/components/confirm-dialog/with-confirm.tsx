import {
  type ComponentPropsWithRef,
  type ComponentType,
  type ElementType,
  type MouseEvent,
  createElement,
  useRef,
} from 'react';
import { useOpen } from '@/shared/hooks/use-open';
import { DialogConfirm, type DialogConfirmProps } from './confirm-dialog';

type ClickHandler = (event: MouseEvent<HTMLElement>) => unknown;

/**
 * The dialog's props, minus what the HOC drives. `children` is the message.
 * `isLoading` comes from the caller, e.g. a mutation's pending flag.
 */
export type ConfirmOptions = Omit<DialogConfirmProps, 'onAgree' | 'onDecline'>;

export type WithConfirmProps<P> = P & {
  /** Ask before `onClick` runs. Falsy: the click goes straight through. */
  confirm?: ConfirmOptions | false;
};

/**
 * Wraps a clickable component so its `onClick` runs only after the user
 * confirms. Create the wrapped component once, at module scope.
 */
export function withConfirm<C extends ElementType>(
  Component: C,
): ComponentType<WithConfirmProps<ComponentPropsWithRef<C>>> {
  type P = ComponentPropsWithRef<C>;

  function WithConfirm({ confirm, ...props }: WithConfirmProps<P>) {
    const { onClick } = props as { onClick?: ClickHandler };
    const { isOpen, onOpen, onClose } = useOpen();
    const clickEvent = useRef<MouseEvent<HTMLElement> | null>(null);

    const handleClick = (event: MouseEvent<HTMLElement>) => {
      if (!confirm) {
        onClick?.(event);
        return;
      }

      // The click is answered by the dialog, not by a row or card around it.
      event.stopPropagation();
      clickEvent.current = event;
      onOpen();
    };

    const handleAgree = () => {
      const event = clickEvent.current;
      if (event) {
        onClick?.(event);
      }
      onClose();
    };

    // TS can't see that a generic P with onClick replaced is still P.
    const componentProps = { ...props, onClick: handleClick } as P;

    const openConfirm = isOpen ? confirm : undefined;

    return (
      <>
        {createElement(Component, componentProps)}
        {openConfirm && (
          <DialogConfirm
            {...openConfirm}
            onAgree={handleAgree}
            onDecline={onClose}
          />
        )}
      </>
    );
  }

  WithConfirm.displayName = `withConfirm(${displayNameOf(Component)})`;

  return WithConfirm;
}

function displayNameOf(component: ElementType): string {
  if (typeof component === 'string') return component;

  return component.displayName ?? component.name ?? 'Component';
}
