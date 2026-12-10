export const MIN_PASSWORD_LENGTH = 8;
// bcrypt ignores everything after 72 bytes.
export const MAX_PASSWORD_BYTES = 72;

type Parsed<T> = { ok: true; value: T } | { ok: false; message: string };

const isText = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

function passwordError(password: unknown): string | null {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return `Password must have at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
    return `Password must have at most ${MAX_PASSWORD_BYTES} bytes`;
  }
  return null;
}

export function parseNewUser(
  body: any
): Parsed<{ name: string; email: string; password: string }> {
  const { name, email, password } = body ?? {};
  if (!isText(name) || !isText(email)) {
    return { ok: false, message: "Name and email are required" };
  }
  const error = passwordError(password);
  if (error) return { ok: false, message: error };
  return { ok: true, value: { name, email, password } };
}

// Password is optional on update: when it is missing, the current one is kept.
export function parseUserUpdate(
  body: any
): Parsed<{ name: string; email: string; password?: string }> {
  const { name, email, password } = body ?? {};
  if (!isText(name) || !isText(email)) {
    return { ok: false, message: "Name and email are required" };
  }
  if (password === undefined || password === null || password === "") {
    return { ok: true, value: { name, email } };
  }
  const error = passwordError(password);
  if (error) return { ok: false, message: error };
  return { ok: true, value: { name, email, password } };
}
