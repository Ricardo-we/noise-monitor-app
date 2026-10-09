import { saveAudioRecords } from "@/api/readings";
import {
  APP_VERSION,
  DEVICE_MODEL,
  MAX_RECORDING_DURATION_MS,
} from "@/constants/config";
import {
  Measurement,
  ReadingSummary,
  summarizeReadings,
  toReadings,
} from "@/domain/measurements";
import {
  getCurrentCoordinates,
  requestLocationPermission,
} from "@/services/location";
import { AudioMetrics } from "@/types/noiseReading";
import { generateAuthHash } from "@/utils/hash";
import { useCallback, useRef, useState } from "react";
import { Alert, Vibration } from "react-native";
import { useAudioRecorder } from "./useAudioRecorder";
import { StudentIdStatus, useStudentId } from "./useStudentId";

export interface UseNoiseCollectionReturn {
  studentId: string;
  studentIdStatus: StudentIdStatus;
  /** Saves the carné on first launch; afterwards the app never asks again. */
  registerStudent: (id: string) => Promise<void>;
  isCollecting: boolean;
  isRecording: boolean;
  metrics: AudioMetrics;
  error: string | null;
  /** Records, stores and uploads one measurement. Null if anything failed. */
  collect: () => Promise<ReadingSummary | null>;
  /** Ends the current run early; `collect` still does the saving. */
  stopCollecting: () => Promise<void>;
}

/**
 * Orchestrates one measurement: acquire, map to rows, upload. The steps
 * themselves live in `domain/` (pure), `api/` and `services/` (IO), so this
 * hook only has to care about the order they run in.
 */
export function useNoiseCollection(): UseNoiseCollectionReturn {
  const [isCollecting, setIsCollecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isCollectingRef = useRef(false);

  const { studentId, status: studentIdStatus, register } = useStudentId();
  const {
    isRecording,
    metrics,
    start,
    stop,
    requestPermissions: requestMic,
  } = useAudioRecorder();

  const collect = useCallback(async (): Promise<ReadingSummary | null> => {
    if (isCollectingRef.current) return null;

    // The carné is validated and persisted by the setup screen, so reaching
    // this point already means the student is registered.
    const id = studentId.trim();
    if (!id) {
      setError("Registra tu carné de estudiante.");
      return null;
    }

    isCollectingRef.current = true;
    setError(null);
    setIsCollecting(true);
    Vibration.vibrate(50);

    try {
      const [mic, gps] = await Promise.all([
        requestMic(),
        requestLocationPermission(),
      ]);
      if (!mic) throw new Error("Se necesita permiso de micrófono");
      if (!gps) throw new Error("Se necesita permiso de ubicación");

      // Ask for coordinates before recording so they resolve in parallel no
      // matter how the run ends: timer expiry or an early stop.
      const pendingCoordinates = getCurrentCoordinates();
      const audioMetrics = await start(MAX_RECORDING_DURATION_MS);
      const { latitude, longitude } = await pendingCoordinates;

      // Sampling started `durationMs` ago, so timestamp the start, not the end.
      const measurement: Measurement = {
        metrics: audioMetrics,
        latitude,
        longitude,
        recordedAt: new Date(
          Date.now() - audioMetrics.durationMs,
        ).toISOString(),
      };
      const authHash = await generateAuthHash(
        id,
        measurement.recordedAt,
        latitude,
        longitude,
      );

      const readings = toReadings(measurement, {
        studentId: id,
        authHash,
        deviceModel: DEVICE_MODEL,
        appVersion: APP_VERSION,
      });

      await saveAudioRecords(readings);
      return summarizeReadings(readings);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "No se pudieron guardar las lecturas.";

      setError(message);

      Alert.alert(
        "Error",
        message,
      );

      return null;
    } finally {
      isCollectingRef.current = false;
      setIsCollecting(false);
    }
  }, [studentId, requestMic, start]);

  const stopCollecting = useCallback(async () => {
    if (!isCollectingRef.current) return;

    Vibration.vibrate(50);
    // `stop` settles the promise `collect` is awaiting, and `collect` owns
    // every write from there on, so an early stop saves exactly once.
    await stop();
  }, [stop]);

  return {
    studentId,
    studentIdStatus,
    registerStudent: register,
    isCollecting,
    isRecording,
    metrics,
    collect,
    error,
    stopCollecting,
  };
}
