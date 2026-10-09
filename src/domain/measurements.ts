import {
  AudioMetrics,
  NoiseMetric,
  NoiseReadingPayload,
} from "@/types/noiseReading";

/** What one recording session produces, before it becomes database rows. */
export interface Measurement {
  metrics: AudioMetrics;
  latitude: number;
  longitude: number;
  /** ISO timestamp of when sampling started, not when it finished. */
  recordedAt: string;
}

/** Who and what produced a measurement. */
export interface DeviceContext {
  studentId: string;
  authHash: string;
  deviceModel: string;
  appVersion: string;
}

export type ReadingSummary = Record<NoiseMetric, number>;

/** The persisted average row carries all three aggregate values as context. */
export function toReadings(
  measurement: Measurement,
  context: DeviceContext,
): NoiseReadingPayload[] {
  const { metrics, latitude, longitude, recordedAt } = measurement;

  return [
    {
      timestamp: recordedAt,
      latitude,
      longitude,
      student_id: context.studentId,
      auth_hash: context.authHash,
      domain_data: {
        metric: "avg",
        value_db: metrics.avgDb,
        noise_min_db: metrics.minDb,
        noise_max_db: metrics.maxDb,
        noise_avg_db: metrics.avgDb,
        recording_duration_ms: metrics.durationMs,
        device_model: context.deviceModel,
        app_version: context.appVersion,
      },
    },
  ];
}

/**
 * Every row carries the same aggregate, so any single row is enough to render
 * the summary. This keeps the UI from having to know the row layout.
 */
export function summarizeReadings(
  readings: NoiseReadingPayload[],
): ReadingSummary | null {
  const first = readings[0];
  if (!first) return null;
  const { noise_min_db, noise_max_db, noise_avg_db } = first.domain_data;
  return { min: noise_min_db, max: noise_max_db, avg: noise_avg_db };
}
