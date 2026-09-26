export type NoiseMetric = 'min' | 'max' | 'avg';

export interface NoiseReadingPayload {
  timestamp: string;
  latitude: number;
  longitude: number;
  student_id: string;
  auth_hash: string;
  domain_data: {
    /** Which of the three readings this row carries. */
    metric: NoiseMetric;
    /** The value of `metric`, duplicated here so a row is self-describing. */
    value_db: number;
    noise_min_db: number;
    noise_max_db: number;
    noise_avg_db: number;
    recording_duration_ms: number;
    device_model: string;
    app_version: string;
  };
}

export interface AudioMetrics {
  minDb: number;
  maxDb: number;
  avgDb: number;
  durationMs: number;
}
