import { RESET_TOKEN_MINUTES, resetEmailText, type PasswordResetEmail } from "./password-reset";

/**
 * Mail adapter. This build ships one adapter: "log" (the default).
 * It prints the reset link to the server log so local development and the demo
 * work without any third-party account. Add a real provider in sendMail() when
 * you have one; do not set secrets for a provider that is not implemented.
 */
export function mailProvider(): string {
  return (process.env.MAIL_PROVIDER ?? "log").trim().toLowerCase() || "log";
}

export function mailFrom(): string {
  return (process.env.MAIL_FROM ?? "").trim();
}

export function mailReplyTo(): string {
  return (process.env.MAIL_REPLY_TO ?? "").trim();
}

/** Human-readable line for the dev log, with optional From/Reply-To when configured. */
export function devMailLogLines(email: PasswordResetEmail): string[] {
  const lines = [
    `[mail:dev] Password reset for ${email.to}`,
    `[mail:dev] Reset link (single use, ${email.expiresMinutes} minutes): ${email.resetUrl}`,
  ];
  if (mailFrom()) lines.push(`[mail:dev] From: ${mailFrom()}`);
  if (mailReplyTo()) lines.push(`[mail:dev] Reply-To: ${mailReplyTo()}`);
  return lines;
}

export async function sendPasswordResetEmail(input: {
  to: string;
  displayName: string;
  resetUrl: string;
}): Promise<{ delivered: "log" }> {
  const payload: PasswordResetEmail = {
    to: input.to,
    displayName: input.displayName,
    resetUrl: input.resetUrl,
    expiresMinutes: RESET_TOKEN_MINUTES,
  };
  const provider = mailProvider();
  if (provider !== "log") {
    console.warn(
      `[mail] MAIL_PROVIDER="${provider}" is not implemented in this build. Falling back to the dev log adapter.`,
    );
  }
  // Keep the full message available for any future provider adapter.
  const body = resetEmailText(payload);
  for (const line of devMailLogLines(payload)) console.info(line);
  console.info(`[mail:dev] Message body:\n${body}`);
  return { delivered: "log" };
}
