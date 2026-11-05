import axios from 'axios';
import { config } from 'dotenv';
import { resolve } from 'node:path';

// This file lives in apps/api-e2e/src/support, so four levels up is the workspace root.
const workspaceRoot = resolve(__dirname, '../../../..');

// Same files and precedence as ConfigModule: the first file wins.
// The seed helper then talks to the database the API is using.
config({ path: resolve(workspaceRoot, 'apps/api/.env') });
config({ path: resolve(workspaceRoot, '.env') });

module.exports = async function () {
  const host = process.env.HOST ?? 'localhost';
  const port = process.env.PORT ?? '3000';
  axios.defaults.baseURL = `http://${host}:${port}`;
};
