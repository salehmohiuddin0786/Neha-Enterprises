/**
 * Pure CRUD helpers for versioned saved PC builds.
 * Decoupled from React so unit tests can exercise persistence safely.
 */

export function createSavedBuildRecord({
  id = null,
  name = "Untitled Custom PC",
  mode = "custom",
  budget = 100000,
  slots = {},
} = {}) {
  const now = new Date().toISOString();
  return {
    id: id || `build-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: String(name || "Untitled Custom PC").trim(),
    mode,
    budget: Math.max(0, Number(budget) || 0),
    slots: { ...slots },
    updatedAt: now,
    createdAt: now,
  };
}

export function renameSavedBuild(builds = [], id, newName) {
  const clean = String(newName || "").trim();
  if (!clean) return builds;
  return builds.map((b) =>
    b.id === id ? { ...b, name: clean, updatedAt: new Date().toISOString() } : b
  );
}

export function duplicateSavedBuild(builds = [], id) {
  const source = builds.find((b) => b.id === id);
  if (!source) return builds;
  const copy = createSavedBuildRecord({
    name: `${source.name} (Copy)`,
    mode: source.mode,
    budget: source.budget,
    slots: source.slots,
  });
  return [copy, ...builds];
}

export function deleteSavedBuild(builds = [], id) {
  return builds.filter((b) => b.id !== id);
}
