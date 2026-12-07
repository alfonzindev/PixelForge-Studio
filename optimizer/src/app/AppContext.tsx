import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  FavoriteItem,
  ImageTransformOptions,
  OutputFormatLabel,
  ProcessHistoryRecord,
  ProcessedImageResult,
  ToolId,
  UserAccount,
  UserPreferences,
} from '../types';
import {
  clearAllHistory,
  DEFAULT_PREFERENCES,
  deleteFavoriteItem,
  deleteHistoryRecord,
  getAllFavorites,
  getAllHistory,
  getLocalPreferences,
  purgeAllLocalData,
  saveFavoriteItem,
  saveHistoryRecord,
  saveLocalPreferences,
} from '../services/indexedDb';
import { getCurrentSession, signOutUser } from '../services/authService';
import { calcSavingsPercent } from '../utils/format';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'info' | 'warning' | 'error';
  message: string;
}

export interface PdfHistoryInput {
  tool: ToolId;
  toolLabel: string;
  originalNames: string[];
  totalOriginalSize: number;
  outputName: string;
  outputBlob: Blob;
  format: OutputFormatLabel;
  pageCount?: number;
}

interface AppContextValue {
  user: UserAccount | null;
  setUser: (u: UserAccount | null) => void;
  logout: () => void;
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  history: ProcessHistoryRecord[];
  recordProcessRun: (params: {
    tool: ToolId;
    toolLabel: string;
    results: ProcessedImageResult[];
    quality: number;
  }) => Promise<void>;
  recordPdfProcessRun: (params: PdfHistoryInput) => Promise<void>;
  removeHistoryItem: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  favorites: FavoriteItem[];
  addFavorite: (item: Omit<FavoriteItem, 'id' | 'createdAt'>) => Promise<void>;
  removeFavorite: (id: string) => Promise<void>;
  pendingPreset: { tool: ToolId; config: Partial<ImageTransformOptions>; title: string } | null;
  setPendingPreset: (
    preset: { tool: ToolId; config: Partial<ImageTransformOptions>; title: string } | null
  ) => void;
  resetAllLocalData: () => Promise<void>;
  toasts: ToastMessage[];
  notify: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  ready: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserAccount | null>(() => getCurrentSession());
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [history, setHistory] = useState<ProcessHistoryRecord[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [pendingPreset, setPendingPreset] = useState<{
    tool: ToolId;
    config: Partial<ImageTransformOptions>;
    title: string;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [ready, setReady] = useState(false);

  const notify = useCallback((message: string, tone: ToastMessage['tone'] = 'info') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getLocalPreferences(), getAllHistory(), getAllFavorites()])
      .then(([prefs, hist, favs]) => {
        if (!active) return;
        setPreferences(prefs);
        setHistory(hist);
        setFavorites(favs);
        document.documentElement.dataset.theme = prefs.theme;
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme;
  }, [preferences.theme]);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const next: UserPreferences = { ...preferences, ...patch };
      setPreferences(next);
      document.documentElement.dataset.theme = next.theme;
      await saveLocalPreferences(next);
    },
    [preferences]
  );

  const recordProcessRun = useCallback(
    async ({
      tool,
      toolLabel,
      results,
      quality,
    }: {
      tool: ToolId;
      toolLabel: string;
      results: ProcessedImageResult[];
      quality: number;
    }) => {
      const done = results.filter((r) => r.status === 'done');
      if (done.length === 0) return;

      const totalOriginalSize = done.reduce((acc, item) => acc + item.originalSize, 0);
      const totalOutputSize = done.reduce((acc, item) => acc + item.outputSize, 0);
      const canCache = preferences.keepTemporaryLocalBlobs;

      const record: ProcessHistoryRecord = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        tool,
        toolLabel,
        category: 'image',
        fileCount: done.length,
        totalOriginalSize,
        totalOutputSize,
        savingsPercent: calcSavingsPercent(totalOriginalSize, totalOutputSize),
        format: done[0].format,
        quality,
        files: done.map((item) => ({
          id: item.id,
          originalName: item.originalName,
          outputName: item.outputName,
          originalSize: item.originalSize,
          outputSize: item.outputSize,
          width: item.width,
          height: item.height,
          format: item.format,
          hasLocalBlob: canCache && item.outputBlob.size <= 8 * 1024 * 1024,
        })),
      };

      const blobs = canCache
        ? done.map((item) => ({ id: item.id, name: item.outputName, blob: item.outputBlob }))
        : undefined;

      await saveHistoryRecord(record, blobs);
      setHistory((prev) => [record, ...prev]);
    },
    [preferences.keepTemporaryLocalBlobs]
  );

  const recordPdfProcessRun = useCallback(
    async ({
      tool,
      toolLabel,
      originalNames,
      totalOriginalSize,
      outputName,
      outputBlob,
      format,
      pageCount = 0,
    }: PdfHistoryInput) => {
      const fileId = crypto.randomUUID();
      // Store metadata by default; only cache lightweight output blobs (< 4MB) when user keeps local cache enabled
      const canCache = preferences.keepTemporaryLocalBlobs && outputBlob.size <= 4 * 1024 * 1024;
      const record: ProcessHistoryRecord = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        tool,
        toolLabel,
        category: 'pdf',
        fileCount: Math.max(1, originalNames.length),
        totalOriginalSize,
        totalOutputSize: outputBlob.size,
        savingsPercent: calcSavingsPercent(totalOriginalSize, outputBlob.size),
        format,
        quality: 100,
        files: [
          {
            id: fileId,
            originalName: originalNames.join(', '),
            outputName,
            originalSize: totalOriginalSize,
            outputSize: outputBlob.size,
            width: pageCount,
            height: 0,
            format,
            hasLocalBlob: canCache,
          },
        ],
      };

      const blobs = canCache ? [{ id: fileId, name: outputName, blob: outputBlob }] : undefined;
      await saveHistoryRecord(record, blobs);
      setHistory((prev) => [record, ...prev]);
    },
    [preferences.keepTemporaryLocalBlobs]
  );

  const removeHistoryItem = useCallback(async (id: string) => {
    await deleteHistoryRecord(id);
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearHistory = useCallback(async () => {
    await clearAllHistory();
    setHistory([]);
  }, []);

  const addFavorite = useCallback(async (item: Omit<FavoriteItem, 'id' | 'createdAt'>) => {
    const full: FavoriteItem = {
      ...item,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    await saveFavoriteItem(full);
    setFavorites((prev) => [full, ...prev]);
  }, []);

  const removeFavorite = useCallback(async (id: string) => {
    await deleteFavoriteItem(id);
    setFavorites((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const resetAllLocalData = useCallback(async () => {
    await purgeAllLocalData();
    setHistory([]);
    setFavorites([]);
    setPreferences(DEFAULT_PREFERENCES);
    document.documentElement.dataset.theme = DEFAULT_PREFERENCES.theme;
  }, []);

  const logout = useCallback(() => {
    signOutUser();
    setUser(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        logout,
        preferences,
        updatePreferences,
        history,
        recordProcessRun,
        recordPdfProcessRun,
        removeHistoryItem,
        clearHistory,
        favorites,
        addFavorite,
        removeFavorite,
        pendingPreset,
        setPendingPreset,
        resetAllLocalData,
        toasts,
        notify,
        dismissToast,
        ready,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe utilizarse dentro de AppProvider');
  return ctx;
}
