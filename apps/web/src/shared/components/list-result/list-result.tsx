import clsx from 'clsx';
import type { ReactNode } from 'react';
import { Loading } from '@/shared/components/loading';
import { mergeSx } from '@/shared/utils/merge-sx';
import {
  NativeScroll,
  NativeScrollProps,
} from '@/shared/components/native-scroll';
import { ListResultEmpty } from './list-result-empty';
import { ListResultError } from './list-result-error';
import styles from './list-result.module.scss';

export type ListResultProps = NativeScrollProps & {
  isEmpty?: boolean;
  emptySlot?: ReactNode;
  isLoading?: boolean;
  loadingSlot?: ReactNode;
  /** The last load failed: shows `errorSlot` instead of the rows. */
  isError?: boolean;
  /** Passed to the default error slot's Retry button. */
  onRetry?: () => void;
  errorSlot?: ReactNode;
};

export const ListResult = ({
  children,
  className,
  sx,
  isEmpty = false,
  emptySlot = <ListResultEmpty />,
  isLoading = false,
  loadingSlot = <Loading />,
  isError = false,
  onRetry,
  errorSlot = <ListResultError onRetry={onRetry} />,
  ...rest
}: ListResultProps) => {
  // A retry in flight shows the loader over the last rows, not the error.
  const isErrorShown = isError && !isLoading;

  return (
    <NativeScroll
      mode="all"
      {...rest}
      className={clsx(styles.root, className)}
      sx={mergeSx({ height: 'auto' }, sx)}
    >
      {isErrorShown ? (
        errorSlot
      ) : (
        <>
          {children}
          {isEmpty && emptySlot}
          {isLoading && loadingSlot}
        </>
      )}
    </NativeScroll>
  );
};
