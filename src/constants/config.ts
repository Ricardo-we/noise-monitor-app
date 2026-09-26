import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra ?? {};

export const NEON_BASE_URL =
  extra.neonBaseUrl ?? 'https://ep-xxxxxx.region.aws.neon.tech/dbname';
export const APP_SECRET = extra.appSecret ?? 'cambia-esto-en-produccion';
export const MAX_RECORDING_DURATION_MS = 30_000;
export const STUDENT_ID_STORAGE_KEY = '@noise_monitor_student_id';
export const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';
export const DEVICE_MODEL = Constants.deviceModel ?? Constants.osName ?? 'desconocido';

/**
 * Neon base URLs look like https://ep-xxx.<region>.aws.neon.tech/<db>.
 * The Auth and Data API hosts are the bare host with `neonauth` / `apirest`
 * inserted after the first label; the paths are NOT appended to the bare host.
 */
function deriveNeonUrls(baseUrl: string): { auth: string; dataApi: string } {
  const url = new URL(baseUrl);
  const labels = url.hostname.split('.');
  if (labels.length < 3) {
    throw new Error(
      `NEON_BASE_URL inválido: "${url.hostname}" necesita al menos 3 etiquetas (ej. ep-xxx.region.tld).`,
    );
  }
  const [first, ...rest] = labels;
  const basePath = url.pathname.replace(/\/+$/, '');
  const host = (label: string) => `${url.protocol}//${[first, label, ...rest].join('.')}${basePath}`;
  return { auth: `${host('neonauth')}/auth`, dataApi: `${host('apirest')}/rest/v1` };
}

const NEON_URLS = deriveNeonUrls(NEON_BASE_URL);

export const NEON_AUTH_URL = NEON_URLS.auth;
export const NEON_DATA_API_URL = NEON_URLS.dataApi;
