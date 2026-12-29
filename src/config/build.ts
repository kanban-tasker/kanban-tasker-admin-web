declare const __ADMIN_BUILD__: { version: string; revision: string };

// Replaced by Vite in the loaded bundle, independently of the currently served build-info.json.
export const loadedBuild = __ADMIN_BUILD__;
