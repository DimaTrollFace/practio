import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

void i18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
  resources: {
    en: {
      translation: {
        login: {
          title: 'Log in',
          email: 'Email',
          password: 'Password',
          submit: 'Log in',
          invalidCredentials: 'Those credentials are not valid.',
          tooManyRequests: 'Too many attempts. Try again later.',
          failed: 'Could not log in. Try again.',
        },
        rule: {
          required: 'This field is required.',
          email: 'Enter a valid email address.',
          invalid: 'This value is not valid.',
        },
      },
    },
  },
});

export { i18n };
