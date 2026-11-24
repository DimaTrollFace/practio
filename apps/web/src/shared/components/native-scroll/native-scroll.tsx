import { Box, BoxProps } from '@mui/material';
import clsx from 'clsx';
import { memo } from 'react';
import { mergeSx } from '@/shared/utils/merge-sx';
import style from './native-scroll.module.scss';

export type NativeScrollProps = BoxProps & {
  mode?: 'hover' | 'all';
};

const Component = ({
  className,
  children,
  mode = 'hover',
  sx,
  ...rest
}: NativeScrollProps) => (
  <Box
    {...rest}
    className={clsx(style.root, mode === 'all' && style.all, className)}
    sx={mergeSx({ height: '100%', overflow: 'auto', position: 'relative' }, sx)}
  >
    {children}
  </Box>
);

export const NativeScroll = memo(Component) as typeof Component;
