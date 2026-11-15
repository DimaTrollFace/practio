import { i18n } from '@/shared/i18n';
import { installYupMessages } from '@/shared/form';

installYupMessages();

// t() returns the key, so a copy change does not fail a behavior test.
await i18n.changeLanguage('cimode');
