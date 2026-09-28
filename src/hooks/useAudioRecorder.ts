import { MAX_RECORDING_DURATION_MS } from "@/constants/config";
import { AudioMetrics } from "@/types/noiseReading";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  useAudioRecorderState,
  useAudioRecorder as useExpoRecorder,
  type RecordingOptions,
} from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";

const EMPTY_METRICS: AudioMetrics = {
  minDb: 0,
  maxDb: 0,
  avgDb: 0,
  durationMs: 0,
};
const SAMPLE_INTERVAL_MS = 100;
/** Sized for the longest allowed run, so `samples` never has to drop data. */
const MAX_SAMPLES =
  Math.ceil(MAX_RECORDING_DURATION_MS / SAMPLE_INTERVAL_MS) + 1;
const NO_SIGNAL_ERROR = "No se detectó señal de audio.";

function summarize(samples: number[], durationMs: number): AudioMetrics {
  if (samples.length === 0) return { ...EMPTY_METRICS, durationMs };
  let min = samples[0];
  let max = samples[0];
  let sum = 0;
  for (const s of samples) {
    min = Math.min(min, s);
    max = Math.max(max, s);
    sum += s;
  }
  return { minDb: min, maxDb: max, avgDb: sum / samples.length, durationMs };
}

export interface UseAudioRecorderReturn {
  isRecording: boolean;
  metrics: AudioMetrics;
  /** Starts recording; resolves when the timer expires or `stop()` is called. */
  start: (durationMs: number) => Promise<AudioMetrics>;
  /** Ends the run early. Null when nothing is being recorded. */
  stop: () => Promise<AudioMetrics | null>;
  requestPermissions: () => Promise<boolean>;
}

export function useAudioRecorder(): UseAudioRecorderReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [metrics, setMetrics] = useState<AudioMetrics>(EMPTY_METRICS);

  const samplesRef = useRef<number[]>([]);
  const startTimeRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const meteringRef = useRef<number | undefined>(undefined);
  /**
   * The only authority on whether a run is active. Having one source of truth
   * is what keeps `stop()` idempotent and stops the timer from firing a
   * second `recorder.stop()` after the user already stopped.
   */
  const finishRef = useRef<{
    resolve: (metrics: AudioMetrics) => void;
    reject: (error: Error) => void;
  } | null>(null);

  const recorder = useExpoRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
    numberOfChannels: 1,
  } as RecordingOptions);

  const recorderState = useAudioRecorderState(recorder, SAMPLE_INTERVAL_MS);

  // Track the newest level without re-running the sampler on every change.
  useEffect(() => {
    meteringRef.current = recorderState.metering;
  });

  /**
   * Samples on the clock, not on value change: a steady reading (silence) must
   * still produce one sample per tick, otherwise short runs end up with no
   * data at all and would be stored as three silent zeros.
   */
  useEffect(() => {
    if (!isRecording) return;

    const handle = setInterval(() => {
      const level = meteringRef.current;
      if (level === undefined || level === null) return;

      const samples = samplesRef.current;
      samples.push(level);
      if (samples.length > MAX_SAMPLES) samples.shift();

      setMetrics(summarize(samples, Date.now() - startTimeRef.current));
    }, SAMPLE_INTERVAL_MS);

    return () => clearInterval(handle);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const requestPermissions = useCallback(async (): Promise<boolean> => {
    const { status } = await requestRecordingPermissionsAsync();
    return status === "granted";
  }, []);

  const stop = useCallback(async (): Promise<AudioMetrics | null> => {
    const finish = finishRef.current;
    if (!finish) return null;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    finishRef.current = null;
    setIsRecording(false);

    try {
      await recorder.stop();
      if (samplesRef.current.length === 0) throw new Error(NO_SIGNAL_ERROR);

      const finalMetrics = summarize(
        samplesRef.current,
        Date.now() - startTimeRef.current,
      );
      setMetrics(finalMetrics);
      finish.resolve(finalMetrics);
      return finalMetrics;
    } catch (error) {
      // The `start` promise must always settle, even on failure.
      const failure = error instanceof Error ? error : new Error(String(error));
      finish.reject(failure);
      return null;
    }
  }, [recorder]);

  const start = useCallback(
    async (durationMs: number): Promise<AudioMetrics> => {
      if (finishRef.current) throw new Error("Ya hay una grabación en curso");

      await recorder.prepareToRecordAsync();
      samplesRef.current = [];
      startTimeRef.current = Date.now();
      setMetrics(EMPTY_METRICS);
      setIsRecording(true);
      recorder.record();

      timerRef.current = setTimeout(() => {
        void stop();
      }, durationMs);

      return new Promise<AudioMetrics>((resolve, reject) => {
        finishRef.current = { resolve, reject };
      });
    },
    [recorder, stop],
  );

  return { isRecording, metrics, start, stop, requestPermissions };
}

const DEFAULT_CALIBRATION_OFFSET = 100;
const NO_SIGNAL_THRESHOLD = -160;

function dbfsToSpl(
  dbfs: number,
  offset = DEFAULT_CALIBRATION_OFFSET,
): number | null {
  if (dbfs <= NO_SIGNAL_THRESHOLD) {
    return null;
  }

  return Number((dbfs + offset).toFixed(1));
}
