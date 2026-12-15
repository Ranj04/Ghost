const FALLBACK_PATH = "/capture";
const CONTROL_CHARACTER = /[\u0000-\u001f\u007f]/;

export function safeNextPath(nextPath?: string): string {
  if (
    !nextPath ||
    !nextPath.startsWith("/") ||
    nextPath.startsWith("//") ||
    nextPath.startsWith("/\\") ||
    nextPath.includes("\\") ||
    /^\s/.test(nextPath) ||
    CONTROL_CHARACTER.test(nextPath)
  ) {
    return FALLBACK_PATH;
  }

  try {
    const base = new URL("http://localhost");
    const resolved = new URL(nextPath, base);
    return resolved.origin === base.origin ? nextPath : FALLBACK_PATH;
  } catch {
    return FALLBACK_PATH;
  }
}
