import type { Database } from '../src/types/database';

export function removalBlock<K extends 'products' | 'categories' | 'customers' | 'stockUnits'>(
  database: Database, collection: K, record: Database[K][number],
): string | undefined;
