import { useMemo, useState } from 'react';
import { previewPart } from '../compat/engine';
import { STATUS_RANK } from '../compat/types';
import { partsIn } from '../data';
import { CATEGORY_LABELS, type Build, type Category, type Part } from '../types/parts';
import { StatusBadge, UnverifiedTag } from './StatusBadge';

interface Props {
  slot: Category;
  build: Build;
  onSelect: (part: Part) => void;
  onClose: () => void;
}

export function PartPicker({ slot, build, onSelect, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [hideIncompatible, setHideIncompatible] = useState(false);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    return partsIn(slot)
      .filter((p) => !q || `${p.brand} ${p.name} ${p.mpn ?? ''}`.toLowerCase().includes(q))
      .map((part) => ({ part, ...previewPart(build, part) }))
      .filter((o) => !hideIncompatible || o.status !== 'error')
      .sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || a.part.name.localeCompare(b.part.name));
  }, [slot, build, query, hideIncompatible]);

  return (
    <div className="picker" role="dialog" aria-label={`Choose ${CATEGORY_LABELS[slot]}`}>
      <div className="picker-head">
        <h2>Choose {CATEGORY_LABELS[slot]}</h2>
        <button className="link" onClick={onClose}>Close</button>
      </div>
      <div className="picker-controls">
        <input
          type="search"
          placeholder="Search brand, name or part number"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        <label>
          <input type="checkbox" checked={hideIncompatible} onChange={(e) => setHideIncompatible(e.target.checked)} />
          Hide incompatible
        </label>
      </div>
      <ul className="picker-list">
        {options.map(({ part, status, results }) => (
          <li key={part.id} className={`option option-${status}`}>
            <div className="option-main">
              <div className="part-name">{part.name}</div>
              <div className="part-brand">
                {part.brand}
                {part.weightOz ? ` · ${part.weightOz} oz` : ''}
                {!part.verified && <UnverifiedTag />}
              </div>
              {results.filter((r) => r.status !== 'ok').map((r) => (
                <div key={r.ruleId} className={`reason reason-${r.status}`}>{r.message}</div>
              ))}
            </div>
            <div className="option-side">
              <StatusBadge status={status} />
              <button onClick={() => onSelect(part)}>Add</button>
            </div>
          </li>
        ))}
        {options.length === 0 && <li className="empty">No parts match.</li>}
      </ul>
    </div>
  );
}
