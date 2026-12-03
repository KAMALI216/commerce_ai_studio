import { useCallback, useState } from 'react';
import type { ActivityItem } from '../types/studio';

const STORAGE_KEY = 'commerceai_recent_activity_v1';

function loadItems(): ActivityItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ActivityItem[]) : [];
  } catch {
    return [];
  }
}

export function useActivityHistory() {
  const [items, setItems] = useState<ActivityItem[]>(loadItems);

  const addActivity = useCallback((item: Omit<ActivityItem, 'id' | 'timestamp'>) => {
    const nextItem: ActivityItem = {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    };
    setItems((prev) => {
      const updated = [nextItem, ...prev].slice(0, 8);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage quota errors
      }
      return updated;
    });
  }, []);

  const clearActivity = useCallback(() => {
    setItems([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return { items, addActivity, clearActivity };
}
