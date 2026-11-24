import { configure } from '@testing-library/react';
import { i18n } from '@/shared/i18n';
import { installYupMessages } from '@/shared/config/yup-messages';

installYupMessages();

// t() returns the key, so a copy change does not fail a behavior test.
await i18n.changeLanguage('cimode');

// findBy/waitFor give up after 1s by default. A full parallel run on a busy
// machine can take longer than that for a save, refetch and re-render, which
// made tests fail at random. Only a failing test waits the extra time.
configure({ asyncUtilTimeout: 3000 });
