import { ExtractRequest, JobState, CachedRunRecord, ConsentPreferences } from '../types';
import { DEFAULT_EXTRACT_REQUEST, createLogEntry } from './simulationEngine';

const STORAGE_KEYS = {
  CONSENT: 'dashcam_gdpr_consent_v1',
  CONFIG: 'dashcam_config_v1',
  JOB_STATE: 'dashcam_active_job_v1',
  RUN_HISTORY: 'dashcam_run_history_v1',
  // Legacy keys preserved for seamless migration & full wipe
  LEGACY_CONFIG: 'dashcam_poc_config_v1',
  LEGACY_JOB_STATE: 'dashcam_poc_active_job_v1',
  LEGACY_RUN_HISTORY: 'dashcam_poc_run_history_v1',
};

const MAX_HISTORY_ITEMS = 8;

const VALID_JOB_STATES = new Set(['idle', 'running', 'paused', 'done', 'failed']);
const VALID_SPEEDS = new Set([0.5, 1, 2]);
const VALID_GPX_SOURCES = new Set(['config', 'local', 'mock', 'none']);

export const DEFAULT_CONSENT: ConsentPreferences = {
  decision: 'unset',
  localPersistence: false,
  updatedAt: null,
};

function readStorage(primaryKey: string, legacyKey?: string): string | null {
  try {
    const primary = localStorage.getItem(primaryKey);
    if (primary !== null) return primary;
    return legacyKey ? localStorage.getItem(legacyKey) : null;
  } catch {
    return null;
  }
}

/**
 * GDPR Storage Consent Store
 * Essential compliance key remembers whether the user accepted or declined
 * optional local persistence across sessions.
 */
export function loadConsentPreferences(): ConsentPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONSENT);
    if (!raw) return { ...DEFAULT_CONSENT };
    const parsed = JSON.parse(raw) as Partial<ConsentPreferences>;
    if (
      parsed.decision === 'accepted' ||
      parsed.decision === 'essential' ||
      parsed.decision === 'unset'
    ) {
      return {
        decision: parsed.decision,
        localPersistence: parsed.decision === 'accepted' && parsed.localPersistence === true,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
      };
    }
    return { ...DEFAULT_CONSENT };
  } catch {
    return { ...DEFAULT_CONSENT };
  }
}

export function isPersistenceAllowed(): boolean {
  const consent = loadConsentPreferences();
  return consent.decision === 'accepted' && consent.localPersistence;
}

export function clearNonEssentialData(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.CONFIG);
    localStorage.removeItem(STORAGE_KEYS.LEGACY_CONFIG);
    localStorage.removeItem(STORAGE_KEYS.JOB_STATE);
    localStorage.removeItem(STORAGE_KEYS.LEGACY_JOB_STATE);
    localStorage.removeItem(STORAGE_KEYS.RUN_HISTORY);
    localStorage.removeItem(STORAGE_KEYS.LEGACY_RUN_HISTORY);
  } catch {
    // Ignore storage errors in restricted WebViews/iframes
  }
}

export function saveConsentPreferences(
  decision: 'accepted' | 'essential'
): ConsentPreferences {
  const next: ConsentPreferences = {
    decision,
    localPersistence: decision === 'accepted',
    updatedAt: new Date().toISOString(),
  };

  if (decision === 'essential') {
    // GDPR Art. 7(3): Withdrawing or declining persistence immediately removes non-essential storage
    clearNonEssentialData();
  }

  try {
    localStorage.setItem(STORAGE_KEYS.CONSENT, JSON.stringify(next));
  } catch {
    // Ignore restricted iframe storage errors
  }

  return next;
}

export function sanitizeConfig(raw: unknown): ExtractRequest {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_EXTRACT_REQUEST };
  const obj = raw as Record<string, unknown>;
  const rawGates = (obj.gates && typeof obj.gates === 'object'
    ? obj.gates
    : {}) as Record<string, unknown>;

  return {
    videos:
      typeof obj.videos === 'string' && obj.videos.trim()
        ? obj.videos
        : DEFAULT_EXTRACT_REQUEST.videos,
    output:
      typeof obj.output === 'string' && obj.output.trim()
        ? obj.output
        : DEFAULT_EXTRACT_REQUEST.output,
    gpx_source:
      typeof obj.gpx_source === 'string' && VALID_GPX_SOURCES.has(obj.gpx_source)
        ? (obj.gpx_source as ExtractRequest['gpx_source'])
        : DEFAULT_EXTRACT_REQUEST.gpx_source,
    gpx_path:
      typeof obj.gpx_path === 'string' ? obj.gpx_path : DEFAULT_EXTRACT_REQUEST.gpx_path,
    network:
      typeof obj.network === 'string' && obj.network.trim()
        ? obj.network
        : DEFAULT_EXTRACT_REQUEST.network,
    sampling:
      typeof obj.sampling === 'string' && obj.sampling.trim()
        ? obj.sampling
        : DEFAULT_EXTRACT_REQUEST.sampling,
    gates: {
      blur: typeof rawGates.blur === 'boolean' ? rawGates.blur : DEFAULT_EXTRACT_REQUEST.gates.blur,
      exposure:
        typeof rawGates.exposure === 'boolean'
          ? rawGates.exposure
          : DEFAULT_EXTRACT_REQUEST.gates.exposure,
      duplicate:
        typeof rawGates.duplicate === 'boolean'
          ? rawGates.duplicate
          : DEFAULT_EXTRACT_REQUEST.gates.duplicate,
      illumination:
        typeof rawGates.illumination === 'boolean'
          ? rawGates.illumination
          : DEFAULT_EXTRACT_REQUEST.gates.illumination,
      weiss:
        typeof rawGates.weiss === 'boolean' ? rawGates.weiss : DEFAULT_EXTRACT_REQUEST.gates.weiss,
      coverage:
        typeof rawGates.coverage === 'boolean'
          ? rawGates.coverage
          : DEFAULT_EXTRACT_REQUEST.gates.coverage,
    },
  };
}

