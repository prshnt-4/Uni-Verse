import { describe, expect, it } from 'vitest';
import { AVATARS, getAvatarById, getAvatarsByCategory } from '@/lib/data/avatars';

describe('lib/data/avatars', () => {
  it('provides 144 avatars across 3 categories', () => {
    expect(AVATARS).toHaveLength(144);
    expect(getAvatarsByCategory('regular')).toHaveLength(48);
    expect(getAvatarsByCategory('anime')).toHaveLength(48);
    expect(getAvatarsByCategory('japanese-anime')).toHaveLength(48);
  });

  it('resolves known avatar IDs and throws on unknown IDs', () => {
    expect(getAvatarById('regular-01').src).toBe('/avatars/regular/avatar-01.jpg');
    expect(() => getAvatarById('nonexistent-99')).toThrow('Unknown avatar id');
  });
});
