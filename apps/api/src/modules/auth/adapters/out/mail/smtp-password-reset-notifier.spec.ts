import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PasswordResetConfig } from '../../../application/ports/out/password-reset-config';
import { SmtpPasswordResetNotifier } from './smtp-password-reset-notifier';

vi.mock('nodemailer', () => ({ createTransport: vi.fn() }));

const EMAIL = 'ada@example.com';
const RAW_TOKEN = 'raw-token';
const FROM = 'Practio <no-reply@practio.test>';
const RESET_URL = `https://practio.test/reset-password?token=${RAW_TOKEN}`;
const THIRTY_MINUTES: PasswordResetConfig = { ttlSeconds: () => 1800 };

const sendMail = vi.fn();

function createConfig(overrides: Record<string, string> = {}): ConfigService {
  return new ConfigService({
    SMTP_HOST: 'smtp.practio.test',
    SMTP_PORT: '1025',
    MAIL_FROM: FROM,
    WEB_ORIGIN: 'https://practio.test',
    ...overrides,
  });
}

describe('SmtpPasswordResetNotifier', () => {
  beforeEach(() => {
    sendMail.mockReset().mockResolvedValue(undefined);
    vi.mocked(createTransport)
      .mockReset()
      .mockReturnValue({ sendMail } as never);
  });

  it('connects to the configured SMTP server without auth', () => {
    new SmtpPasswordResetNotifier(createConfig(), THIRTY_MINUTES);

    expect(createTransport).toHaveBeenCalledWith({
      host: 'smtp.practio.test',
      port: 1025,
      secure: false,
    });
  });

  it('logs in when SMTP_USER is set', () => {
    const config = createConfig({
      SMTP_SECURE: 'true',
      SMTP_USER: 'mailer',
      SMTP_PASSWORD: 'secret',
    });

    new SmtpPasswordResetNotifier(config, THIRTY_MINUTES);

    expect(createTransport).toHaveBeenCalledWith({
      host: 'smtp.practio.test',
      port: 1025,
      secure: true,
      auth: { user: 'mailer', pass: 'secret' },
    });
  });

  it('rejects a port that is not a positive integer', () => {
    const config = createConfig({ SMTP_PORT: 'abc' });

    expect(() => new SmtpPasswordResetNotifier(config, THIRTY_MINUTES)).toThrow(
      'SMTP_PORT must be a positive integer',
    );
  });

  it('mails the reset link to the user', async () => {
    const notifier = new SmtpPasswordResetNotifier(
      createConfig(),
      THIRTY_MINUTES,
    );

    await notifier.notify({ email: EMAIL, rawToken: RAW_TOKEN });

    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: FROM,
        to: EMAIL,
        text: expect.stringContaining(RESET_URL),
        html: expect.stringContaining(`href="${RESET_URL}"`),
      }),
    );
  });

  it('fills every placeholder in both bodies', async () => {
    const notifier = new SmtpPasswordResetNotifier(
      createConfig(),
      THIRTY_MINUTES,
    );

    await notifier.notify({ email: EMAIL, rawToken: RAW_TOKEN });

    const [mail] = sendMail.mock.calls[0];
    expect(mail.text).toContain('30 minutes');
    expect(mail.html).toContain('30 minutes');
    expect(mail.text).not.toContain('{{');
    expect(mail.html).not.toContain('{{');
  });

  it('rejects when sending fails', async () => {
    sendMail.mockRejectedValue(new Error('smtp down'));
    const notifier = new SmtpPasswordResetNotifier(
      createConfig(),
      THIRTY_MINUTES,
    );

    await expect(
      notifier.notify({ email: EMAIL, rawToken: RAW_TOKEN }),
    ).rejects.toThrow('smtp down');
  });
});
