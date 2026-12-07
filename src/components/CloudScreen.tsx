import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Server,
  CheckCircle,
  Loader2,
  Copy,
  Download,
  Check,
  Info,
  Code2,
} from 'lucide-react';
import { CloudJobRequest, CloudJobStatus } from '../types';
import { CLOUD_MACHINE_TYPES } from '../data/mockData';
import { copyTextSafely, exportFileSafely } from '../utils/exportHelpers';

interface CloudScreenProps {
  onBack: () => void;
}

export const CloudScreen: React.FC<CloudScreenProps> = ({ onBack }) => {
  const [form, setForm] = useState<CloudJobRequest>({
    project: 'dashcam-survey-prod',
    region: 'europe-west1',
    stagingBucket: 'gs://dashcam-pipeline-artifacts',
    imageUri: 'europe-west1-docker.pkg.dev/dashcam-survey-prod/dashcam/pipeline:v1.0',
    machineType: CLOUD_MACHINE_TYPES[0],
    jobName: 'dashcam-survey-batch',
    videosUri: 'gs://dashcam-raw-footage/2024-03-15',
    gpxUri: 'gs://dashcam-telemetry/tracks/day1.gpx',
  });

  const [status, setStatus] = useState<CloudJobStatus>({ state: 'idle' });
  const [showSpecPreview, setShowSpecPreview] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clean up pending timer on unmount to prevent state updates on unmounted component
  useEffect(() => {
    return () => {
      if (submitTimerRef.current) {
        clearTimeout(submitTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!copyFeedback) return;
    const t = setTimeout(() => setCopyFeedback(null), 1800);
    return () => clearTimeout(t);
  }, [copyFeedback]);

  useEffect(() => {
    if (!exportFeedback) return;
    const t = setTimeout(() => setExportFeedback(null), 2000);
    return () => clearTimeout(t);
  }, [exportFeedback]);

  const buildJobSpecJson = (jobName: string) =>
    JSON.stringify(
      {
        displayName: jobName,
        mode: 'local-simulation',
        project: form.project,
        region: form.region,
        stagingBucket: form.stagingBucket,
        jobSpec: {
          workerPoolSpecs: [
            {
              machineSpec: {
                machineType: form.machineType,
              },
              replicaCount: 1,
              containerSpec: {
                imageUri: form.imageUri,
                args: [
                  `--videos=${form.videosUri}`,
                  `--gpx=${form.gpxUri}`,
                  `--output=${form.stagingBucket}/outputs/${jobName}/`,
                ],
              },
            },
          ],
        },
      },
      null,
      2
    );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitTimerRef.current) clearTimeout(submitTimerRef.current);
    setStatus({ state: 'submitting' });

    submitTimerRef.current = setTimeout(() => {
      const generatedJobName = `${form.jobName}-${Date.now().toString().slice(-6)}`;
      setStatus({
        state: 'submitted',
        detail: {
          job_name: generatedJobName,
          console_url: '',
          outputs_uri: `${form.stagingBucket}/outputs/${generatedJobName}/`,
        },
      });
      setShowSpecPreview(true);
    }, 1400);
  };

  const handleCopySpec = async () => {
    if (!status.detail) return;
    const ok = await copyTextSafely(buildJobSpecJson(status.detail.job_name));
    setCopyFeedback(ok ? 'Spec Copied' : 'Unavailable');
  };

  const handleExportSpec = async () => {
    if (!status.detail) return;
    const outcome = await exportFileSafely(
      `${status.detail.job_name}-vertex-spec.json`,
      buildJobSpecJson(status.detail.job_name),
      'application/json'
    );
    if (outcome === 'shared') setExportFeedback('Shared');
    else if (outcome === 'downloaded') setExportFeedback('Saved JSON');
    else if (outcome === 'copied') setExportFeedback('Copied JSON');
    else setExportFeedback('Failed');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-[#8b949e] hover:text-[#58a6ff] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Dashboard</span>
      </button>

      <div className="rounded-2xl bg-[#161b22] border border-[#30363d] p-5 sm:p-8 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#30363d] pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#58a6ff]/10 text-[#58a6ff] flex items-center justify-center shrink-0">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                Vertex AI Job Spec Builder
              </h2>
              <p className="text-xs text-[#8b949e] mt-0.5">
                Configure and generate Google Cloud Vertex AI Custom Job manifests locally.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-[#d29922]/15 text-[#d29922] border border-[#d29922]/40">
            Local Simulation Mode
          </span>
        </div>

        {/* Clear Store-Compliant Disclosure Banner */}
        <div className="mb-5 p-3.5 rounded-xl bg-[#0d1117] border border-[#30363d] flex items-start gap-2.5 text-xs text-[#8b949e]">
          <Info className="w-4 h-4 text-[#58a6ff] shrink-0 mt-0.5" />
          <span>
            Runs offline on your device without requiring Google Cloud credentials. Generates a
            ready-to-use Vertex AI Custom Job specification JSON that you can inspect, copy, or
            export to your deployment CLI.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="gcp-project" className="block text-xs font-medium text-[#8b949e] mb-1.5">
                GCP Project ID
              </label>
              <input
                id="gcp-project"
                type="text"
                required
                value={form.project}
                onChange={(e) => setForm({ ...form, project: e.target.value })}
                className="w-full min-h-[44px] bg-[#0d1117] text-[#e6edf3] border border-[#30363d] rounded-xl px-3 py-2 text-base sm:text-xs font-mono focus:border-[#58a6ff] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="gcp-region" className="block text-xs font-medium text-[#8b949e] mb-1.5">
                Cloud Region
              </label>
              <input
                id="gcp-region"
                type="text"
                required
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                className="w-full min-h-[44px] bg-[#0d1117] text-[#e6edf3] border border-[#30363d] rounded-xl px-3 py-2 text-base sm:text-xs font-mono focus:border-[#58a6ff] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="gcp-bucket" className="block text-xs font-medium text-[#8b949e] mb-1.5">
                Staging Cloud Storage Bucket
              </label>
              <input
                id="gcp-bucket"
                type="text"
                required
                value={form.stagingBucket}
                onChange={(e) => setForm({ ...form, stagingBucket: e.target.value })}
                className="w-full min-h-[44px] bg-[#0d1117] text-[#e6edf3] border border-[#30363d] rounded-xl px-3 py-2 text-base sm:text-xs font-mono focus:border-[#58a6ff] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="gcp-image" className="block text-xs font-medium text-[#8b949e] mb-1.5">
                Container Image (Artifact Registry)
              </label>
              <input
                id="gcp-image"
                type="text"
                required
                value={form.imageUri}
                onChange={(e) => setForm({ ...form, imageUri: e.target.value })}
                className="w-full min-h-[44px] bg-[#0d1117] text-[#e6edf3] border border-[#30363d] rounded-xl px-3 py-2 text-base sm:text-xs font-mono focus:border-[#58a6ff] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="gcp-machine" className="block text-xs font-medium text-[#8b949e] mb-1.5">
                Vertex Machine Type
              </label>
              <select
                id="gcp-machine"
                value={form.machineType}
                onChange={(e) => setForm({ ...form, machineType: e.target.value })}
                className="w-full min-h-[44px] bg-[#0d1117] text-[#e6edf3] border border-[#30363d] rounded-xl px-3 py-2 text-base sm:text-xs focus:border-[#58a6ff] focus:outline-none"
              >
                {CLOUD_MACHINE_TYPES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="gcp-job-name" className="block text-xs font-medium text-[#8b949e] mb-1.5">
                Custom Job Name Prefix
              </label>
              <input
                id="gcp-job-name"
                type="text"
                required
                value={form.jobName}
                onChange={(e) => setForm({ ...form, jobName: e.target.value })}
                className="w-full min-h-[44px] bg-[#0d1117] text-[#e6edf3] border border-[#30363d] rounded-xl px-3 py-2 text-base sm:text-xs font-mono focus:border-[#58a6ff] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="gcp-videos-uri" className="block text-xs font-medium text-[#8b949e] mb-1.5">
                Footage gs:// Prefix (Optional)
              </label>
              <input
                id="gcp-videos-uri"
                type="text"
                value={form.videosUri}
                onChange={(e) => setForm({ ...form, videosUri: e.target.value })}
                placeholder="gs://my-bucket/footage/2026-08-01"
                className="w-full min-h-[44px] bg-[#0d1117] text-[#e6edf3] border border-[#30363d] rounded-xl px-3 py-2 text-base sm:text-xs font-mono focus:border-[#58a6ff] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="gcp-gpx-uri" className="block text-xs font-medium text-[#8b949e] mb-1.5">
                GPX Track gs:// URI (Optional)
              </label>
              <input
                id="gcp-gpx-uri"
                type="text"
                value={form.gpxUri}
                onChange={(e) => setForm({ ...form, gpxUri: e.target.value })}
                placeholder="gs://my-bucket/tracks/day1.gpx"
                className="w-full min-h-[44px] bg-[#0d1117] text-[#e6edf3] border border-[#30363d] rounded-xl px-3 py-2 text-base sm:text-xs font-mono focus:border-[#58a6ff] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#30363d] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#8b949e]">
              Outputs a valid <code className="font-mono text-[#e6edf3]">CustomJob</code> JSON spec for gcloud CLI
            </div>
            <button
              type="submit"
              disabled={status.state === 'submitting'}
              className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#58a6ff] text-[#04121f] font-semibold text-sm hover:bg-[#79b8ff] transition-all cursor-pointer disabled:opacity-50"
            >
              {status.state === 'submitting' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Job Spec...</span>
                </>
              ) : (
                <>
                  <Server className="w-4 h-4" />
                  <span>Simulate &amp; Build Job Spec</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Status display */}
        {status.state === 'submitting' && (
          <div className="mt-6 p-4 rounded-xl bg-[#58a6ff]/10 border border-[#58a6ff]/30 text-xs text-[#58a6ff] flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin shrink-0" />
            <div>
              <div className="font-semibold">Validating parameters and building Vertex AI manifest…</div>
              <div className="text-[11px] text-[#8b949e] mt-0.5 break-all">
                Target staging bucket: {form.stagingBucket}
              </div>
            </div>
          </div>
        )}

        {status.state === 'submitted' && status.detail && (
          <div className="mt-6 p-4 rounded-xl bg-[#3fb950]/10 border border-[#3fb950]/30 text-xs space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <CheckCircle className="w-5 h-5 text-[#3fb950] shrink-0" />
              <span>Simulated Vertex Job Manifest Ready</span>
            </div>
            <div className="font-mono text-[11px] text-[#e6edf3] break-all">
              Job Name: <span className="font-bold text-[#58a6ff]">{status.detail.job_name}</span>
            </div>
            <div className="font-mono text-[11px] text-[#8b949e] break-all">
              Outputs URI: <span className="text-[#e6edf3]">{status.detail.outputs_uri}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowSpecPreview((v) => !v)}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-xs font-medium text-[#e6edf3] cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5 text-[#58a6ff]" />
                <span>{showSpecPreview ? 'Hide Spec JSON' : 'Inspect Spec JSON'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopySpec}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-xs font-medium text-[#e6edf3] cursor-pointer"
              >
                {copyFeedback ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#3fb950]" />
                    <span>{copyFeedback}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#8b949e]" />
                    <span>Copy JSON</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleExportSpec}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#3fb950]/20 hover:bg-[#3fb950]/30 text-xs font-medium text-[#3fb950] cursor-pointer"
              >
                {exportFeedback ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{exportFeedback}</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Spec</span>
                  </>
                )}
              </button>
            </div>

            {showSpecPreview && (
              <pre className="p-3 rounded-xl bg-[#0d1117] border border-[#30363d] text-[11px] font-mono text-[#e6edf3] overflow-x-auto max-h-64">
                {buildJobSpecJson(status.detail.job_name)}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
