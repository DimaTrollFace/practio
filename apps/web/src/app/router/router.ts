import { createBrowserRouter } from 'react-router';
import { App } from '../app';
import { routes } from './routes';

export const router = createBrowserRouter([
  {
    path: routes.$path(),
    Component: App,
  },
]);
