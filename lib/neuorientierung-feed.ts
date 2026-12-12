export type Track = 'plants' | 'applied';
export type SourceKind = 'jobs' | 'public_board' | 'employer_monitor';
export type SourceStatus = 'checked' | 'monitor_checked' | 'partial' | 'blocked' | 'not_checked';
export type FindingStatus = 'confirmed' | 'review';
export type Source = {
  source_key: string; name: string; url: string; track: Track; kind: SourceKind;
  last_checked: string | null; status: SourceStatus; evidence: string | null;
};
export type Finding = {
  id: string; title: string; employer: string; location: string; url: string;
  track: Track; status: FindingStatus; description: string | null; checked_at: string; source_key: string;
};
export type Run = {
  id: string; started_at: string; finished_at: string | null; status: string;
  source_count: number; checked_count: number; monitor_count: number; partial_count: number;
  blocked_count: number; confirmed_count: number; review_count: number;
};
export type ReorientationFeed = {sources: Source[]; items: Finding[]; run: Run | null};

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function shortText(value: unknown, length = 200) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, length) : null;
}
function date(value: unknown) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : null;
}
function link(value: unknown) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
function identifier(value: unknown) {
  return (typeof value === 'string' || (typeof value === 'number' && Number.isSafeInteger(value)))
    && /^[a-z0-9][a-z0-9_-]{0,119}$/i.test(String(value)) ? String(value) : null;
}
function track(value: unknown): Track | null {
  return value === 'plants' || value === 'applied' ? value : null;
}
function projectSource(value: unknown): Source | null {
  const x = record(value);
  const source_key = identifier(x.source_key), name = shortText(x.name), url = link(x.url), group = track(x.track);
  const kind = x.kind, status = x.status == null ? 'not_checked' : x.status;
  if (!source_key || !name || !url || !group || (kind !== 'jobs' && kind !== 'public_board' && kind !== 'employer_monitor')) return null;
  if (status !== 'checked' && status !== 'monitor_checked' && status !== 'partial' && status !== 'blocked' && status !== 'not_checked') return null;
  return {source_key, name, url, track: group, kind, status, last_checked: date(x.last_checked), evidence: shortText(x.evidence, 450)};
}
function projectFinding(value: unknown): Finding | null {
  const x = record(value);
  const id = identifier(x.id), title = shortText(x.title), employer = shortText(x.employer), location = shortText(x.location);
  const url = link(x.url), group = track(x.track), status = x.status, checked_at = date(x.checked_at), source_key = identifier(x.source_key);
  if (!id || !title || !employer || !location || !url || !group || !checked_at || !source_key || (status !== 'confirmed' && status !== 'review')) return null;
  return {id, title, employer, location, url, track: group, status, checked_at, source_key, description: shortText(x.description, 650)};
}
function count(value: unknown) {
  const n = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : null;
}
function latestRun(value: unknown): Run | null {
  const x = record(value);
  const id = identifier(x.id), started_at = date(x.started_at), finished_at = date(x.finished_at), status = shortText(x.status, 32);
  const source_count = count(x.source_count), checked_count = count(x.checked_count), monitor_count = count(x.monitor_count);
  const partial_count = count(x.partial_count), blocked_count = count(x.blocked_count);
  const confirmed_count = count(x.confirmed_count), review_count = count(x.review_count);
  if (!id || !started_at || !status || source_count == null || checked_count == null || monitor_count == null || partial_count == null ||
      blocked_count == null || confirmed_count == null || review_count == null ||
      checked_count + monitor_count + partial_count + blocked_count > source_count) return null;
  return {id, started_at, finished_at, status, source_count, checked_count, monitor_count, partial_count, blocked_count, confirmed_count, review_count};
}
export function projectReorientation(value: unknown): ReorientationFeed {
  const x = record(value);
  if (!Array.isArray(x.sources) || !Array.isArray(x.items)) throw new Error('Invalid reorientation feed');
  const sources = x.sources.map(projectSource).filter((entry): entry is Source => entry !== null);
  const items = x.items.map(projectFinding).filter((entry): entry is Finding => entry !== null);
  const run = latestRun(x.run);
  if (sources.length !== x.sources.length || items.length !== x.items.length || (x.run != null && !run)) {
    throw new Error('Invalid reorientation data');
  }
  return {sources, items, run};
}