export function loadCachedConfig(): ExtractRequest {
  if (!isPersistenceAllowed()) return { ...DEFAULT_EXTRACT_REQUEST };
  try {
    const raw = readStorage(STORAGE_KEYS.CONFIG, STORAGE_KEYS.LEGACY_CONFIG);
    if (!raw) return DEFAULT_EXTRACT_REQUEST;
    return sanitizeConfig(JSON.parse(raw));
  } catch {
    return DEFAULT_EXTRACT_REQUEST;
  }
}

export function saveCachedConfig(config: ExtractRequest): void {
  if (!isPersistenceAllowed()) return;
  try {
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(sanitizeConfig(config)));
    localStorage.removeItem(STORAGE_KEYS.LEGACY_CONFIG);
  } catch {
    // Ignore storage quota errors in restricted WebViews
  }
}

export function resetCachedConfig(): ExtractRequest {
  try {
    localStorage.removeItem(STORAGE_KEYS.CONFIG);
    localStorage.removeItem(STORAGE_KEYS.LEGACY_CONFIG);
  } catch {
    // Ignore
  }
  return DEFAULT_EXTRACT_REQUEST;
}

/**
 * Loads and sanitizes any persisted JobState (only when GDPR persistence consent is active).
 * If a job was saved while 'running' before app reload/suspension, it is safely
 * restored as 'paused' so background loops never auto-fire unexpectedly on mobile.
 */
