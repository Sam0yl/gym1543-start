/**
 * PIN родителя хранится не в открытом виде, а как SHA-256-хеш с префиксом.
 * Старые открытые PIN поддерживаются при проверке и мигрируют при первом входе.
 */

const PREFIX = 'sha256:';

export function isHashedPin(value: string): boolean {
  return /^sha256:[0-9a-f]{64}$/.test(value);
}

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`gym1543:${pin.trim()}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${PREFIX}${hex}`;
}

export async function verifyPin(pin: string, stored: string): Promise<boolean> {
  const value = pin.trim();
  if (!stored) return false;
  if (isHashedPin(stored)) {
    return (await hashPin(value)) === stored;
  }
  // Легаси-формат: открытый PIN (мигрирует в хеш при входе в родительский режим)
  return value === stored;
}
