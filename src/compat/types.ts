import type { Build, Category } from '../types/parts';

/**
 * ok      = checked and fine
 * unknown = a spec is missing, so we can't say; user must verify
 * warn    = works, but with a catch the user should know about
 * error   = these parts don't work together
 */
export type Status = 'ok' | 'unknown' | 'warn' | 'error';

export const STATUS_RANK: Record<Status, number> = { ok: 0, unknown: 1, warn: 2, error: 3 };

export interface CheckResult {
  ruleId: string;
  status: Status;
  /** Slots involved, so the UI can mark the right rows. */
  slots: Category[];
  message: string;
}

export interface Rule {
  id: string;
  /** Plain-English description, shown on the methodology page. */
  description: string;
  /** The rule only runs when every one of these slots is filled. */
  needs: Category[];
  check: (build: Build) => Omit<CheckResult, 'ruleId' | 'slots'> | null;
}
