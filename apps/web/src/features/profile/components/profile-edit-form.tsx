import { yupResolver } from '@hookform/resolvers/yup';
import { Button, Grid } from '@mui/material';
import { Permission } from '@practio/permissions';
import { useCallback, useId } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { userErrorCode } from '@/entities/employee';
import {
  type CurrentUser,
  useCheckPermission,
  useCurrentUserQuery,
} from '@/entities/session';
import { isRtkApiError } from '@/shared/api';
import { InnerPageFooter } from '@/shared/components/inner-page';
import { Loading } from '@/shared/components/loading';
import { useTranslate } from '@/shared/i18n';
import { useUpdateProfileMutation } from '../api/profile-api';
import { type ProfileInput, profileInputSchema } from '../utils/profile-input';
import {
  type ProfileFormResult,
  ProfileGeneralForm,
} from './profile-general-form';
import { ProfileLoadError } from './profile-load-error';
import styles from './profile-edit-form.module.scss';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(profileInputSchema);

// The signed-in user's own name and role. The email is shown read-only.
export function ProfileEditForm() {
  // `data` stays while a save refetches, so the form doesn't remount.
  const { data: user, isLoading, refetch } = useCurrentUserQuery();

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <Loading data-testid="profile-loading" />
      </div>
    );
  }

  if (!user) {
    return <ProfileLoadError onRetry={refetch} />;
  }

  return <ProfileEditFormLoaded user={user} />;
}

interface ProfileEditFormLoadedProps {
  user: CurrentUser;
}

function ProfileEditFormLoaded({ user }: ProfileEditFormLoadedProps) {
  const { t } = useTranslate();
  const checkIsPermitted = useCheckPermission();
  const [updateProfile] = useUpdateProfileMutation();
  // The footer renders outside the <form>; `form` links the submit button.
  const formId = useId();
  const isRoleEditable = checkIsPermitted(Permission.PermissionsWrite);

  // Read once on mount; later refetches don't reset what the user is editing.
  const form = useForm({
    // Keeps only the form's fields, trimmed like the schema expects.
    defaultValues: profileInputSchema.cast(user, { stripUnknown: true }),
    resolver,
  });

  const onSubmit = useCallback(
    async (values: ProfileInput): Promise<ProfileFormResult> => {
      // The email is fixed once the user is created; the API refuses it.
      const { firstName, lastName, role } = values;
      const result = await updateProfile({ firstName, lastName, role });

      if (!isRtkApiError(result)) {
        toast.success(t('profile-saved'));
        return { isSaved: true };
      }

      const data = 'data' in result.error ? result.error.data : undefined;
      const code = userErrorCode(data);

      if (code === 'user-last-admin') {
        // The id is the toast's element id, which e2e tests find it by.
        toast.error(t('profile-last-admin'), { toastId: 'profile-last-admin' });
        return { isSaved: false };
      }

      toast.error(t('profile-save-failed'));
      return { isSaved: false };
    },
    [t, updateProfile],
  );

  // No previous page to go back to: Cancel drops the edits instead.
  const onCancel = useCallback(() => form.reset(), [form]);
  const isCancelDisabled =
    !form.formState.isDirty || form.formState.isSubmitting;

  return (
    <FormProvider {...form}>
      <ProfileGeneralForm
        id={formId}
        onSubmit={onSubmit}
        isRoleEditable={isRoleEditable}
      >
        <InnerPageFooter>
          {/* `offset: 'auto'` pushes Cancel and Save to the right from sm up. */}
          <Grid container spacing={1.2} sx={{ width: '100%' }}>
            <Grid size={{ xs: 6, sm: 'auto' }} offset={{ sm: 'auto' }}>
              <Button
                fullWidth
                onClick={onCancel}
                variant="outlined"
                disabled={isCancelDisabled}
                data-testid="profile-cancel"
              >
                {t('profile-cancel')}
              </Button>
            </Grid>
            <Grid size={{ xs: 6, sm: 'auto' }}>
              <Button
                fullWidth
                type="submit"
                form={formId}
                variant="contained"
                loading={form.formState.isSubmitting}
                data-testid="profile-submit"
              >
                {t('profile-save-submit')}
              </Button>
            </Grid>
          </Grid>
        </InnerPageFooter>
      </ProfileGeneralForm>
    </FormProvider>
  );
}
