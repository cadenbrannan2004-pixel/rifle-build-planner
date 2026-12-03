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

// Outlined, so it reads differently from the solid red "Incompatible" badge.
export function UnverifiedTag() {
  return (
    <span className="tag-unverified" title="Specs not yet confirmed against the manufacturer's page by an independent check">
      Unverified
    </span>
  );
}
