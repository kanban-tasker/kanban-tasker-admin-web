import { describe, expect, it } from 'vitest';
import { contextSchema } from '../../api/contracts';
import { announcementAudienceMode, audienceLabel, audienceName, audienceOptions } from './audience';

const context = { displayName: 'Test admin', environment: 'Development' };

describe('server announcement audiences', () => {
  it.each([
    [{}, 'managed'],
    [{ billingEnabled: true }, 'managed'],
    [{ announcementAudienceMode: 'independent' }, 'independent'],
    [{ billingEnabled: false }, 'allOnly'],
    [{ billingEnabled: false, announcementAudienceMode: 'managed' }, 'allOnly'],
    [{ announcementAudienceMode: 'allOnly' }, 'allOnly'],
  ])('reads %j', (fields, expected) => {
    expect(announcementAudienceMode(contextSchema.parse({ ...context, ...fields }))).toBe(expected);
  });

  it.each([
    ['managed', 'Personal'],
    ['independent', 'Paid'],
  ] as const)('keeps the stored keys for %s plans', (mode, label) => {
    expect(audienceOptions(mode)).toEqual(['all', 'free', 'personal']);
    expect(audienceName('personal', mode)).toBe(label);
    expect(audienceLabel('personal', mode)).toBe(label + ' users');
    expect(audienceLabel('free', mode)).toBe('Free users');
  });

  it('only offers everyone and the saved targeting choice without billing', () => {
    expect(audienceOptions('allOnly')).toEqual(['all']);
    expect(audienceOptions('allOnly', 'all')).toEqual(['all']);
    expect(audienceOptions('allOnly', 'free')).toEqual(['all', 'free']);
    expect(audienceOptions('allOnly', 'personal')).toEqual(['all', 'personal']);
  });
});
