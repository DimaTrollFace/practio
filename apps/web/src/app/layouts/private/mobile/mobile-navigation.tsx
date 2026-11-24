import { useOpen } from '@/shared/hooks/use-open';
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
