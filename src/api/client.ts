import { SaveAudioRecordError } from "@/types/noiseReading";
import {
  API_URL,
  API_KEY,
  MAX_ATTEMPTS,
  REQUEST_TIMEOUT_MS,
  RETRYABLE_STATUSES,
  RETRY_BASE_DELAY_MS,
} from "./config";

/**
 * Cliente HTTP genérico de la API: timeout por petición, reintentos con backoff
 * exponencial y traducción del envelope de error a un mensaje utilizable.
 * Los endpoints viven en los módulos hermanos (`readings.ts`).
 */

/** Conserva el status HTTP para distinguir un 5xx de un 400 al reintentar. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(message: string, status: number, code: string | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiRequest {
  /** Ruta relativa a la URL base, tal como está en `API_PATHS`. */
  path: string;
  method?: HttpMethod;
  /** Se serializa a JSON y se envía como `Content-Type: application/json`. */
  body?: unknown;
}

function parseJson(body: string): unknown {
  try {
    return JSON.parse(body) as unknown;
  } catch {
    return null;
  }
}

/** `{ error: { code, message, details } }` -> un solo mensaje legible. */
function readError(status: number, body: string): ApiError {
  const fallback =
    status === 0 ? "Sin conexión a internet." : `La API respondió con HTTP ${status}.`;
  const error = (parseJson(body) as SaveAudioRecordError | null)?.error;
  if (!error?.message) return new ApiError(fallback, status);

  const details = (error.details ?? [])
    .map((detail) => `${detail.path}: ${detail.message}`)
    .join(" · ");
  return new ApiError(
    details ? `${error.message} (${details})` : error.message,
    status,
    error.code ?? null,
  );
}

/** `status === 0` significa que ni siquiera hubo respuesta. */
function isRetryable(error: unknown): boolean {
  if (error instanceof ApiError) {
    return error.status === 0 || RETRYABLE_STATUSES.has(error.status);
  }
  // Cualquier otra cosa salió de `fetch` (DNS, conexión rechazada, abort).
  return true;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Un intento, sin reintentos: resuelve con el JSON de la respuesta. */
async function sendOnce<T>(apiRequest: ApiRequest): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${apiRequest.path}`, {
      method: apiRequest.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(API_KEY ? { "x-api-key": API_KEY } : {}),
        ...(apiRequest.body === undefined
          ? {}
          : { "Content-Type": "application/json" }),
      },
      body: apiRequest.body === undefined ? undefined : JSON.stringify(apiRequest.body),
      signal: controller.signal,
    });
  } catch {
    // `fetch` solo rechaza cuando no hay respuesta que leer.
    throw new ApiError(
      timedOut ? `La API no respondió en ${REQUEST_TIMEOUT_MS / 1000}s.` : "Sin conexión a internet.",
      0,
    );
  } finally {
    clearTimeout(timer);
  }

  const body = await response.text();
  if (!response.ok) throw readError(response.status, body);
  return parseJson(body) as T;
}

/**
 * Ejecuta la petición y reintenta las fallas transitorias.
 *
 * La API no tiene clave de idempotencia, así que un reintento tras una
 * respuesta perdida podría guardar la misma fila dos veces; lo aceptamos para
 * no perder mediciones en redes intermitentes.
 */
export async function request<T>(apiRequest: ApiRequest): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      return await sendOnce<T>(apiRequest);
    } catch (error) {
      lastError = error;
      if (attempt === MAX_ATTEMPTS || !isRetryable(error)) break;
      await wait(RETRY_BASE_DELAY_MS * 2 ** (attempt - 1));
    }
  }

  throw lastError;
}