export function loadCachedJobState(): JobState | null {
  if (!isPersistenceAllowed()) return null;
  try {
    const raw = readStorage(STORAGE_KEYS.JOB_STATE, STORAGE_KEYS.LEGACY_JOB_STATE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<JobState>;
    if (!parsed || typeof parsed.state !== 'string' || !VALID_JOB_STATES.has(parsed.state)) {
      return null;
    }

    const totalSteps =
      typeof parsed.totalSteps === 'number' &&
      Number.isFinite(parsed.totalSteps) &&
      parsed.totalSteps > 0
        ? Math.round(parsed.totalSteps)
        : 11;
    const stepIndex =
      typeof parsed.stepIndex === 'number' && Number.isFinite(parsed.stepIndex)
        ? Math.max(0, Math.min(totalSteps, Math.round(parsed.stepIndex)))
        : 0;
    const progress =
      typeof parsed.progress === 'number' && Number.isFinite(parsed.progress)
        ? Math.max(0, Math.min(1, parsed.progress))
        : 0;
    const elapsedSeconds =
      typeof parsed.elapsedSeconds === 'number' && Number.isFinite(parsed.elapsedSeconds)
        ? Math.max(0, parsed.elapsedSeconds)
        : 0;
    const speedMultiplier = VALID_SPEEDS.has(parsed.speedMultiplier as number)
      ? (parsed.speedMultiplier as 0.5 | 1 | 2)
      : 1;

    const structuredLogs = Array.isArray(parsed.structuredLogs) ? parsed.structuredLogs : [];
    const logs = Array.isArray(parsed.logs)
      ? parsed.logs
      : structuredLogs.map((entry) => entry.message);
    const utilizationHistory =
      Array.isArray(parsed.utilizationHistory) && parsed.utilizationHistory.length > 0
        ? parsed.utilizationHistory
        : [{ time: '0.0s', cpu: 14, memory: 28 }];

    const wasRunning = parsed.state === 'running';
    const restoredLogs = wasRunning
      ? [
          ...structuredLogs,
          createLogEntry(
            'SYS',
            'scheduler',
            'Session restored in paused state after app reload — tap Resume to continue',
            elapsedSeconds
          ),
        ]
      : structuredLogs;

    return {
      runId: typeof parsed.runId === 'string' ? parsed.runId : `restored-${Date.now()}`,
      state: wasRunning ? 'paused' : parsed.state,
      progress,
      video: typeof parsed.video === 'string' ? parsed.video : null,
      network: typeof parsed.network === 'string' ? parsed.network : 'vodafone',
      zones: parsed.zones && typeof parsed.zones === 'object' ? parsed.zones : { urban_4g: 2 },
      error: typeof parsed.error === 'string' ? parsed.error : null,
      summaries: Array.isArray(parsed.summaries) ? parsed.summaries : [],
      logs: wasRunning ? restoredLogs.map((l) => l.message) : logs,
      structuredLogs: restoredLogs,
      stepIndex,
      totalSteps,
      elapsedSeconds,
      speedMultiplier,
      activeConfig: sanitizeConfig(parsed.activeConfig),
      utilizationHistory: wasRunning
        ? [
            ...utilizationHistory.slice(0, -1),
            {
              ...utilizationHistory[utilizationHistory.length - 1],
              cpu: 14,
            },
          ]
        : utilizationHistory,
    };
  } catch {
    return null;
  }
}

export function saveCachedJobState(job: JobState): void {
  if (!isPersistenceAllowed()) return;
  try {
    localStorage.setItem(STORAGE_KEYS.JOB_STATE, JSON.stringify(job));
    localStorage.removeItem(STORAGE_KEYS.LEGACY_JOB_STATE);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCachedJobState(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.JOB_STATE);
    localStorage.removeItem(STORAGE_KEYS.LEGACY_JOB_STATE);
  } catch {
    // Ignore
  }
}

export function loadRunHistory(): CachedRunRecord[] {
  if (!isPersistenceAllowed()) return [];
  try {
    const raw = readStorage(STORAGE_KEYS.RUN_HISTORY, STORAGE_KEYS.LEGACY_RUN_HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CachedRunRecord =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          Array.isArray(item.summaries) &&
          item.config &&
          typeof item.config === 'object'
      )
      .map((item) => ({
        ...item,
        config: sanitizeConfig(item.config),
        structuredLogs: Array.isArray(item.structuredLogs) ? item.structuredLogs : [],
        zones: item.zones && typeof item.zones === 'object' ? item.zones : {},
      }));
  } catch {
    return [];
  }
}

export function appendRunHistory(
  record: CachedRunRecord,
  inMemoryHistory: CachedRunRecord[] = []
): CachedRunRecord[] {
  const base = isPersistenceAllowed() ? loadRunHistory() : inMemoryHistory;
  const updated = [record, ...base.filter((r) => r.id !== record.id)].slice(
    0,
    MAX_HISTORY_ITEMS
  );

  if (isPersistenceAllowed()) {
    try {
      localStorage.setItem(STORAGE_KEYS.RUN_HISTORY, JSON.stringify(updated));
      localStorage.removeItem(STORAGE_KEYS.LEGACY_RUN_HISTORY);
    } catch {
      // Ignore storage quota errors
    }
  }
  return updated;
}

export function clearRunHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.RUN_HISTORY);
    localStorage.removeItem(STORAGE_KEYS.LEGACY_RUN_HISTORY);
  } catch {
    // Ignore
  }
}

export function clearAllCachedData(): void {
  clearNonEssentialData();
  try {
    localStorage.removeItem(STORAGE_KEYS.CONSENT);
  } catch {
    // Ignore
  }
}

export function exportAllCachedData() {
  return {
    exportedAt: new Date().toISOString(),
    app: 'Cloud Optimised DashCam',
    dataController: 'Ikram Choudhury (Individual Developer & Portfolio Publisher)',
    storageScope: 'on-device-local-storage',
    gdprConsent: loadConsentPreferences(),
    config: loadCachedConfig(),
    activeSession: loadCachedJobState(),
    runHistory: loadRunHistory(),
  };
}

export function getCacheSummary(): {
  hasSavedConfig: boolean;
  hasActiveSession: boolean;
  runCount: number;
  approxBytes: number;
  consent: ConsentPreferences;
} {
  try {
    const consentRaw = readStorage(STORAGE_KEYS.CONSENT) || '';
    const configRaw = readStorage(STORAGE_KEYS.CONFIG, STORAGE_KEYS.LEGACY_CONFIG) || '';
    const jobRaw = readStorage(STORAGE_KEYS.JOB_STATE, STORAGE_KEYS.LEGACY_JOB_STATE) || '';
    const historyRaw = readStorage(STORAGE_KEYS.RUN_HISTORY, STORAGE_KEYS.LEGACY_RUN_HISTORY) || '';
    const history = loadRunHistory();
    return {
      hasSavedConfig: Boolean(configRaw),
      hasActiveSession: Boolean(jobRaw),
      runCount: history.length,
      approxBytes: consentRaw.length + configRaw.length + jobRaw.length + historyRaw.length,
      consent: loadConsentPreferences(),
    };
  } catch {
    return {
      hasSavedConfig: false,
      hasActiveSession: false,
      runCount: 0,
      approxBytes: 0,
      consent: { ...DEFAULT_CONSENT },
    };
  }
}
