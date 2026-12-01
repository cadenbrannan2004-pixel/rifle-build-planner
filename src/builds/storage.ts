import { getPart } from '../data';
import { CATEGORIES, type Build, type Category, type Part } from '../types/parts';

export type BuildIds = Partial<Record<Category, string>>;

export interface SavedBuild {
  id: string;
  name: string;
  parts: BuildIds;
  updatedAt: string;
}

const KEY = 'rbp.savedBuilds.v1';

export function toIds(build: Build): BuildIds {
  const ids: BuildIds = {};
  for (const c of CATEGORIES) if (build[c]) ids[c] = build[c]!.id;
  return ids;
}

/** Turn ids back into parts, dropping any that no longer exist or are in the wrong slot. */
export function fromIds(ids: BuildIds, lookup: (id: string) => Part | undefined = getPart): Build {
  const build: Record<string, unknown> = {};
  for (const c of CATEGORIES) {
    const id = ids[c];
    const part = id ? lookup(id) : undefined;
    if (part && part.category === c) build[c] = part;
  }
  return build as Build;
}

export function encodeHash(ids: BuildIds): string {
  const params = new URLSearchParams();
  for (const c of CATEGORIES) if (ids[c]) params.set(c, ids[c]!);
  const s = params.toString();
  return s ? `#${s}` : '';
}

export function decodeHash(hash: string): BuildIds {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const ids: BuildIds = {};
  for (const c of CATEGORIES) {
    const v = params.get(c);
    if (v) ids[c] = v;
  }
  return ids;
}

// localStorage can be missing or throw (private mode, embedded views), so every call is guarded.
export function loadSaved(): SavedBuild[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SavedBuild[]) : [];
  } catch {
    return [];
  }
}

function writeSaved(list: SavedBuild[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function saveBuild(name: string, parts: BuildIds, id?: string): SavedBuild[] {
  const list = loadSaved();
  const entry: SavedBuild = {
    id: id ?? (globalThis.crypto?.randomUUID?.() ?? String(Date.now())),
    name: name.trim() || 'Untitled build',
    parts,
    updatedAt: new Date().toISOString(),
  };
  const next = [entry, ...list.filter((b) => b.id !== entry.id)];
  writeSaved(next);
  return next;
}

export function deleteSaved(id: string): SavedBuild[] {
  const next = loadSaved().filter((b) => b.id !== id);
  writeSaved(next);
  return next;
}
