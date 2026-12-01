// Frozen copy of the sample CSVs so tests don't depend on the live catalog.
import { loadCatalog } from '../data';

const files = import.meta.glob<string>('./fixtures/parts/*.csv', { query: '?raw', import: 'default', eager: true });
const { parts, issues } = loadCatalog(files);
if (issues.length) throw new Error(`Bad fixture data: ${JSON.stringify(issues)}`);

const byId = new Map(parts.map((p) => [p.id, p]));
export const getFixturePart = (id: string) => byId.get(id);
