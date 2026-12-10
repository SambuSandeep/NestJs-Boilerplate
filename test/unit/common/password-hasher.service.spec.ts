import { PasswordHasherService } from '@common/security/password-hasher.service';

describe('PasswordHasherService', () => {
  const hasher = new PasswordHasherService();

  it('produces an argon2id hash that never contains the plain password', async () => {
    const hash = await hasher.hash('correct horse battery staple');

    expect(hash).toMatch(/^\$argon2id\$/);
    expect(hash).not.toContain('correct horse');
  });

  it('verifies matching and rejects non-matching passwords', async () => {
    const hash = await hasher.hash('S3cure-password!');

    await expect(hasher.verify(hash, 'S3cure-password!')).resolves.toBe(true);
    await expect(hasher.verify(hash, 'wrong-password')).resolves.toBe(false);
  });

  it('returns false instead of throwing for malformed hashes', async () => {
    await expect(hasher.verify('not-a-hash', 'anything')).resolves.toBe(false);
  });

  it('does not require a rehash for hashes created with current parameters', async () => {
    const hash = await hasher.hash('S3cure-password!');

    expect(hasher.needsRehash(hash)).toBe(false);
  });
});
