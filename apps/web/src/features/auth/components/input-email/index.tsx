import { Mail } from '@mui/icons-material';
import { InputAdornment } from '@mui/material';
import { Input, type InputProps } from '../../../../shared/ui/input';

export function InputEmail(props: InputProps) {
  return (
    <Input
      {...props}
      autoComplete={props.autoComplete ?? 'email'}
      disableClearable
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <Mail fontSize="small" sx={{ color: 'text.secondary' }} />
            </InputAdornment>
          ),
        },
      }}
      type="email"
    />
  );
}
