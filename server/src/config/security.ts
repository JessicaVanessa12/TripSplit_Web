export function isValidCorsOrigin(value: string | undefined): value is string {
  if (!value) return false;

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'ERR_INVALID_URL') return false;
    throw error;
  }

  return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.origin === value;
}
