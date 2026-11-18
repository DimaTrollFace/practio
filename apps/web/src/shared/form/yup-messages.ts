import { setLocale } from 'yup';

export function installYupMessages() {
  setLocale({
    mixed: {
      default: 'rule-invalid',
      required: 'rule-required',
      notType: 'rule-invalid',
    },
    string: {
      email: 'rule-email',
      max: 'rule-too-long',
    },
  });
}
