'use client';

import { DEFAULT_WORKLOAD } from '@/calculations/workloadTemplates';
import type { WorkloadInputData } from '@/types/cloudwise';

const STORAGE_KEY = 'cloudwise_active_workload_v1';

/**
 * Keeps the user's current unsaved draft workload synchronized across
 * /workload, /cost-comparison, and /simulator in the browser session.
 * Permanent scenarios are ALWAYS persisted in Neon PostgreSQL via /api/scenarios.
 */
export function loadDraftWorkload(): WorkloadInputData {
  if (typeof window === 'undefined') return DEFAULT_WORKLOAD;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_WORKLOAD;
    const parsed = JSON.parse(raw) as WorkloadInputData;
    if (
      parsed &&
      Array.isArray(parsed.trafficCurve) &&
      parsed.trafficCurve.length === 24 &&
      typeof parsed.users === 'number'
    ) {
      return parsed;
    }
  } catch {
    // ignore invalid storage payload
  }
  return DEFAULT_WORKLOAD;
}

export function saveDraftWorkload(workload: WorkloadInputData): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(workload));
  } catch {
    // ignore quota errors
  }
}
