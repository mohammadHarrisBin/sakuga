import type { CurrentUser } from "./auth";

export type HeaderUser = {
  displayName: string;
  role: "viewer" | "admin";
  channelSlug: string;
} | null;

export function toHeaderUser(user: CurrentUser | null): HeaderUser {
  if (!user) return null;
  return { displayName: user.displayName, role: user.role, channelSlug: user.channel.slug };
}
