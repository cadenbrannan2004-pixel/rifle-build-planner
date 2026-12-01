import type { Build, Category } from '../types/parts';

// unknown = a spec is missing, user must verify. warn = works, with a catch.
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
