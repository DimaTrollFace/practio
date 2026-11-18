import SearchOffIcon from '@mui/icons-material/SearchOff';
import { Box, BoxProps, Typography, TypographyProps } from '@mui/material';
import clsx from 'clsx';
import type { ReactNode } from 'react';
import { useTranslate } from '@/shared/i18n';
import styles from './list-result-empty.module.scss';

export type ListResultEmptyProps = BoxProps & {
  title?: ReactNode;
  titleProps?: TypographyProps;
  subtitle?: ReactNode;
  subtitleProps?: TypographyProps;
  iconSlot?: ReactNode;
  controlSlot?: ReactNode;
};

export const ListResultEmpty = ({
  title,
  titleProps,
  subtitle,
  subtitleProps,
  iconSlot = <SearchOffIcon sx={{ fontSize: '7rem' }} />,
  controlSlot,
  className,
  ...rest
}: ListResultEmptyProps) => {
  const { t } = useTranslate();

  return (
    <Box
      data-testid="list-result-empty"
      {...rest}
      className={clsx(styles.root, className)}
    >
      {iconSlot}
      <div>
        <Typography variant="h6" {...titleProps}>
          {title ?? t('list-empty-title')}
        </Typography>
        <Typography variant="body1" {...subtitleProps}>
          {subtitle ?? t('list-empty-subtitle')}
        </Typography>
      </div>
      {controlSlot}
    </Box>
  );
};
