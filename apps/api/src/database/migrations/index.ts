import { InitialSchema1795690817922 } from './1795690817922-initial-schema';

// Listed by hand: the API ships as one webpack bundle, so TypeORM cannot find
// migration files with a glob at runtime. Add each new migration here, oldest
// first.
export const MIGRATIONS = [InitialSchema1795690817922];
