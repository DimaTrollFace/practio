import { useState } from 'react';
import { Lock, Visibility, VisibilityOff } from '@mui/icons-material';
import { IconButton, InputAdornment } from '@mui/material';
import { useTranslate } from '../../../../shared/hooks/use-translate';
import { Input, type InputProps } from '../../../../shared/ui/input';

export function InputPassword(props: InputProps) {
  const { t } = useTranslate();
  const [showPassword, setShowPassword] = useState(false);

  const handleTogglePassword = () => {
    setShowPassword((current) => !current);
  };

  const togglePasswordLabel = t(
    showPassword ? 'login-hide-password' : 'login-show-password',
  );
  const TogglePasswordIcon = showPassword ? VisibilityOff : Visibility;

  return (
    <Input
      {...props}
      autoComplete={props.autoComplete ?? 'current-password'}
      disableClearable
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <Lock fontSize="small" sx={{ color: 'text.secondary' }} />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label={togglePasswordLabel}
                edge="end"
                size="small"
                type="button"
                onClick={handleTogglePassword}
              >
                <TogglePasswordIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
      type={showPassword ? 'text' : 'password'}
    />
  );
}
