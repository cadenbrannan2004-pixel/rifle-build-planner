import type { Build, Category, Part } from '../types/parts';
import { rules as defaultRules } from './rules';
import { STATUS_RANK, type CheckResult, type Rule, type Status } from './types';

/** Run every rule whose slots are filled. */
export function checkBuild(build: Build, rules: Rule[] = defaultRules): CheckResult[] {
  const results: CheckResult[] = [];
  for (const rule of rules) {
    if (!rule.needs.every((slot) => build[slot])) continue;
    const r = rule.check(build);
    if (r) results.push({ ...r, ruleId: rule.id, slots: rule.needs });
  }
  return results;
}

export function worstStatus(results: CheckResult[]): Status {
  return results.reduce<Status>((w, r) => (STATUS_RANK[r.status] > STATUS_RANK[w] ? r.status : w), 'ok');
}

/** Worst status among results that involve a given slot. */
export function slotStatus(results: CheckResult[], slot: Category): Status {
  return worstStatus(results.filter((r) => r.slots.includes(slot)));
}

/**
 * What would happen if `candidate` went into its slot? Used by the part picker
 * to sort and badge options. Returns only the results that involve that slot.
 */
export function previewPart(build: Build, candidate: Part, rules: Rule[] = defaultRules) {
  const trial = { ...build, [candidate.category]: candidate } as Build;
  const results = checkBuild(trial, rules).filter((r) => r.slots.includes(candidate.category));
  return { status: worstStatus(results), results };
}
