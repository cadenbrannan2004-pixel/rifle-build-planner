import type { CheckResult, Status } from '../compat/types';
import { CATEGORY_LABELS } from '../types/parts';

const GROUPS: { status: Status; title: string }[] = [
  { status: 'error', title: 'Problems' },
  { status: 'warn', title: 'Notes' },
  { status: 'unknown', title: 'Needs verification' },
];

export function IssuesPanel({ results }: { results: CheckResult[] }) {
  const okCount = results.filter((r) => r.status === 'ok').length;

  return (
    <div className="panel">
      <h2>Compatibility</h2>
      {results.length === 0 && <p className="muted">Add parts to see compatibility checks.</p>}
      {GROUPS.map(({ status, title }) => {
        const items = results.filter((r) => r.status === status);
        if (!items.length) return null;
        return (
          <div key={status} className={`issue-group issue-${status}`}>
            <h3>{title} ({items.length})</h3>
            <ul>
              {items.map((r) => (
                <li key={r.ruleId}>
                  <span className="issue-slots">{r.slots.map((s) => CATEGORY_LABELS[s]).join(' + ')}:</span> {r.message}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {okCount > 0 && <p className="ok-line">{okCount} check{okCount === 1 ? '' : 's'} passed.</p>}
    </div>
  );
}
