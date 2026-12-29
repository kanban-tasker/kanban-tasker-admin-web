export const platforms = [
  { id: 'windows', label: 'Windows' },
  { id: 'web', label: 'Web' },
  { id: 'ios', label: 'iOS' },
  { id: 'macos', label: 'macOS' },
  { id: 'android', label: 'Android' },
  { id: 'apple', label: 'Apple', detail: 'Apple (iOS or macOS)' },
  { id: 'mcp', label: 'MCP', detail: 'MCP (connection request)' },
  { id: 'unknown', label: 'Unknown' },
] as const;

export const mcpExplanation =
  'MCP at sign-up or sign-in indicates a connection request. That request alone does not confirm approval.';

export type PlatformFilter = (typeof platforms)[number]['id'] | '';

export function platformFilter(value: string | null): PlatformFilter {
  return platforms.find(({ id }) => id === value)?.id ?? '';
}

export function activityPlatformName(value: string | null | undefined): string {
  return value === 'mcp' ? 'MCP (delegated activity)' : platformName(value);
}

export function platformName(value: string | null | undefined): string {
  const platform = platforms.find(({ id }) => id === value);
  if (!platform) return 'Unknown';
  return 'detail' in platform ? platform.detail : platform.label;
}
