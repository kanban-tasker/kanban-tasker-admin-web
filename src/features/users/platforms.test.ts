import { describe, expect, it } from 'vitest';
import { userSchema, usersSummarySchema } from '../../api/contracts';
import { activityPlatformName, platformFilter, platformName } from './platforms';

describe('user platform reporting', () => {
  it('supports legacy users without inventing a sign-up client', () => {
    const user = userSchema.parse({
      id: 12,
      displayName: 'Sample user',
      email: 'sample@example.test',
      createdAt: '2026-11-04T02:15:00Z',
      lastSeenAt: '2026-12-10T11:00:00Z',
      workspaceCount: 0,
      lastSignInPlatform: 'apple',
    });
    expect(platformName(user.signupPlatform)).toBe('Unknown');
    expect(platformName(user.lastSignInPlatform)).toBe('Apple (iOS or macOS)');
    expect(user.lastActivePlatform).toBeUndefined();
    expect(activityPlatformName('mcp')).toBe('MCP (delegated activity)');
    expect(activityPlatformName('web')).toBe('Web');
    expect(activityPlatformName(null)).toBe('Unknown');
    expect(user.stayedLocalAt).toBeUndefined();
    expect(platformName(null)).toBe('Unknown');
    expect(platformName('unrecognized')).toBe('Unknown');
    expect(platformName('mcp')).toBe('MCP (connection request)');
  });

  it('supports an older summary and distinguishes missing counts from zero', () => {
    const summary = {
      totalUsers: 2,
      active7Days: 2,
      active30Days: 2,
      establishedActive7Days: 0,
      establishedActive30Days: 0,
      calculatedAt: '2026-12-11T15:00:00Z',
    };
    expect(usersSummarySchema.parse(summary).platformCounts).toBeUndefined();
    expect(
      usersSummarySchema.parse({ ...summary, platformCounts: null }).platformCounts,
    ).toBeNull();
    const counts = [{ platform: 'ios', signupCount: 0, lastSignInCount: 1 }];
    expect(usersSummarySchema.parse({ ...summary, platformCounts: counts }).platformCounts).toEqual(
      counts,
    );
  });

  it('keeps an explicit Unknown selection distinct from no filter or an invalid value', () => {
    expect(platformFilter('unknown')).toBe('unknown');
    expect(platformFilter(null)).toBe('');
    expect(platformFilter('unrecognized')).toBe('');
    expect(platformFilter('macos')).toBe('macos');
  });
});
