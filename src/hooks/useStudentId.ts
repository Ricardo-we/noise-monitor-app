import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STUDENT_ID_STORAGE_KEY } from "@/constants/config";

export interface UseStudentIdReturn {
  studentId: string;
  setStudentId: (id: string) => void;
  /** Persists the id so the student does not retype it next time. */
  remember: (id: string) => Promise<void>;
}

/** Sole owner of the student id: it loads and it saves, nothing else does. */
export function useStudentId(): UseStudentIdReturn {
  const [studentId, setStudentId] = useState("");

  useEffect(() => {
    AsyncStorage.getItem(STUDENT_ID_STORAGE_KEY)
      .then((stored) => {
        if (stored) setStudentId(stored);
      })
      .catch((error) => console.error("No se pudo leer el carné:", error));
  }, []);

  const remember = useCallback(async (id: string) => {
    await AsyncStorage.setItem(STUDENT_ID_STORAGE_KEY, id);
  }, []);

  return { studentId, setStudentId, remember };
}
