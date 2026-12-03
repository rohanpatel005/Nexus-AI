import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { encryptSecret, decryptSecret, sha256 } from '../src/utils/crypto';
import { createApp } from '../src/app';

describe('Crypto & Security Utilities', () => {
  it('encrypts and decrypts API keys with AES-256-GCM', () => {
    const secret = 'AIzaSyTestKey1234567890';
    const { encrypted, iv, authTag } = encryptSecret(secret);
    expect(encrypted).not.toBe(secret);
    expect(iv).toHaveLength(24);
    expect(authTag).toHaveLength(32);
    expect(decryptSecret(encrypted, iv, authTag)).toBe(secret);
  });

  it('produces deterministic SHA-256 hashes for refresh tokens', () => {
    const h1 = sha256('sample-token');
    const h2 = sha256('sample-token');
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });
});

describe('Express API Security & Validation', () => {
  const app = createApp();

  it('GET /api/health returns service status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status');
    expect(res.body).toHaveProperty('timestamp');
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/conversations');
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('UNAUTHORIZED');
  });

  it('validates signup payload with Zod', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ email: 'not-an-email', password: 'short', displayName: 'A' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });
});
