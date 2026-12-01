import { useState } from 'react';
import { deleteSaved, encodeHash, fromIds, loadSaved, saveBuild, toIds, type SavedBuild } from '../builds/storage';
import type { Build } from '../types/parts';

interface Props {
  build: Build;
  onLoad: (build: Build) => void;
}

export function SavedBuilds({ build, onLoad }: Props) {
  const [saved, setSaved] = useState<SavedBuild[]>(() => loadSaved());
  const [name, setName] = useState('');
  const [copied, setCopied] = useState(false);
  const empty = Object.keys(build).length === 0;

  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}${encodeHash(toIds(build))}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt('Copy this link:', url);
    }
  };

  return (
    <div className="panel">
      <h2>Your builds</h2>
      <div className="save-row">
        <input placeholder="Build name" value={name} onChange={(e) => setName(e.target.value)} />
        <button disabled={empty} onClick={() => { setSaved(saveBuild(name, toIds(build))); setName(''); }}>
          Save
        </button>
      </div>
      <button className="secondary" disabled={empty} onClick={copyLink}>
        {copied ? 'Link copied' : 'Copy share link'}
      </button>
      <ul className="saved-list">
        {saved.map((b) => (
          <li key={b.id}>
            <button className="link" onClick={() => onLoad(fromIds(b.parts))}>{b.name}</button>
            <span className="muted"> · {Object.keys(b.parts).length} parts</span>
            <button className="link danger" onClick={() => setSaved(deleteSaved(b.id))} aria-label={`Delete ${b.name}`}>
              Delete
            </button>
          </li>
        ))}
      </ul>
      {saved.length === 0 && <p className="muted">Saved builds stay in this browser.</p>}
    </div>
  );
}
