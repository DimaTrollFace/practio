import { useState } from 'react';
import { MobileBar } from './bar';
import { NavigationDrawer } from './drawer';

export function MobileNavigation() {
  const [open, setOpen] = useState(false);

  const close = () => {
    setOpen(false);
  };

  return (
    <>
      <MobileBar onOpen={() => setOpen(true)} />
      <NavigationDrawer open={open} onClose={close} />
    </>
  );
}
