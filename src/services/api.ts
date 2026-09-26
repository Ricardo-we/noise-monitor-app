import { NEON_AUTH_URL, NEON_DATA_API_URL } from "@/constants/config";
import { NoiseReadingPayload } from "@/types/noiseReading";

const TABLE = "noise_readings";
const READINGS_URL = `${NEON_DATA_API_URL}/${TABLE}`;
const ANON_TOKEN_URL = `${NEON_AUTH_URL}/token/anonymous`;

/** Refresh a minute before the 1h token actually expires. */
const TOKEN_TTL_MS = 60 * 60_000;
const REFRESH_MARGIN_MS = 60_000;

let cached: { token: string; expiresAt: number } | null = null;
let inFlight: Promise<string> | null = null;

async function requestAnonymousToken(): Promise<string> {
  const response = await fetch(ANON_TOKEN_URL, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(
      `No se pudo obtener el token anónimo (HTTP ${response.status}). Activa Managed Better Auth en la rama de Neon.`,
    );
  }
  const body = await response.json();
  if (!body.token) {
    throw new Error("La respuesta de /token/anonymous no incluyó token.");
  }
  cached = { token: body.token, expiresAt: Date.now() + TOKEN_TTL_MS };
  return body.token;
}

async function getToken(): Promise<string> {
  if (cached && Date.now() < cached.expiresAt - REFRESH_MARGIN_MS) {
    return cached.token;
  }
  // Share one request across concurrent callers.
  inFlight ??= requestAnonymousToken().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

function explain(status: number, body: string): string {
  switch (true) {
    case status === 400:
      return "El Data API rechazó el token. Revisa que Managed Better Auth siga activo en la rama.";
    case status === 401:
      return "Token rechazado o expirado; se renovará en el próximo intento.";
    case status === 403:
      return `Faltan permisos para el rol "anonymous" sobre ${TABLE}.`;
    case status === 404:
      return `No se encontró la tabla ${TABLE}. Actualiza el schema cache en Neon.`;
    default:
      return body.includes("fetch failed") || status === 0
        ? "Sin conexión a internet."
        : `Error ${status}: ${body.slice(0, 200)}`;
  }
}

export async function submitReading(
  reading: NoiseReadingPayload,
): Promise<void> {
  const token = await getToken();
  const response = await fetch(READINGS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Prefer: "return=minimal",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(reading),
  });

  if (response.status === 401) cached = null;
  if (!response.ok) {
    throw new Error(explain(response.status, await response.text()));
  }
}

/** Uploads a measurement's rows concurrently; rejects if any of them fails. */
export async function submitReadings(
  readings: NoiseReadingPayload[],
): Promise<void> {
  await Promise.all(readings.map(submitReading));
}
