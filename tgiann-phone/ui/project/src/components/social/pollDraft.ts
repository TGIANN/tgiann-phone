import type { SocialPollDraft } from "@/types/social";

export const POLL_OPTION_MAX = 25;

/** Filled options (trimmed) between 2 and `max`, none over the length cap. */
export function pollValid(poll: SocialPollDraft, max: number): boolean {
  const filled = poll.options.map((o) => o.trim()).filter(Boolean);
  return filled.length >= 2 && filled.length <= max && poll.options.every((o) => o.trim().length <= POLL_OPTION_MAX);
}

export const newPollDraft = (): SocialPollDraft => ({ options: ["", ""], durationMinutes: 1440 });
