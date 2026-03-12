import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Notiz } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [notiz, setNotiz] = useState<Notiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [notizData] = await Promise.all([
        LivingAppsService.getNotiz(),
      ]);
      setNotiz(notizData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  return { notiz, setNotiz, loading, error, fetchAll };
}