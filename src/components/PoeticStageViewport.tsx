import React, { useEffect, useRef } from 'react';
import { PoeticSceneConfig } from '../types/story';
import { renderPoeticFrame } from '../poetic/poeticRenderer';
import { studioAudio } from '../three/audio';

interface PoeticStageViewportProps {
  sceneConfig: PoeticSceneConfig;
  sceneElapsed: number;
  isPlaying: boolean;
  isExporting: boolean;
  exportQueue: PoeticSceneConfig[] | null;
  onExportProgress: (pct: number) => void;
  onExportComplete: (blobUrl: string) => void;
  onExportError: (msg: string) => void;
}

export const PoeticStageViewport: React.FC<PoeticStageViewportProps> = ({
  sceneConfig,
  sceneElapsed,
  isPlaying,
  isExporting,
  exportQueue,
  onExportProgress,
  onExportComplete,
  onExportError,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef(sceneConfig);
  const isPlayingRef = useRef(isPlaying);
  const elapsedRef = useRef(sceneElapsed);

  sceneRef.current = sceneConfig;
  isPlayingRef.current = isPlaying;
  elapsedRef.current = sceneElapsed;

  // Live 60fps canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let startTs = performance.now();

    const loop = (now: number) => {
      if (!isExporting) {
        const t = isPlayingRef.current
          ? elapsedRef.current + (now - startTs) / 1000
          : (now - startTs) / 1000;
        renderPoeticFrame(ctx, 720, 1280, sceneRef.current, t);
        if (!isPlayingRef.current) {
          // keep subtle ambient animation alive even while paused
        } else {
          startTs = now;
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isExporting]);

  // WebM Export loop for 2D Poetic Theatre
  useEffect(() => {
    if (!isExporting || !exportQueue || exportQueue.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;

    const runExport = async () => {
      try {
        const videoStream = canvas.captureStream(30);
        const audioStream = studioAudio.getStream();
        const tracks = [
          ...videoStream.getVideoTracks(),
          ...(audioStream ? audioStream.getAudioTracks() : []),
        ];
        const combined = new MediaStream(tracks);
        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
          ? 'video/webm;codecs=vp9,opus'
          : 'video/webm';

        const recorder = new MediaRecorder(combined, {
          mimeType,
          videoBitsPerSecond: 3_500_000,
        });
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        const finished = new Promise<string>((resolve) => {
          recorder.onstop = () => {
            const blob = new Blob(chunks, { type: mimeType });
            resolve(URL.createObjectURL(blob));
          };
        });

        recorder.start(200);

        const totalDuration = exportQueue.reduce((s, item) => s + item.durationSec, 0);
        let done = 0;

        for (let i = 0; i < exportQueue.length; i++) {
          if (cancelled) break;
          const sc = exportQueue[i];
          studioAudio.playPoeticPhrase(sc.durationSec);
          if (sc.audioDataUrl) {
            void studioAudio.playDataUrl(sc.audioDataUrl);
          }

          const start = performance.now();
          const durMs = sc.durationSec * 1000;

          while (!cancelled) {
            const elapsedMs = performance.now() - start;
            if (elapsedMs >= durMs) break;
            const elapsedSec = elapsedMs / 1000;

            renderPoeticFrame(ctx, 720, 1280, sc, elapsedSec);

            const pct = Math.min(99, Math.round(((done + elapsedSec) / totalDuration) * 100));
            onExportProgress(pct);
            await new Promise((r) => setTimeout(r, 33));
          }
          done += sc.durationSec;
        }

        studioAudio.stopVoice();
        recorder.stop();
        const url = await finished;
        if (!cancelled) {
          onExportProgress(100);
          onExportComplete(url);
        }
      } catch (err) {
        if (!cancelled) {
          onExportError(err instanceof Error ? err.message : 'Eksportda xatolik.');
        }
      }
    };

    void runExport();
    return () => {
      cancelled = true;
    };
  }, [isExporting, exportQueue, onExportProgress, onExportComplete, onExportError]);

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <div className="relative aspect-[9/16] h-full max-h-[680px] w-auto rounded-[28px] overflow-hidden border border-white/15 bg-[#090B10] shadow-2xl">
        <canvas
          ref={canvasRef}
          width={720}
          height={1280}
          className="w-full h-full block"
        />
      </div>
    </div>
  );
};
