import {
  AESEncryptionKey,
  aesDecryptAsync,
  aesEncryptAsync,
  AESSealedData,
  CryptoDigestAlgorithm,
  digestStringAsync,
  getRandomBytesAsync,
} from 'expo-crypto';

export interface RoomAccess {
  room: string;
  token: string;
  key: AESEncryptionKey;
}

export async function newSecret(): Promise<string> {
  const bytes = await getRandomBytesAsync(32);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** The server learns the room and the token, but never the secret or the key. */
export async function deriveAccess(secret: string): Promise<RoomAccess> {
  const derive = (label: string) => digestStringAsync(CryptoDigestAlgorithm.SHA256, `splitrek/v1/${label}/${secret}`);
  const [room, token, key] = await Promise.all([derive('room'), derive('token'), derive('key')]);
  return { room, token, key: await AESEncryptionKey.import(key, 'hex') };
}

export async function seal(text: string, key: AESEncryptionKey): Promise<string> {
  const sealed = await aesEncryptAsync(new TextEncoder().encode(text), key);
  return sealed.combined('base64');
}

export async function unseal(blob: string, key: AESEncryptionKey): Promise<string> {
  const bytes = await aesDecryptAsync(AESSealedData.fromCombined(blob), key, { output: 'bytes' });
  return new TextDecoder().decode(bytes);
}
