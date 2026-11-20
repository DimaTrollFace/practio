import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

// Skips the global AccessTokenGuard in the auth module for a handler or a
// whole controller.
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
