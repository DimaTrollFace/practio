import { useOpen } from '@/shared/ui';
import { MobileBar } from './bar';
import { NavigationDrawer } from './drawer';

export function MobileNavigation() {
  const { isOpen, onOpen, onClose } = useOpen();

  return (
    <>
      <MobileBar onOpen={onOpen} />
      <NavigationDrawer open={isOpen} onClose={onClose} />
    </>
  );
}
