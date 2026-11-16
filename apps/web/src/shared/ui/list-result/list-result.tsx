import clsx from 'clsx';
import type { ReactNode } from 'react';
import { Loading } from '../loading';
import { mergeSx } from '../merge-sx';
import { NativeScroll, NativeScrollProps } from '../native-scroll';
import { ListResultEmpty } from './list-result-empty';
import styles from './list-result.module.scss';

export type ListResultProps = NativeScrollProps & {
  isEmpty?: boolean;
  emptySlot?: ReactNode;
  isLoading?: boolean;
  loadingSlot?: ReactNode;
};

export const ListResult = ({
  children,
  className,
  sx,
  isEmpty = false,
  emptySlot = <ListResultEmpty />,
  isLoading = false,
  loadingSlot = <Loading />,
  ...rest
}: ListResultProps) => (
  <NativeScroll
    mode="all"
    {...rest}
    className={clsx(styles.root, className)}
    sx={mergeSx({ height: 'auto' }, sx)}
  >
    {children}
    {isEmpty && emptySlot}
    {isLoading && loadingSlot}
  </NativeScroll>
);
