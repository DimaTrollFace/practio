import AddIcon from '@mui/icons-material/Add';
import { Button, Tooltip } from '@mui/material';
import { useTranslate } from '@/shared/i18n';

interface BaseWorkingSlotNewProps {
  onNew: () => void;
}

export const BaseWorkingSlotNew = (props: BaseWorkingSlotNewProps) => {
  const { t } = useTranslate();
  const label = t('employee-schedule-slot-add');

  return (
    <Tooltip title={label}>
      <Button
        variant="tonal"
        aria-label={label}
        data-testid="base-working-slot-add"
        onClick={props.onNew}
        fullWidth
      >
        <AddIcon />
      </Button>
    </Tooltip>
  );
};
