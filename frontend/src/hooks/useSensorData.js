import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../api/client';

/**
 * Polls the local Express backend proxy every 2 seconds for real ESP32 data.
 * Never fabricates readings if backend or ESP32 is unreachable.
 */
export function useSensorData(intervalMs = 2000) {
  const [snapshot, setSnapshot] = useState(null);
  const [history, setHistory] = useState([]);
  const [storageInfo, setStorageInfo] = useState({
    mode: 'in-memory',
    permanentEnabled: false,
    count: 0,
    maxHistoryPoints: 180,
  });
  const [backendError, setBackendError] = useState(null);
  const [modulesStatus, setModulesStatus] = useState(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const mountedRef = useRef(true);

  const fetchAll = useCallback(async () => {
    try {
      const [latestRes, historyRes] = await Promise.all([
        api.getLatest(),
        api.getHistory(120),
      ]);
      if (!mountedRef.current) return;
      setSnapshot(latestRes);
      setHistory(historyRes?.points || []);
      setStorageInfo({
        mode: historyRes?.storageMode || 'in-memory',
        permanentEnabled: Boolean(historyRes?.permanentEnabled),
        count: historyRes?.count || 0,
        maxHistoryPoints: historyRes?.maxHistoryPoints || 180,
      });
      setBackendError(null);
    } catch (err) {
      if (!mountedRef.current) return;
      setBackendError(err.message || 'Unable to reach local backend server (port 5000).');
    }
  }, []);

  const fetchModules = useCallback(async () => {
    try {
      const res = await api.getModulesStatus();
      if (mountedRef.current) setModulesStatus(res);
    } catch {
      // handled cleanly by UI
    }
  }, []);

  const triggerPollNow = useCallback(async () => {
    try {
      const res = await api.pollNow();
      if (!mountedRef.current) return;
      setSnapshot(res);
      setBackendError(null);
      const historyRes = await api.getHistory(120);
      if (mountedRef.current) {
        setHistory(historyRes?.points || []);
        setStorageInfo((prev) => ({ ...prev, count: historyRes?.count || 0 }));
      }
    } catch (err) {
      if (mountedRef.current) {
        setBackendError(err.message || 'Failed to poll backend.');
      }
    }
  }, []);

  const clearHistory = useCallback(async () => {
    await api.clearHistory();
    if (mountedRef.current) {
      setHistory([]);
      setStorageInfo((prev) => ({ ...prev, count: 0 }));
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchAll();
    fetchModules();
    const pollTimer = setInterval(fetchAll, intervalMs);
    const clockTimer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      mountedRef.current = false;
      clearInterval(pollTimer);
      clearInterval(clockTimer);
    };
  }, [fetchAll, fetchModules, intervalMs]);

  const effectiveStatus = backendError
    ? 'backend-offline'
    : snapshot?.connection?.status || 'connecting';

  return {
    snapshot,
    history,
    storageInfo,
    backendError,
    modulesStatus,
    effectiveStatus,
    nowMs,
    refreshNow: triggerPollNow,
    reloadAll: fetchAll,
    reloadModules: fetchModules,
    clearHistory,
  };
}
