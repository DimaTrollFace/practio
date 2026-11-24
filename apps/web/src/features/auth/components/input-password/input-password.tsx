import { useState } from 'react';
import { Lock, Visibility, VisibilityOff } from '@mui/icons-material';
import { IconButton, InputAdornment } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { Input, type InputProps } from '@/shared/components/input';

export function InputPassword(props: InputProps) {
  const { t } = useTranslate();
  const [showPassword, setShowPassword] = useState(false);

  const handleTogglePassword = () => {
    setShowPassword((current) => !current);
  };

  const togglePasswordLabelKey = showPassword
    ? 'login-hide-password'
    : 'login-show-password';
  const togglePasswordLabel = t(togglePasswordLabelKey);
  const TogglePasswordIcon = showPassword ? VisibilityOff : Visibility;
  const inputType = showPassword ? 'text' : 'password';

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
      type={inputType}
    />
  );
}
