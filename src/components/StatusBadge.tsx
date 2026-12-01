import type { Status } from '../compat/types';

const LABELS: Record<Status, string> = {
  ok: 'Compatible',
  unknown: 'Verify',
  warn: 'Note',
  error: 'Incompatible',
};

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge badge-${status}`}>{LABELS[status]}</span>;
}
