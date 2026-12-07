import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { ExternalLink, ShieldCheck, X } from 'lucide-react';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PrivacyModal } from './components/PrivacyModal';
import { ConsentBanner } from './components/ConsentBanner';
import { EmbedSettingsScreen } from './components/EmbedSettingsScreen';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ConfigureScreen } from './components/ConfigureScreen';
import { ProcessingScreen } from './components/ProcessingScreen';
import { CompleteScreen } from './components/CompleteScreen';
import { ReviewScreen } from './components/ReviewScreen';
import { GalleryScreen } from './components/GalleryScreen';
import { RouteMapScreen } from './components/RouteMapScreen';
import { CloudScreen } from './components/CloudScreen';
import {
  JobState,
  ExtractRequest,
  TimelinePayload,
  CachedRunRecord,
  ConsentPreferences,
  LegalTabId,
  EmbedViewId,
} from './types';
import { INITIAL_SUMMARIES } from './data/mockData';
import {
  buildDynamicSimulationPlan,
  createLogEntry,
  DEFAULT_EXTRACT_REQUEST,
  DynamicRunPlan,
} from './utils/simulationEngine';
import { parseEmbedRuntimeConfig } from './utils/embedConfig';
import {
  DEFAULT_CONSENT,
  loadConsentPreferences,
  saveConsentPreferences,
  loadCachedConfig,
  saveCachedConfig,
  resetCachedConfig,
  loadCachedJobState,
  saveCachedJobState,
  clearCachedJobState,
  loadRunHistory,
  appendRunHistory,
  clearRunHistory,
  clearAllCachedData,
} from './utils/cache';

function createIdleJob(config: ExtractRequest): JobState {
  return {
    state: 'idle',
    progress: 0,
    video: null,
    network: config.network || 'vodafone',
    zones: { urban_4g: 2, rural_edge: 1 },
    error: null,
    summaries: INITIAL_SUMMARIES,
    logs: [],
    structuredLogs: [],
    stepIndex: 0,
    totalSteps: 11,
    elapsedSeconds: 0,
    speedMultiplier: 1,
    activeConfig: config,
    utilizationHistory: [{ time: '0.0s', cpu: 24, memory: 28 }],
  };
}

