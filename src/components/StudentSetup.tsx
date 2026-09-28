import { API_LIMITS } from "@/api/config";
import { Spacing } from "@/constants/spacing";
import { useCallback, useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StudentIdInput } from "./StudentIdInput";

interface StudentSetupProps {
  /** Persists the carné; the collector takes over once it resolves. */
  onRegistered: (id: string) => Promise<void>;
}

/** First-launch screen: the carné is asked once and never again. */
export function StudentSetup({ onRegistered }: StudentSetupProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleContinue = useCallback(async () => {
    const id = value.trim();
    if (!id) {
      setError("Ingresa tu carné de estudiante.");
      return;
    }
    if (id.length > API_LIMITS.studentIdMaxLength) {
      setError(
        `El carné no puede tener más de ${API_LIMITS.studentIdMaxLength} caracteres.`,
      );
      return;
    }

    setError(null);
    try {
      await onRegistered(id);
    } catch {
      setError("No se pudo guardar el carné en este dispositivo.");
    }
  }, [value, onRegistered]);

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

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Configuración inicial</Text>
          <Text style={styles.cardBody}>
            Registra tu carné de estudiante. Se te lo preguntará una sola vez: queda
            guardado en este dispositivo y se enviará con cada medición.
          </Text>

          <StudentIdInput
            value={value}
            onChangeText={setValue}
            error={error ?? undefined}
            autoFocus
          />

          <TouchableOpacity
            style={styles.button}
            onPress={handleContinue}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonLabel}>CONTINUAR</Text>
          </TouchableOpacity>
        </View>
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
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing.five,
    gap: Spacing.half,
  },
  title: { fontSize: 28, fontWeight: "700", color: "#208AEF" },
  subtitle: { fontSize: 15, color: "#6B7280" },
  card: {
    width: "100%",
    maxWidth: 360,
    alignSelf: "center",
    padding: Spacing.three,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: Spacing.three,
  },
  cardTitle: { fontSize: 16, fontWeight: "700", color: "#111827" },
  cardBody: { fontSize: 13, lineHeight: 19, color: "#6B7280" },
  button: {
    backgroundColor: "#208AEF",
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
  },
  buttonLabel: {
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: 1,
    color: "#FFFFFF",
  },
});
