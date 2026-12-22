import { describe, it, expect } from 'vitest';

import { semverComply } from '../semver';

describe('semverComply', () => {
  it('compares full versions and ranges', () => {
    expect(semverComply('5.4.2', '4.1.0')).toBe(true);
    expect(semverComply('^5.4.2', '4.1.0')).toBe(true);
    expect(semverComply('4.0.5', '4.1.0')).toBe(false);
  });

  it('accepts ranges with omitted minor or patch versions', () => {
    expect(semverComply('^5', '4.1.0')).toBe(true);
    expect(semverComply('~5.4', '4.1.0')).toBe(true);
    expect(semverComply('5.x', '4.1.0')).toBe(true);
    expect(semverComply('^1', '1.0.0')).toBe(true);
    expect(semverComply('workspace:^1', '1.0.0')).toBe(true);
  });

  it('rejects partial versions below the minimum', () => {
    expect(semverComply('^4', '4.1.0')).toBe(false);
    expect(semverComply('~5.4', '5.5.0')).toBe(false);
  });

  it('rejects versions without any number', () => {
    expect(semverComply('latest', '1.0.0')).toBe(false);
  });
});
