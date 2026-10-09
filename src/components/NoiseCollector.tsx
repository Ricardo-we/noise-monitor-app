import { MAX_RECORDING_DURATION_MS } from "@/constants/config";
import { Spacing } from "@/constants/spacing";
import { ReadingSummary } from "@/domain/measurements";
import { useNoiseCollection } from "@/hooks/useNoiseCollection";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CircularRecordButton } from "./CircularRecordButton";
import { StudentSetup } from "./StudentSetup";

const formatDb = (db: number) => Math.round(db * 10) / 10;
const formatDuration = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
const MAX_RECORDING_SECONDS = MAX_RECORDING_DURATION_MS / 1000;
const TOAST_MS = 2500;

export function NoiseCollector() {
  const [toast, setToast] = useState<ReadingSummary | null>(null);

  const {
    studentId,
    studentIdStatus,
    registerStudent,
    isCollecting,
    isRecording,
    metrics,
    collect,
    error,
    stopCollecting,
  } = useNoiseCollection();

  const handleCollect = useCallback(async () => {
    // `collect` hands back the summary it saved, so no hook state is read
    // across the await and nothing here needs to know the row layout.
    const summary = await collect();
    if (!summary) return;

    setToast(summary);
    setTimeout(() => setToast(null), TOAST_MS);
  }, [collect]);

  // Storage has not answered yet: asking for the carné now would flash the
  // setup screen on every launch of an already registered student.
  if (studentIdStatus === "loading") {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loading}>
          <ActivityIndicator color="#208AEF" size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (studentIdStatus === "unregistered") {
    return <StudentSetup onRegistered={registerStudent} />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.container}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Noise Monitor</Text>
          <Text style={styles.subtitle}>Medición de ruido ambiental</Text>
        </View>

        <View style={styles.buttonSection}>
          <CircularRecordButton
            isRecording={isRecording}
            isCollecting={isCollecting}
            onPress={isCollecting ? stopCollecting : handleCollect}
            disabled={!studentId.trim()}
          />
          {isCollecting && !isRecording && (
            <ActivityIndicator size="small" color="#F59E0B" />
            )}
          <Text
            style={[
              styles.buttonLabel,
              isRecording && styles.labelRecording,
              isCollecting && !isRecording && styles.labelSending,
            ]}
          >
            {isRecording
              ? "Grabando... (toca para detener)"
              : isCollecting
                ? "Enviando..."
                : "INICIAR"}
          </Text>
        </View>

        {isRecording && (
          <View style={styles.metricsCard}>
            <Text style={styles.timer}>
              {formatDuration(metrics.durationMs)} / {MAX_RECORDING_SECONDS}s
            </Text>
            <View style={styles.metricsRow}>
              {(["min", "avg", "max"] as const).map((key) => (
                <View key={key} style={styles.metricBox}>
                  <Text style={styles.metricLabel}>
                    {key === "min" ? "Mín" : key === "avg" ? "Prom" : "Máx"}
                  </Text>
                  <Text style={styles.metricValue}>
                    {formatDb(metrics[`${key}Db`])} dB
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {toast && (
          <View style={styles.toast}>
            <Text style={styles.toastTitle}>✓ Medición guardada</Text>
            <Text style={styles.toastBody}>
              Mín {formatDb(toast.min)} · Prom {formatDb(toast.avg)} · Máx{" "}
              {formatDb(toast.max)} dB
            </Text>
          </View>
        )}

        {error && !isCollecting && (
          <View style={styles.toastError}>
            <Text style={styles.toastBody}>{error}</Text>
          </View>
        )}

        <Text style={styles.studentId}>Carné: {studentId}</Text>

        <Text style={styles.footer}>
          Necesitas conexión a internet para guardar cada medición.
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.five,
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing.five,
    gap: Spacing.half,
  },
  title: { fontSize: 28, fontWeight: "700", color: "#208AEF" },
  subtitle: { fontSize: 15, color: "#6B7280" },
  inputSection: { width: "100%", maxWidth: 360, alignSelf: "center" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  buttonSection: {
    alignItems: "center",
    marginTop: Spacing.four,
    gap: Spacing.two,
  },
  buttonLabel: {
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: 1,
    color: "#208AEF",
  },
  labelRecording: { color: "#EF4444" },
  labelSending: { color: "#F59E0B" },
  metricsCard: {
    width: "100%",
    maxWidth: 360,
    alignSelf: "center",
    marginTop: Spacing.four,
    padding: Spacing.three,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: Spacing.three,
  },
  timer: {
    textAlign: "center",
    fontSize: 14,
    fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }),
    fontWeight: "600",
    color: "#EF4444",
  },
  metricsRow: { flexDirection: "row", gap: Spacing.two },
  metricBox: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.two,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#94A3B8",
    textTransform: "uppercase",
  },
  metricValue: {
    fontSize: 17,
    fontWeight: "700",
    fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }),
    color: "#208AEF",
  },
  toast: {
    position: "absolute",
    bottom: 72,
    left: Spacing.four,
    right: Spacing.four,
    padding: Spacing.three,
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: "#10B981",
  },
  toastError: {
    position: "absolute",
    bottom: 72,
    left: Spacing.four,
    right: Spacing.four,
    padding: Spacing.three,
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: "#EF4444",
  },
  toastTitle: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  toastBody: { color: "#FFFFFF", fontSize: 12, textAlign: "center" },
  studentId: {
    marginTop: "auto",
    marginBottom: Spacing.half,
    textAlign: "center",
    fontSize: 13,
    fontWeight: "600",
    color: "#6B7280",
  },
  footer: {
    textAlign: "center",
    fontSize: 12,
    color: "#9CA3AF",
  },
});
