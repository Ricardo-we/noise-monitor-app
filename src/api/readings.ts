import {
  NoiseReadingPayload,
  SaveAudioRecordResponse,
  SaveAudioRecordResult,
} from "@/types/noiseReading";
import { ApiError, request } from "./client";
import { API_PATHS } from "./config";

/**
 * Endpoints de lecturas de ruido.
 * `POST /api/save-audio-record` -> 201 `{ data: SaveAudioRecordResult }`.
 */

/** Guarda una lectura (una fila: la de `domain_data.metric`). */
export async function saveAudioRecord(
  reading: NoiseReadingPayload,
): Promise<SaveAudioRecordResult> {
  const response = await request<SaveAudioRecordResponse>({
    path: API_PATHS.saveAudioRecord,
    method: "POST",
    body: reading,
  });

  const stored = response?.data;
  if (!stored?.reading_id) {
    throw new ApiError("La API devolvió una respuesta inesperada.", 200);
  }
  return stored;
}

/**
 * Sube en paralelo las filas de una medición (min/max/avg) y rechaza si alguna
 * falla. Cada fila es una petición independiente: un fallo parcial deja 1 o 2 de
 * 3 guardadas, igual que antes de pasar por la API.
 */
export async function saveAudioRecords(
  readings: NoiseReadingPayload[],
): Promise<SaveAudioRecordResult[]> {
  return Promise.all(readings.map(saveAudioRecord));
}
