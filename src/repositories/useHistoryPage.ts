import { useEffect, useState } from 'react';
import { atlasMessage, AtlasRequestError } from './atlasRepository';
import type { AtlasConnection, HistoryAction, HistoryPage } from './atlasRepository';

export function useHistoryPage<T>(connection: AtlasConnection | undefined, action: HistoryAction, filters: Record<string, unknown>, revision?: number) {
  const query = JSON.stringify(filters);
  const [navigation, setNavigation] = useState<{ query: string; action: HistoryAction; revision?: number; cursors: string[] }>();
  const [attempt, setAttempt] = useState(0);
  const cursors = navigation?.query === query && navigation.action === action && navigation.revision === revision ? navigation.cursors : [];
  const cursor = cursors.at(-1);
  const key = JSON.stringify([action, query, cursor, attempt, revision]);
  const [result, setResult] = useState<{ key: string; page?: HistoryPage<T>; error?: string; restart?: boolean }>();
  const current = result?.key === key ? result : undefined;
  useEffect(() => {
    if (!connection) return;
    const request = new AbortController();
    const timeout = window.setTimeout(() => request.abort('timeout'), 25_000);
    let active = true;
    void connection.history<T>(action, { ...JSON.parse(query), cursor }, request.signal).then((page) => {
      if (active) setResult({ key, page });
    }).catch((error: unknown) => {
      if (active) setResult({ key, error: atlasMessage(error),
        restart: error instanceof AtlasRequestError && error.code === 'history_changed' });
    }).finally(() => window.clearTimeout(timeout));
    return () => { active = false; window.clearTimeout(timeout); request.abort(); };
  }, [connection, action, query, cursor, key]);

  function go(cursors: string[]) { setNavigation({ query, action, revision, cursors }); }
  return {
    records: current?.page?.records ?? [], loading: !!connection && !current, error: current?.error,
    pageNumber: cursors.length + 1,
    previous: cursors.length > 0 && current?.page ? () => go(cursors.slice(0, -1)) : undefined,
    next: current?.page?.next ? () => go([...cursors, current.page!.next!]) : undefined,
    retry: () => {
      if (current?.restart) go([]);
      setAttempt((count) => count + 1);
    },
  };
}
