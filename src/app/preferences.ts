type Preference = 'kanban-admin-theme' | 'kanban-admin:compact-nav';

export function readPreference(key: Preference) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function savePreference(key: Preference, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Keep controls usable in this tab when browser storage is blocked or full.
  }
}
