import { describe, expect, it } from 'vitest';
import { authenticateAdmin } from '@/lib/admin-auth';

describe('authenticateAdmin', () => {
  it('accepts the mock admin credentials', async () => {
    await expect(authenticateAdmin({ email: 'admin@example.com', password: 'change-me' })).resolves.toEqual({ ok: true });
  });

  it('rejects invalid credentials', async () => {
    await expect(authenticateAdmin({ email: 'admin@example.com', password: 'wrong-password' })).resolves.toEqual({ ok: false });
  });
});
