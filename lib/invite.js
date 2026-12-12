const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alike letters; 31^10 codes cannot be guessed

export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => ALPHABET[b % ALPHABET.length]).join("");

export const cookieCode = (request) => /(?:^|;\s*)invite=([a-z0-9]{10})(?:;|$)/.exec(request.headers.get("cookie") || "")?.[1] || null;

export async function findInvite(env, code) {
  if (!code || !/^[a-z0-9]{10}$/.test(code)) return null;
  return env.DB.prepare("SELECT code, label, max_guests FROM invites WHERE code = ?1").bind(code).first();
}
