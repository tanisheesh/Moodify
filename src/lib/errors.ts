/** An error whose message is safe and useful to show to the visitor. */
export class UserFacingError extends Error {
  override name = "UserFacingError";
}

/** Returns a safe message and keeps unexpected details in the server log. */
export function toUserMessage(
  error: unknown,
  fallback: string,
  scope: string,
): string {
  if (error instanceof UserFacingError) return error.message;
  console.error(
    `[${scope}]`,
    error instanceof Error ? `${error.name}: ${error.message}` : "unknown",
  );
  return fallback;
}