export function App() {
  const embedRuntime = useMemo(() => parseEmbedRuntimeConfig(), []);

  const [consent, setConsent] = useState<ConsentPreferences>(() => loadConsentPreferences());
  const [config, setConfig] = useState<ExtractRequest>(() => loadCachedConfig());
  const [runHistory, setRunHistory] = useState<CachedRunRecord[]>(() => loadRunHistory());
  const [legalModal, setLegalModal] = useState<{ open: boolean; tab: LegalTabId }>({
    open: false,
    tab: 'privacy',
  });
  const [previewOverride, setPreviewOverride] = useState<{
    chromeless: boolean;
    showEmbedBar: boolean;
  } | null>(null);

  const [job, setJob] = useState<JobState>(() => {
    const cached = loadCachedJobState();
    if (cached && (cached.state === 'running' || cached.state === 'paused' || cached.state === 'done')) {
      return cached;
    }
    return createIdleJob(loadCachedConfig());
  });

  const [selectedRunId, setSelectedRunId] = useState<string>(() => {
    const history = loadRunHistory();
    return history[0]?.id || '';
  });

  const [activeTab, setActiveTab] = useState<string>(() => {
    if (embedRuntime.initialView) {
      return embedRuntime.initialView;
    }
    const cached = loadCachedJobState();
    if (cached && (cached.state === 'running' || cached.state === 'paused')) {
      return 'processing';
    }
    return 'welcome';
  });

  const [timeline, setTimeline] = useState<TimelinePayload | null>(() => {
    const initialPlan = buildDynamicSimulationPlan(loadCachedConfig());
    return initialPlan.timeline;
  });

  const isChromeless = Boolean(
    previewOverride ? previewOverride.chromeless : embedRuntime.chromeless
  );
  const showEmbedBar = Boolean(
    previewOverride ? previewOverride.showEmbedBar : embedRuntime.showEmbedBar
  );

  const fullAppHref = useMemo(() => {
    if (typeof window === 'undefined') return '/';
    try {
      const url = new URL(window.location.href);
      ['embed', 'chrome', 'embedBar', 'embedbar', 'autoRun', 'autorun'].forEach((k) =>
        url.searchParams.delete(k)
      );
      return url.toString();
    } catch {
      return '/';
    }
  }, []);

  // Hold current dynamic plan & runHistory in refs so effects stay lean and pure
  const planRef = useRef<DynamicRunPlan>(
    buildDynamicSimulationPlan(job.activeConfig || config)
  );
  const runHistoryRef = useRef<CachedRunRecord[]>(runHistory);
  runHistoryRef.current = runHistory;

  const hasAutoRunRef = useRef(false);

  // Guard so StrictMode double-invocations or reloads never duplicate completion records
  const recordedRunIdsRef = useRef<Set<string>>(
    new Set(
      [
        ...(job.state === 'done' && job.runId ? [job.runId] : []),
        ...runHistory.map((r) => r.id),
      ]
    )
  );

  // Scroll cleanly to top when switching views on mobile/desktop
  const handleSelectTab = useCallback((tab: string) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenLegal = useCallback((tab: LegalTabId = 'privacy') => {
    setLegalModal({ open: true, tab });
  }, []);

  // Persist job state changes to localStorage
  useEffect(() => {
    if (job.state === 'running' || job.state === 'paused' || job.state === 'done') {
      saveCachedJobState(job);
    } else if (job.state === 'idle') {
      clearCachedJobState();
    }
  }, [job]);

  // Auto-pause active simulation when mobile app/WebView goes to background
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'hidden') return;
      setJob((prev) => {
        if (prev.state !== 'running') return prev;
        const pauseLog = createLogEntry(
          'SYS',
          'scheduler',
          'App moved to background — pipeline paused safely to preserve battery',
          prev.elapsedSeconds
        );
        const hist = prev.utilizationHistory || [];
        const lastMem = hist[hist.length - 1]?.memory ?? 48;
        return {
          ...prev,
          state: 'paused',
          logs: [...prev.logs, pauseLog.message],
          structuredLogs: [...prev.structuredLogs, pauseLog],
          utilizationHistory: [
            ...hist,
            {
              time: `${prev.elapsedSeconds.toFixed(1)}s (P)`,
              cpu: 14,
              memory: lastMem,
            },
          ].slice(-16),
        };
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Pure simulation step transition (no external side effects inside React state updater!)
  const advanceOneSimulationStep = useCallback(
    (currentJob: JobState, isManualStep: boolean = false): JobState => {
      const plan = planRef.current;
      const nextIdx = currentJob.stepIndex;

      if (nextIdx >= plan.steps.length) {
        return currentJob;
      }

      const step = plan.steps[nextIdx];
      const stepDeltaSec = Number((0.6 / (currentJob.speedMultiplier || 1)).toFixed(2));
      const nextElapsed = Number((currentJob.elapsedSeconds + stepDeltaSec).toFixed(2));

      const logEntry = createLogEntry(
        step.level,
        step.subsystem,
        isManualStep ? `[STEP] ${step.message}` : step.message,
        nextElapsed
      );

      // Deterministic small telemetry variance so StrictMode pure-updater checks remain consistent
      const pseudoJitter = ((nextIdx * 7) % 5) - 2;
      const nextCpu = Math.min(100, Math.max(12, step.cpuTarget + pseudoJitter));
      const nextMem = Math.min(100, Math.max(20, step.memTarget + Math.round(pseudoJitter / 2)));

      const nextUtilization = [
        ...(currentJob.utilizationHistory || []),
        {
          time: `${nextElapsed.toFixed(1)}s`,
          cpu: nextCpu,
          memory: nextMem,
        },
      ].slice(-16);

      const isFinalStep = nextIdx + 1 >= plan.steps.length;

      if (isFinalStep) {
        return {
          ...currentJob,
          state: 'done',
          progress: 1.0,
          video: null,
          summaries: plan.summaries,
          zones: plan.zones,
          stepIndex: nextIdx + 1,
          elapsedSeconds: nextElapsed,
          logs: [...(currentJob.logs || []), logEntry.message],
          structuredLogs: [...(currentJob.structuredLogs || []), logEntry],
          utilizationHistory: nextUtilization,
        };
      }

      return {
        ...currentJob,
        progress: step.progress,
        video: step.video,
        stepIndex: nextIdx + 1,
        elapsedSeconds: nextElapsed,
        logs: [...(currentJob.logs || []), logEntry.message],
        structuredLogs: [...(currentJob.structuredLogs || []), logEntry],
        utilizationHistory: nextUtilization,
      };
    },
    []
  );

  // Effect-driven completion side effects (StrictMode-safe, cleanable timer)
  useEffect(() => {
    if (job.state !== 'done' || !job.runId) return;
    if (recordedRunIdsRef.current.has(job.runId)) return;

    recordedRunIdsRef.current.add(job.runId);
    const plan = planRef.current;
    const activeReq = job.activeConfig || config;
    const totalSampled = job.summaries.reduce((a, b) => a + b.sampled, 0);
    const totalKept = job.summaries.reduce((a, b) => a + b.kept, 0);
    const bandwidthSavedPct =
      totalSampled > 0 ? Math.round(((totalSampled - totalKept) / totalSampled) * 100) : 0;

    const record: CachedRunRecord = {
      id: job.runId,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      config: activeReq,
      summaries: job.summaries,
      zones: job.zones,
      network: activeReq.network || job.network || 'vodafone',
      totalSampled,
      totalKept,
      bandwidthSavedPct,
      durationSec: job.elapsedSeconds,
      structuredLogs: job.structuredLogs,
      timeline: plan.timeline,
    };

    const updatedHistory = appendRunHistory(record, runHistoryRef.current);
    setRunHistory(updatedHistory);
    setSelectedRunId(record.id);
    setTimeline(plan.timeline);

    const navTimer = setTimeout(() => {
      setActiveTab((prev) => (prev === 'processing' ? 'complete' : prev));
    }, 250);

    return () => clearTimeout(navTimer);
  }, [
    job.state,
    job.runId,
    job.summaries,
    job.zones,
    job.network,
    job.elapsedSeconds,
    job.structuredLogs,
    job.activeConfig,
    config,
  ]);

  // Main simulation loop for 'running' and idle-CPU decay for 'paused'
  useEffect(() => {
    if (job.state === 'running') {
      const intervalMs = Math.round(650 / (job.speedMultiplier || 1));
      const timer = setInterval(() => {
        setJob((prev) => {
          if (prev.state !== 'running') return prev;
          return advanceOneSimulationStep(prev, false);
        });
      }, intervalMs);

      return () => clearInterval(timer);
    }

    if (job.state === 'paused') {
      const idleTimer = setInterval(() => {
        setJob((prev) => {
          if (prev.state !== 'paused') return prev;
          const hist = prev.utilizationHistory || [];
          const lastPoint = hist[hist.length - 1] || { time: '0.0s', cpu: 30, memory: 45 };
          if (lastPoint.cpu <= 15) return prev;

          const decayedCpu = Math.max(13, Math.round(lastPoint.cpu * 0.65));
          return {
            ...prev,
            utilizationHistory: [
              ...hist.slice(0, -1),
              {
                ...lastPoint,
                cpu: decayedCpu,
              },
            ],
          };
        });
      }, 450);

      return () => clearInterval(idleTimer);
    }
  }, [job.state, job.speedMultiplier, advanceOneSimulationStep]);

  // Stable config change callback
  const handleConfigChange = useCallback((updated: ExtractRequest) => {
    setConfig(updated);
    saveCachedConfig(updated);
  }, []);

  // Start a new extraction run with dynamic plan
  const startExtraction = useCallback(
    (req: ExtractRequest) => {
      saveCachedConfig(req);
      setConfig(req);

      const dynamicPlan = buildDynamicSimulationPlan(req);
      planRef.current = dynamicPlan;

      const network = (req.network || 'vodafone').toLowerCase();
      const runId = `run-${Date.now()}`;
      const initialLog = createLogEntry(
        'SYS',
        'daemon',
        `Starting extraction pipeline simulation (carrier=${network.toUpperCase()}, sampling=${
          req.sampling || 'frames_30'
        })`,
        0.0
      );

      const newJob: JobState = {
        runId,
        state: 'running',
        progress: 0.05,
        video: 'Initializing Pipeline...',
        network,
        zones: dynamicPlan.zones,
        error: null,
        summaries: dynamicPlan.summaries,
        logs: [initialLog.message],
        structuredLogs: [initialLog],
        stepIndex: 0,
        totalSteps: dynamicPlan.steps.length,
        elapsedSeconds: 0,
        speedMultiplier: job.speedMultiplier || 1,
        activeConfig: req,
        utilizationHistory: [{ time: '0.0s', cpu: 34, memory: 28 }],
      };

      setJob(newJob);
      handleSelectTab('processing');
    },
    [job.speedMultiplier, handleSelectTab]
  );

  // Auto-start demo simulation once when ?autoRun=1 is supplied in an embed URL
  useEffect(() => {
    if (!embedRuntime.autoRun || hasAutoRunRef.current) return;
    hasAutoRunRef.current = true;
    startExtraction(config);
  }, [embedRuntime.autoRun, config, startExtraction]);

  // Enforce GDPR consent preference changes in real time
  const handleUpdateConsent = useCallback(
    (decision: 'accepted' | 'essential') => {
      const updated = saveConsentPreferences(decision);
      setConsent(updated);
      if (decision === 'accepted') {
        saveCachedConfig(config);
        if (job.state === 'running' || job.state === 'paused' || job.state === 'done') {
          saveCachedJobState(job);
        }
      }
    },
    [config, job]
  );

  // Launch an interactive live preview of the chromeless GitHub Pages embed mode
  const handleStartChromelessPreview = useCallback(
    (view: EmbedViewId, autoRun: boolean, bar: boolean) => {
      setPreviewOverride({ chromeless: true, showEmbedBar: bar });
      if (autoRun) {
        startExtraction(config);
      } else {
        handleSelectTab(view);
      }
    },
    [config, startExtraction, handleSelectTab]
  );

  const handleExitChromelessPreview = useCallback(() => {
    setPreviewOverride(null);
    handleSelectTab('embed');
  }, [handleSelectTab]);

  // Pause active extraction
  const handlePauseJob = () => {
    setJob((prev) => {
      if (prev.state !== 'running') return prev;
      const pauseLog = createLogEntry(
        'SYS',
        'scheduler',
        `Pipeline paused by user at ${Math.round(prev.progress * 100)}% — worker threads suspended, timers frozen`,
        prev.elapsedSeconds
      );
      const hist = prev.utilizationHistory || [];
      const lastMem = hist[hist.length - 1]?.memory ?? 48;
      return {
        ...prev,
        state: 'paused',
        logs: [...prev.logs, pauseLog.message],
        structuredLogs: [...prev.structuredLogs, pauseLog],
        utilizationHistory: [
          ...hist,
          {
            time: `${prev.elapsedSeconds.toFixed(1)}s (P)`,
            cpu: 14,
            memory: lastMem,
          },
        ].slice(-16),
      };
    });
  };

  // Resume paused extraction
  const handleResumeJob = () => {
    setJob((prev) => {
      if (prev.state !== 'paused') return prev;
      const resumeLog = createLogEntry(
        'SYS',
        'scheduler',
        `Pipeline resumed at ${Math.round(prev.progress * 100)}% (speed=${prev.speedMultiplier}x)`,
        prev.elapsedSeconds
      );
      return {
        ...prev,
        state: 'running',
        logs: [...prev.logs, resumeLog.message],
        structuredLogs: [...prev.structuredLogs, resumeLog],
      };
    });
  };

  // Single-step while paused
  const handleStepForward = () => {
    setJob((prev) => {
      if (prev.state !== 'paused') return prev;
      return advanceOneSimulationStep(prev, true);
    });
  };

  // Change speed multiplier
  const handleChangeSpeed = (speed: 0.5 | 1 | 2) => {
    setJob((prev) => {
      const speedLog = createLogEntry(
        'SYS',
        'scheduler',
        `Simulation speed multiplier set to ${speed}x`,
        prev.elapsedSeconds
      );
      return {
        ...prev,
        speedMultiplier: speed,
        logs: [...prev.logs, speedLog.message],
        structuredLogs: [...prev.structuredLogs, speedLog],
      };
    });
  };

  // Cancel / Abort extraction
  const handleCancelJob = () => {
    clearCachedJobState();
    setJob(createIdleJob(config));
    handleSelectTab('welcome');
  };

  // Run pipeline simulation using current config
  const handleRunSimulation = () => {
    startExtraction(config);
  };

  // Inspect a cached historical run
  const handleInspectCachedRun = (record: CachedRunRecord) => {
    recordedRunIdsRef.current.add(record.id);
    setSelectedRunId(record.id);
    setConfig(record.config);
    setTimeline(record.timeline);
    setJob((prev) => ({
      ...prev,
      runId: record.id,
      state: 'done',
      progress: 1.0,
      video: null,
      network: record.network,
      zones: record.zones,
      summaries: record.summaries,
      structuredLogs: record.structuredLogs,
      logs: record.structuredLogs.map((l) => l.message),
      activeConfig: record.config,
    }));
    handleSelectTab('complete');
  };

  // Clear run history cache
  const handleClearHistory = () => {
    clearRunHistory();
    setRunHistory([]);
    setSelectedRunId('');
  };

  // Delete all local data (GDPR Art. 17 erasure control)
  const handleDeleteAllLocalData = () => {
    clearAllCachedData();
    const defaults = { ...DEFAULT_EXTRACT_REQUEST };
    setConsent({ ...DEFAULT_CONSENT });
    setConfig(defaults);
    setRunHistory([]);
    setSelectedRunId('');
    recordedRunIdsRef.current.clear();
    const defaultPlan = buildDynamicSimulationPlan(defaults);
    planRef.current = defaultPlan;
    setTimeline(defaultPlan.timeline);
    setJob(createIdleJob(defaults));
    handleSelectTab('welcome');
  };

  return (
    <div className="min-h-[100dvh] bg-[#0d1117] text-[#e6edf3] flex flex-col font-sans">
      {!isChromeless && (
        <Header
          currentTab={activeTab}
          onSelectTab={handleSelectTab}
          onOpenLegal={handleOpenLegal}
          jobState={job.state}
          progressPct={Math.round(job.progress * 100)}
        />
      )}

      {previewOverride && (
        <div className="fixed top-3 right-3 z-50 flex items-center gap-2 rounded-xl bg-[#161b22]/95 border border-[#58a6ff]/50 shadow-xl backdrop-blur-md px-3 py-2 text-xs">
          <span className="text-[#8b949e] hidden sm:inline">Chromeless Embed Preview</span>
          <button
            type="button"
            onClick={handleExitChromelessPreview}
            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#58a6ff] text-[#04121f] font-semibold hover:bg-[#79b8ff] transition-colors flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit Preview</span>
          </button>
        </div>
      )}

      <main
        className={
          isChromeless
            ? 'flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 py-3 sm:py-4 px-safe'
            : 'flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-4 pt-4 sm:pt-8 pb-24 md:pb-8 px-safe'
        }
      >
        {activeTab === 'welcome' && (
          <WelcomeScreen
            onRunSimulation={handleRunSimulation}
            onConfigure={() => handleSelectTab('configure')}
            onReview={() => handleSelectTab('review')}
            onSelectTab={handleSelectTab}
            activeJob={job}
            runHistory={runHistory}
            onInspectCachedRun={handleInspectCachedRun}
            onClearHistory={handleClearHistory}
          />
        )}

        {activeTab === 'configure' && (
          <ConfigureScreen
            initialConfig={config}
            onConfigChange={handleConfigChange}
            onResetConfig={() => {
              const reset = resetCachedConfig();
              setConfig(reset);
            }}
            onBack={() => handleSelectTab('welcome')}
            onStartExtraction={startExtraction}
            isLoading={job.state === 'running'}
          />
        )}

        {activeTab === 'processing' && (
          <ProcessingScreen
            job={job}
            onPause={handlePauseJob}
            onResume={handleResumeJob}
            onStepForward={handleStepForward}
            onChangeSpeed={handleChangeSpeed}
            onCancel={handleCancelJob}
          />
        )}

        {activeTab === 'complete' && (
          <CompleteScreen
            summaries={job.summaries}
            zones={job.zones}
            network={job.network}
            error={job.error}
            activeConfig={job.activeConfig || config}
            structuredLogs={job.structuredLogs}
            runHistory={runHistory}
            selectedRunId={selectedRunId}
            onSelectCachedRun={handleInspectCachedRun}
            onBackToDashboard={() => handleSelectTab('welcome')}
            onReviewFootage={() => handleSelectTab('review')}
            onViewGallery={() => handleSelectTab('gallery')}
            onViewRoute={() => handleSelectTab('route')}
            onStartOver={() => handleSelectTab('configure')}
          />
        )}

        {activeTab === 'review' && (
          <ReviewScreen
            onBack={() => handleSelectTab('welcome')}
            initialTimeline={timeline}
          />
        )}

        {activeTab === 'gallery' && (
          <GalleryScreen onBack={() => handleSelectTab('welcome')} />
        )}

        {activeTab === 'route' && (
          <RouteMapScreen onBack={() => handleSelectTab('welcome')} />
        )}

        {activeTab === 'cloud' && (
          <CloudScreen onBack={() => handleSelectTab('welcome')} />
        )}

        {activeTab === 'embed' && (
          <EmbedSettingsScreen
            onBack={() => handleSelectTab('welcome')}
            consent={consent}
            onOpenLegal={handleOpenLegal}
            onStartChromelessPreview={handleStartChromelessPreview}
          />
        )}
      </main>

      {isChromeless && showEmbedBar && !previewOverride && (
        <div className="fixed bottom-3 right-3 z-40 flex items-center gap-2 rounded-xl bg-[#161b22]/90 border border-[#30363d] backdrop-blur-md px-2.5 py-1.5 text-[11px] text-[#8b949e] shadow-lg">
          <button
            type="button"
            onClick={() => handleOpenLegal('privacy')}
            className="inline-flex items-center gap-1 min-h-[32px] px-2 rounded-lg hover:text-[#e6edf3] hover:bg-[#30363d]/40 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#3fb950]" />
            <span>Legal &amp; Privacy</span>
          </button>
          <span aria-hidden="true" className="text-[#30363d]">
            |
          </span>
          <a
            href={fullAppHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 min-h-[32px] px-2 rounded-lg text-[#58a6ff] hover:bg-[#58a6ff]/10 transition-colors"
          >
            <span>Open Full App</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {!isChromeless && (
        <footer className="hidden md:block border-t border-[#30363d]/80 py-4 px-4 text-center text-xs text-[#8b949e]">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5">
            <span>
              Cloud Optimised DashCam · v1.0.0 · Published by Ikram Choudhury
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleOpenLegal('privacy')}
              className="text-[#58a6ff] hover:underline cursor-pointer"
            >
              Privacy Policy
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleOpenLegal('terms')}
              className="text-[#58a6ff] hover:underline cursor-pointer"
            >
              Terms &amp; Safety
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleOpenLegal('consent')}
              className="text-[#58a6ff] hover:underline cursor-pointer"
            >
              Storage &amp; Consent
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleOpenLegal('licenses')}
              className="text-[#58a6ff] hover:underline cursor-pointer"
            >
              Licenses
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleSelectTab('embed')}
              className="text-[#58a6ff] hover:underline cursor-pointer"
            >
              Portfolio Embed
            </button>
          </div>
        </footer>
      )}

      {!isChromeless && (
        <MobileBottomNav
          currentTab={activeTab}
          onSelectTab={handleSelectTab}
          onOpenLegal={handleOpenLegal}
          jobState={job.state}
          progressPct={Math.round(job.progress * 100)}
        />
      )}

      <OfflineIndicator />

      <ConsentBanner
        visible={!embedRuntime.isEmbedded && !isChromeless && consent.decision === 'unset'}
        onAcceptAll={() => handleUpdateConsent('accepted')}
        onEssentialOnly={() => handleUpdateConsent('essential')}
        onManagePreferences={() => handleOpenLegal('consent')}
      />

      <PrivacyModal
        isOpen={legalModal.open}
        initialTab={legalModal.tab}
        consent={consent}
        onUpdateConsent={handleUpdateConsent}
        onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
        onDeleteAllLocalData={handleDeleteAllLocalData}
      />
    </div>
  );
}

export default App;
