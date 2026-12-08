import { describe, it, expect } from 'vitest';

import { getTypeOptionsFingerprint } from '../params';

const ts5 = { name: 'typescript', version: '5.9.3' };
const ts6 = { name: 'typescript', version: '6.0.3' };
const ts7 = { name: 'typescript', version: '7.1.0-beta' };
const tsrs = { name: 'tsrs', version: '0.18.0-ts7.1.0-dev.20260929' };

describe('getTypeOptionsFingerprint', () => {
  it('matches across compilers when `strict` is set explicitly', () => {
    const options = { strict: true };
    const fingerprint = getTypeOptionsFingerprint(options, ts5);
    expect(getTypeOptionsFingerprint(options, ts7)).toBe(fingerprint);
    expect(getTypeOptionsFingerprint(options, tsrs)).toBe(fingerprint);
  });

  it('differs across compilers when `strict` defaults differently', () => {
    const fingerprint = getTypeOptionsFingerprint({}, ts5);
    expect(getTypeOptionsFingerprint({}, ts6)).not.toBe(fingerprint);
    expect(getTypeOptionsFingerprint({}, ts7)).not.toBe(fingerprint);
    expect(getTypeOptionsFingerprint({}, tsrs)).not.toBe(fingerprint);
    expect(getTypeOptionsFingerprint({}, ts7)).toBe(
      getTypeOptionsFingerprint({ strict: true }, ts5)
    );
  });

  it('prefers `strictNullChecks` over `strict`', () => {
    expect(getTypeOptionsFingerprint({ strict: true, strictNullChecks: false }, ts7)).toBe(
      getTypeOptionsFingerprint({}, ts5)
    );
  });

  it('includes options that change inferred types', () => {
    const fingerprint = getTypeOptionsFingerprint({ strict: true }, ts7);
    expect(
      getTypeOptionsFingerprint({ strict: true, exactOptionalPropertyTypes: true }, ts7)
    ).not.toBe(fingerprint);
    expect(
      getTypeOptionsFingerprint({ strict: true, noUncheckedIndexedAccess: true }, ts7)
    ).not.toBe(fingerprint);
  });
});
