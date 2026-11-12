import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

void i18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  keySeparator: false,
  nsSeparator: false,
  interpolation: {
    escapeValue: false,
  },
  resources: {
    en: {
      translation: {
        'auth-layout-name': 'Practio',
        'auth-layout-badge': 'Work OS',
        'auth-layout-tagline':
          'The workspace for accounts, contacts, and deals.',
        'auth-layout-subtitle':
          'Streamline institutional pipeline governance, automated access delegations, and cross-team execution seamlessly.',
        'login-title': 'Sign in',
        'login-subtitle': 'Use your work email.',
        'login-email': 'Work Email',
        'login-email-placeholder': 'alex.smith@company.com',
        'login-password': 'Password',
        'login-show-password': 'Show password',
        'login-hide-password': 'Hide password',
        'login-forgot-password': 'Forgot password?',
        'login-submit': 'Sign in',
        'login-access-limited': 'Access is limited to your organization.',
        'login-invalid-credentials': 'Those credentials are not valid.',
        'login-too-many-requests': 'Too many attempts. Try again later.',
        'login-failed': 'Could not log in. Try again.',
        'forgot-password-title': 'Reset password',
        'forgot-password-subtitle':
          "Enter your work email address and we'll send you a link to reset your password.",
        'forgot-password-email': 'Work Email',
        'forgot-password-email-placeholder': 'alex.smith@company.com',
        'forgot-password-submit': 'Send reset link',
        'forgot-password-resend': 'Resend reset link',
        'forgot-password-sent-title': 'Verification email dispatched',
        'forgot-password-sent-hint':
          'Check your spam folder if the link does not arrive within 2 minutes.',
        'forgot-password-back': 'Back to sign in',
        'forgot-password-too-many-requests':
          'Too many attempts. Try again later.',
        'forgot-password-failed': 'Could not send a reset link. Try again.',
        'rule-required': 'This field is required.',
        'rule-email': 'Enter a valid email address.',
        'rule-invalid': 'This value is not valid.',
      },
    },
  },
});

export { i18n };
