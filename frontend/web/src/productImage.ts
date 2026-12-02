export function validImageUrl(value: string): boolean {
  const url = value.trim();
  if (!url) return true;
  if (url.length > 120 || /[\s\\\x00-\x1f\x7f]/.test(url) || !url.startsWith("https://")) return false;
  try {
    const parsed = new URL(url);
    return !!parsed.hostname && !parsed.username && !parsed.password && !parsed.hash && !parsed.port;
  } catch { return false; }
}
