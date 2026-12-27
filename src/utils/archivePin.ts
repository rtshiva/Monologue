const PIN_STORAGE_KEY = 'monologue_v3_archive_pin';

interface StoredPinRecord {
  salt: string;
  hash: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

function readStoredPin(): StoredPinRecord | null {
  try {
    const raw = localStorage.getItem(PIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredPinRecord>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return { salt: parsed.salt, hash: parsed.hash };
    }
    return null;
  } catch {
    return null;
  }
}

export function hasArchivePin(): boolean {
  return readStoredPin() !== null;
}

export async function saveArchivePin(pin: string): Promise<void> {
  const trimmed = pin.trim();
  if (trimmed.length < 4) {
    throw new Error('PIN must be at least 4 characters');
  }
  const salt = generateSalt();
  const hash = await hashPin(trimmed, salt);
  const record: StoredPinRecord = { salt, hash };
  localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(record));
}

export async function verifyArchivePin(pin: string): Promise<boolean> {
  const stored = readStoredPin();
  if (!stored) return true;
  const computed = await hashPin(pin.trim(), stored.salt);
  return computed === stored.hash;
}

export function clearArchivePin(): void {
  try {
    localStorage.removeItem(PIN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
