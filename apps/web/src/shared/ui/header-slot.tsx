import {
  useLayoutEffect,
  useState,
  type ComponentProps,
  type PropsWithChildren,
} from 'react';
import { createPortal } from 'react-dom';

const HEADER_SLOT_ID = 'header-slot';
const HEADER_SLOT_MOUNT_EVENT = 'header-slot:mount';

function findSlot() {
  return document.getElementById(HEADER_SLOT_ID);
}

export type HeaderSlotOutletProps = Omit<
  ComponentProps<'div'>,
  'id' | 'children'
>;

/** Marks where in the layout header the page content is rendered. */
export function HeaderSlotOutlet(props: HeaderSlotOutletProps) {
  // A layout can swap headers (e.g. desktop/mobile). Announce the new node so
  // mounted content moves into it instead of staying in the detached one.
  useLayoutEffect(() => {
    window.dispatchEvent(new Event(HEADER_SLOT_MOUNT_EVENT));
  }, []);

  return <div {...props} id={HEADER_SLOT_ID} />;
}

/** Renders its children into the layout header via a portal. */
export function HeaderSlotContent({ children }: PropsWithChildren) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const sync = () => setSlot(findSlot());

    sync();
    window.addEventListener(HEADER_SLOT_MOUNT_EVENT, sync);

    return () => window.removeEventListener(HEADER_SLOT_MOUNT_EVENT, sync);
  }, []);

  return slot ? createPortal(children, slot) : null;
}
