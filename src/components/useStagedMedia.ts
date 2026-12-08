import { useEffect, useRef } from 'react';
import { mediaRepository } from '../repositories/mediaRepository';
import type { MediaRecord } from '../types/database';

function discard(records: MediaRecord[]) {
  void Promise.allSettled(records.map((record) => mediaRepository.remove(record.id)));
}

export function useStagedMedia() {
  const records = useRef<MediaRecord[]>([]);
  useEffect(() => () => {
    discard(records.current);
    records.current = [];
  }, []);

  return {
    stage: (record: MediaRecord) => { records.current.push(record); },
    records: () => records.current,
    finish: (saved: MediaRecord[] = []) => {
      discard(records.current.filter((record) => !saved.includes(record)));
      records.current = [];
    },
  };
}
