import {
  BoxProps,
  CircularProgress,
  CircularProgressProps,
  Box,
} from '@mui/material';
import { mergeSx } from '@/shared/utils/merge-sx';

export type LoadingProps = BoxProps & {
  IconProps?: CircularProgressProps;
};

export const Loading = ({ IconProps, sx, ...rest }: LoadingProps) => (
  <Box
    {...rest}
    sx={mergeSx(
      {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        background: 'rgba(255, 255, 255, 0.5)',
      },
      sx,
    )}
  >
    <CircularProgress {...IconProps} />
  </Box>
);

export default Loading;
