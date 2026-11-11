import type { components } from '../../../shared/api/base/schema';

export type CurrentUser = components['schemas']['CurrentUserResponseDto'];

export type AccessToken = {
  accessToken: string;
};