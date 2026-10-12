import { Platform } from "react-native";

/**
 * Configuración general para consumir la API de ruido (noise_recopiler_api).
 * Todo lo que sea "cómo se habla con la API" vive aquí: URL base, rutas,
 * timeouts, política de reintentos y límites del contrato.
 */

/** URL base de la API, p. ej. `http://localhost:3000`. */
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";

/** La clave es opcional mientras el servidor no requiera autenticación. */
export const API_KEY = process.env.EXPO_PUBLIC_API_KEY ?? "";

/**
 * El emulador de Android alcanza la máquina anfitriona en 10.0.2.2, así que
 * `localhost` allí apunta al propio emulador. Solo se reescriben los hosts de
 * loopback: una IP de LAN explícita (dispositivo físico) se respeta tal cual.
 */
function resolveApiUrl(baseUrl: string): string {
  const url = new URL(baseUrl);
  const isLoopback = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (Platform.OS !== "android" || !isLoopback) {
    return baseUrl.replace(/\/+$/, "");
  }
  url.hostname = "10.0.2.2";
  return url.toString().replace(/\/+$/, "");
}

export const API_URL = resolveApiUrl(API_BASE_URL);

/** Rutas públicas de la API (todo cuelga de `/api`). */
export const API_PATHS = {
  saveAudioRecord: "/api/save-audio-record",
} as const;

/** Una petición colgada dejaría la UI en "Enviando..." para siempre. */
export const REQUEST_TIMEOUT_MS = 10_000;

/** Intentos totales, incluido el primero. */
export const MAX_ATTEMPTS = 3;
export const RETRY_BASE_DELAY_MS = 500;

/**
 * Fallas transitorias del servidor o de la pasarela, frente a un payload que
 * enviamos mal (400/404/409), que reintentar solo repetiría.
 */
export const RETRYABLE_STATUSES: ReadonlySet<number> = new Set([
  408, 425, 429, 500, 502, 503, 504,
]);

/**
 * Límites del contrato que la API valida con Zod
 * (`src/app/schemas/save-audio-record.schema.ts`). Se comprueban en el cliente
 * para no gastar una medición completa en un 400 previsible.
 */
export const API_LIMITS = {
  studentIdMaxLength: 50,
  authHashMaxLength: 64,
  decibels: { min: -160, max: 150 } as const,
  maxRecordingDurationMs: 300_000,
} as const;
