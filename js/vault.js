// Personal data shipped with the app but readable only with its code (AES-GCM, key derived from the code).
const ITERATIONS = 600000;
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

/** Codes are typed on a phone: case, spaces and dashes do not count. */
export const normalizeCode = (code) => String(code).toUpperCase().replace(/[^A-Z0-9]/g, '');

async function keyFor(code, salt) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(normalizeCode(code)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function seal(text, code) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFor(code, salt), new TextEncoder().encode(text));
  return { salt: b64(salt), iv: b64(iv), data: b64(data) };
}

/** The text of the first entry this code opens, or null. */
export async function unseal(entries, code) {
  if (!normalizeCode(code)) return null;
  for (const entry of entries) {
    try {
      const key = await keyFor(code, bytes(entry.salt));
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(entry.iv) }, key, bytes(entry.data));
      return new TextDecoder().decode(plain);
    } catch {
      // not this entry
    }
  }
  return null;
}
