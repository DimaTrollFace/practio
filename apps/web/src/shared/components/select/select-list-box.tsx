import {
  NativeScroll,
  type NativeScrollProps,
} from '@/shared/components/native-scroll';

type SelectListBoxProps = NativeScrollProps & {
  /** Passed by MUI to every slot; must not reach the DOM. */
  ownerState?: unknown;
};

/** Autocomplete listbox slot that uses the app's always-visible scrollbar. */
export const SelectListBox = ({
  ownerState: _ownerState,
  ...props
}: SelectListBoxProps) => <NativeScroll mode="all" {...props} />;
