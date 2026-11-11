import { i18n } from '../shared/lib/i18n';
import { installYupMessages } from '../shared/lib/yup-messages';

installYupMessages();

// t() returns the key, so a copy change does not fail a behavior test.
await i18n.changeLanguage('cimode');
