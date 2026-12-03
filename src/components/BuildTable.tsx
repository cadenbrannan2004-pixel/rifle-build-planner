import { slotStatus } from '../compat/engine';
import type { CheckResult } from '../compat/types';
import { CATEGORIES, CATEGORY_LABELS, type Build, type Category } from '../types/parts';
import { StatusBadge, UnverifiedTag } from './StatusBadge';

interface Props {
  build: Build;
  results: CheckResult[];
  onChoose: (slot: Category) => void;
  onRemove: (slot: Category) => void;
}

export function BuildTable({ build, results, onChoose, onRemove }: Props) {
  const filled = CATEGORIES.filter((c) => build[c]);
  const knownWeights = filled.map((c) => build[c]!.weightOz).filter((w): w is number => w !== undefined);
  const totalOz = knownWeights.reduce((a, b) => a + b, 0);
  const weightComplete = knownWeights.length === filled.length;

  return (
    <table className="build-table">
      <thead>
        <tr>
          <th>Component</th>
          <th>Selection</th>
          <th>Status</th>
          <th className="num">Weight</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {CATEGORIES.map((slot) => {
          const part = build[slot];
          return (
            <tr key={slot}>
              <td className="slot">{CATEGORY_LABELS[slot]}</td>
              <td>
                {part ? (
                  <>
                    <div className="part-name">{part.name}</div>
                    <div className="part-brand">
                      {part.brand}{part.mpn ? ` · ${part.mpn}` : ''}
                      {!part.verified && <UnverifiedTag />}
                    </div>
                  </>
                ) : (
                  <button className="choose" onClick={() => onChoose(slot)}>
                    + Choose {CATEGORY_LABELS[slot]}
                  </button>
                )}
              </td>
              <td>{part && <StatusBadge status={slotStatus(results, slot)} />}</td>
              <td className="num">{part?.weightOz ? `${part.weightOz} oz` : part ? '?' : ''}</td>
              <td className="actions">
                {part && (
                  <>
                    <button className="link" onClick={() => onChoose(slot)}>Change</button>
                    <button className="link danger" onClick={() => onRemove(slot)} aria-label={`Remove ${CATEGORY_LABELS[slot]}`}>
                      Remove
                    </button>
                  </>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={3}>
            {filled.length} of {CATEGORIES.length} parts chosen
          </td>
          <td className="num">
            {filled.length ? `${totalOz.toFixed(1)} oz${weightComplete ? '' : '+'}` : ''}
          </td>
          <td />
        </tr>
      </tfoot>
    </table>
  );
}
