import crypto from 'crypto';

// AES-256-GCM encryption for IMAP passwords.
// Format: base64(iv || authTag || ciphertext)

const ALGO = 'aes-256-gcm';

function getKey(): Buffer {
  const raw = process.env.IMAP_ENCRYPTION_KEY;
  if (!raw) throw new Error('IMAP_ENCRYPTION_KEY non impostata');
  const key = Buffer.from(raw, 'base64');
  if (key.length !== 32) {
    throw new Error(
      `IMAP_ENCRYPTION_KEY deve essere 32 byte base64 (ora: ${key.length}). Genera con: openssl rand -base64 32`
    );
  }
  return key;
}

export function encryptPassword(plain: string): string {
  const key = getKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ct]).toString('base64');
}

export function decryptPassword(encrypted: string): string {
  const key = getKey();
  const buf = Buffer.from(encrypted, 'base64');
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const ct = buf.subarray(28);
  const decipher = crypto.createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
}
