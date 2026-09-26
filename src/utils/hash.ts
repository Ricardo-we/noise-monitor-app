import * as Crypto from 'expo-crypto';
import { APP_SECRET } from '@/constants/config';

export async function generateAuthHash(
  studentId: string,
  timestamp: string,
  latitude: number,
  longitude: number
): Promise<string> {
  const payload = `${studentId}${timestamp}${latitude}${longitude}${APP_SECRET}`;
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    payload
  );
  return hash;
}