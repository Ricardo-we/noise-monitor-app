import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra ?? {};

export const APP_SECRET = extra.appSecret ?? 'cambia-esto-en-produccion';
export const MAX_RECORDING_DURATION_MS = 30_000;
export const STUDENT_ID_STORAGE_KEY = '@noise_monitor_student_id';
export const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';
export const DEVICE_MODEL = Constants.deviceModel ?? Constants.osName ?? 'desconocido';
