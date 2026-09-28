import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STUDENT_ID_STORAGE_KEY } from "@/constants/config";

/**
 * `loading`      -> still reading storage, the UI must not decide anything yet.
 * `unregistered` -> first launch: the app has to ask for the carné.
 * `registered`   -> a carné is already stored, never ask again.
 */
export type StudentIdStatus = "loading" | "unregistered" | "registered";

export interface UseStudentIdReturn {
  studentId: string;
  status: StudentIdStatus;
  /** Saves the carné for good; from here on the app never asks again. */
  register: (id: string) => Promise<void>;
}

/** Sole owner of the student id: it loads it, it saves it, nothing else does. */
export function useStudentId(): UseStudentIdReturn {
  const [studentId, setStudentId] = useState("");
  const [status, setStatus] = useState<StudentIdStatus>("loading");

  useEffect(() => {
    AsyncStorage.getItem(STUDENT_ID_STORAGE_KEY)
      .then((stored) => {
        if (stored) {
          setStudentId(stored);
          setStatus("registered");
        } else {
          setStatus("unregistered");
        }
      })
      .catch((error) => {
        // Without storage we cannot prove the student ever registered, so the
        // safe move is to ask again.
        console.error("No se pudo leer el carné:", error);
        setStatus("unregistered");
      });
  }, []);

  const register = useCallback(async (id: string) => {
    await AsyncStorage.setItem(STUDENT_ID_STORAGE_KEY, id);
    setStudentId(id);
    setStatus("registered");
  }, []);

  return { studentId, status, register };
}
