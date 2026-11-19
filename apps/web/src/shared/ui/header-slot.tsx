import {
  useLayoutEffect,
  useState,
  type ComponentProps,
  type PropsWithChildren,
} from 'react';
import { createPortal } from 'react-dom';

const HEADER_SLOT_MOUNT_EVENT = 'header-slot:mount';

/** `main` holds the title and desktop actions; `actions` is the row under the mobile bar. */
export type HeaderSlotName = 'main' | 'actions';

function slotId(name: HeaderSlotName) {
  return name === 'main' ? 'header-slot' : `header-slot-${name}`;
}

export type HeaderSlotOutletProps = Omit<
  ComponentProps<'div'>,
  'id' | 'children'
> & {
  name?: HeaderSlotName;
};

/** Marks where in the layout header the page content is rendered. */
export function HeaderSlotOutlet({
  name = 'main',
  ...props
}: HeaderSlotOutletProps) {
  // A layout can swap headers (e.g. desktop/mobile). Announce the new node so
  // mounted content moves into it instead of staying in the detached one.
  useLayoutEffect(() => {
    window.dispatchEvent(new Event(HEADER_SLOT_MOUNT_EVENT));
  }, []);

  return <div {...props} id={slotId(name)} />;
}

export type HeaderSlotContentProps = PropsWithChildren<{
  name?: HeaderSlotName;
}>;

/** Renders its children into a layout header slot via a portal. */
export function HeaderSlotContent({
  name = 'main',
  children,
}: HeaderSlotContentProps) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const sync = () => setSlot(document.getElementById(slotId(name)));

    sync();
    window.addEventListener(HEADER_SLOT_MOUNT_EVENT, sync);

    return () => window.removeEventListener(HEADER_SLOT_MOUNT_EVENT, sync);
  }, [name]);

  return slot ? createPortal(children, slot) : null;
}
