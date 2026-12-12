import React, { useEffect, useRef } from 'react';

interface AudioWaveformProps {
  mode: 'recording' | 'playing';
  stream?: MediaStream | null;
  active: boolean;
}

export const AudioWaveform: React.FC<AudioWaveformProps> = ({
  mode,
  stream,
  active,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let audioCtx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let source: MediaStreamAudioSourceNode | null = null;
    let dataArray: Uint8Array<ArrayBuffer> | null = null;

    if (mode === 'recording' && stream) {
      try {
        audioCtx = new AudioContext();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);
        dataArray = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      } catch {
        analyser = null;
      }
    }

    const barCount = 28;
    const phaseOffset = { value: 0 };

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const cssW = canvas.clientWidth || 240;
      const cssH = canvas.clientHeight || 32;
      if (canvas.width !== cssW * dpr || canvas.height !== cssH * dpr) {
        canvas.width = cssW * dpr;
        canvas.height = cssH * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const isDark = document.documentElement.classList.contains('dark');
      const fillStyle =
        mode === 'recording'
          ? isDark
            ? '#f87171'
            : '#dc2626'
          : isDark
            ? '#38bdf8'
            : '#2563eb';
      ctx.fillStyle = fillStyle;

      if (analyser && dataArray) {
        analyser.getByteFrequencyData(dataArray);
      }

      phaseOffset.value += 0.14;
      const gap = 3;
      const barWidth = Math.max(2, (cssW - gap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i += 1) {
        let ratio = 0.2;
        if (analyser && dataArray) {
          const binIdx = Math.min(
            dataArray.length - 1,
            Math.floor((i / barCount) * dataArray.length)
          );
          ratio = Math.max(0.14, dataArray[binIdx] / 255);
        } else {
          const wave =
            Math.sin(phaseOffset.value + i * 0.45) * 0.35 +
            Math.cos(phaseOffset.value * 0.7 - i * 0.25) * 0.25;
          ratio = Math.max(0.18, Math.min(0.95, 0.48 + wave));
        }

        const barH = Math.max(4, ratio * (cssH - 4));
        const x = i * (barWidth + gap);
        const y = (cssH - barH) / 2;

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (source) source.disconnect();
      if (audioCtx) {
        void audioCtx.close().catch(() => {});
      }
    };
  }, [active, mode, stream]);

  if (!active) return null;

  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-800 dark:bg-[#111827]"
      aria-live="polite"
    >
      <span
        className={`text-xs font-medium whitespace-nowrap ${
          mode === 'recording'
            ? 'text-red-600 dark:text-red-400'
            : 'text-slate-700 dark:text-slate-300'
        }`}
      >
        {mode === 'recording' ? 'Listening' : 'Speaking'}
      </span>
      <canvas
        ref={canvasRef}
        className="h-6 w-full flex-1"
        aria-label={
          mode === 'recording'
            ? 'Live microphone audio level'
            : 'AI interviewer speech playback waveform'
        }
      />
    </div>
  );
};
