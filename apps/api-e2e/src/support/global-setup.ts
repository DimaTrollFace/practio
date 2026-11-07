import { killPort, waitForPortOpen } from '@nx/node/utils';
import './test-setup';

export default async function setup() {
  const host = process.env.HOST ?? 'localhost';
  const port = process.env.PORT ? Number(process.env.PORT) : 3000;
  await waitForPortOpen(port, { host });

  return async () => {
    await killPort(port);
  };
}
