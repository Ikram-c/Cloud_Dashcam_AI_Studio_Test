import React, { useEffect, useState } from 'react';
import { ArrowLeft, Image as ImageIcon, CheckCircle, Maximize2, X } from 'lucide-react';
import { ExtractedFrameItem } from '../types';
import { INITIAL_EXTRACTED_FRAMES } from '../data/mockData';

interface GalleryScreenProps {
  onBack: () => void;
}

function buildFallbackDataUri(frameIndex: number): string {
  return (
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="#161b22"/><text x="50%" y="50%" fill="#58a6ff" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="14">Extracted Frame #${frameIndex}</text></svg>`
    )
  );
}

export const GalleryScreen: React.FC<GalleryScreenProps> = ({ onBack }) => {
  const [frames] = useState<ExtractedFrameItem[]>(INITIAL_EXTRACTED_FRAMES);
  const [selectedVideo, setSelectedVideo] = useState<string>('all');
  const [activeModalFrame, setActiveModalFrame] = useState<ExtractedFrameItem | null>(null);

  // Lock body scroll and support Escape dismiss while lightbox modal is open
  useEffect(() => {
    if (!activeModalFrame) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveModalFrame(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeModalFrame]);

  const filteredFrames =
    selectedVideo === 'all'
      ? frames
      : frames.filter((f) => f.video.includes(selectedVideo));

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-[#8b949e] hover:text-[#58a6ff] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Dashboard</span>
      </button>

      <div className="rounded-2xl bg-[#161b22] border border-[#30363d] p-4 sm:p-8 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#30363d] pb-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#58a6ff] shrink-0" />
              <span>Extracted Frames &amp; Quality Metrics</span>
            </h2>
            <p className="text-xs text-[#8b949e] mt-1">
              Visual proof of frames that passed blur, exposure, illumination, and duplicate gates.
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <label htmlFor="gallery-video-filter" className="text-xs text-[#8b949e] shrink-0">
              Filter:
            </label>
            <select
              id="gallery-video-filter"
              value={selectedVideo}
              onChange={(e) => setSelectedVideo(e.target.value)}
              className="flex-1 sm:flex-none min-h-[44px] bg-[#0d1117] text-[#e6edf3] border border-[#30363d] rounded-xl px-3 py-1.5 text-base sm:text-xs focus:border-[#58a6ff] focus:outline-none"
            >
              <option value="all">All Videos ({frames.length})</option>
              <option value="083000">08:30 AM Morning Survey (6)</option>
              <option value="120000">12:00 PM Midday Survey (6)</option>
            </select>
          </div>
        </div>

        {/* Frames Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {filteredFrames.map((frame) => (
            <div
              key={frame.id}
              className="group relative rounded-xl bg-[#0d1117] border border-[#30363d] overflow-hidden hover:border-[#58a6ff]/60 transition-all shadow-md flex flex-col"
            >
              <button
                type="button"
                onClick={() => setActiveModalFrame(frame)}
                aria-label={`Inspect frame ${frame.frameIndex} from ${frame.video}`}
                className="relative aspect-[4/3] w-full bg-black overflow-hidden cursor-pointer block text-left"
              >
                <img
                  src={frame.outputPath}
                  alt={`Extracted frame ${frame.frameIndex}`}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.dataset.fallbackApplied) return;
                    img.dataset.fallbackApplied = '1';
                    img.src = buildFallbackDataUri(frame.frameIndex);
                  }}
                />
                <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#161b22]/85 backdrop-blur border border-[#30363d] text-[10px] font-mono text-[#3fb950] flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  <span>KEPT</span>
                </div>
                <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/75 backdrop-blur text-[10px] font-mono text-white">
                  t = {frame.timestampSec.toFixed(1)}s (f#{frame.frameIndex})
                </div>
                <div className="absolute inset-0 bg-[#58a6ff]/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="p-2.5 rounded-full bg-[#161b22]/90 text-white shadow">
                    <Maximize2 className="w-4 h-4" />
                  </span>
                </div>
              </button>

              <div className="p-3 text-xs space-y-2 flex-1 flex flex-col justify-between">
                <div className="font-mono text-[11px] text-[#8b949e] truncate" title={frame.video}>
                  {frame.video}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums bg-[#161b22] p-2 rounded-lg border border-[#30363d]/60">
                  <div>
                    <span className="text-[#8b949e] block text-[10px]">Blur Score:</span>
                    <span className="text-[#58a6ff] font-semibold">
                      {frame.blurScore.toFixed(1)}
                    </span>
                    <span className="text-[9px] text-[#8b949e]"> (&gt;60)</span>
                  </div>
                  <div>
                    <span className="text-[#8b949e] block text-[10px]">Mean Intensity:</span>
                    <span className="text-[#3fb950] font-semibold">
                      {frame.meanIntensity.toFixed(1)}
                    </span>
                    <span className="text-[9px] text-[#8b949e]"> /255</span>
                  </div>
                  <div>
                    <span className="text-[#8b949e] block text-[10px]">Sun Elev:</span>
                    <span className="text-[#d29922] font-semibold">
                      {frame.sunElevationDeg.toFixed(1)}°
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8b949e] block text-[10px]">Illum Conf:</span>
                    <span className="text-[#a371f7] font-semibold">
                      {(frame.illumConfidence * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Accessible Frame Detail Inspection Modal */}
      {activeModalFrame && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="frame-detail-title"
          onClick={() => setActiveModalFrame(null)}
        >
          <div
            className="bg-[#161b22] border border-[#30363d] rounded-t-3xl sm:rounded-2xl max-w-3xl w-full max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-2.5 sm:hidden">
              <div className="w-10 h-1 bg-[#30363d] rounded-full mx-auto" />
            </div>

            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#30363d]">
              <div className="min-w-0 pr-2">
                <h3 id="frame-detail-title" className="font-semibold text-white text-sm truncate">
                  Frame #{activeModalFrame.frameIndex} (t = {activeModalFrame.timestampSec.toFixed(1)}s)
                </h3>
                <p className="text-xs text-[#8b949e] font-mono truncate">
                  {activeModalFrame.video}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalFrame(null)}
                aria-label="Close frame detail"
                className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#8b949e] hover:text-white hover:bg-[#30363d] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-black flex items-center justify-center flex-1 min-h-0 overflow-hidden">
              <img
                src={activeModalFrame.outputPath}
                alt={`Zoomed frame ${activeModalFrame.frameIndex}`}
                className="max-h-[55dvh] max-w-full object-contain rounded"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.dataset.fallbackApplied) return;
                  img.dataset.fallbackApplied = '1';
                  img.src = buildFallbackDataUri(activeModalFrame.frameIndex);
                }}
              />
            </div>

            <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#0d1117] border-t border-[#30363d] text-xs font-mono tabular-nums">
              <div>
                <span className="text-[#8b949e] block text-[10px]">Laplacian Blur</span>
                <span className="text-[#58a6ff] text-sm font-bold">
                  {activeModalFrame.blurScore}
                </span>
              </div>
              <div>
                <span className="text-[#8b949e] block text-[10px]">Pixel Intensity</span>
                <span className="text-[#3fb950] text-sm font-bold">
                  {activeModalFrame.meanIntensity}
                </span>
              </div>
              <div>
                <span className="text-[#8b949e] block text-[10px]">NOAA Solar Elev</span>
                <span className="text-[#d29922] text-sm font-bold">
                  {activeModalFrame.sunElevationDeg}°
                </span>
              </div>
              <div>
                <span className="text-[#8b949e] block text-[10px]">Log Gain</span>
                <span className="text-[#a371f7] text-sm font-bold">
                  {activeModalFrame.logGain.toFixed(4)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
