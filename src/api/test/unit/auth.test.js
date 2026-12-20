import { expect, test } from '@jest/globals';
import { registration, createAuthService } from '../../src/modules/auth/auth.service.js';

const valid = { name: 'An', email: 'An@example.org', phone: '12345678', password: 'abcdefgh', role: 'PLAYER' };
test('TC-003 accepts both eight-character boundaries', () => {
  expect(registration(valid)).toEqual({ ...valid, email: 'an@example.org' });
});
test.each([
  { password: '1234567' }, { phone: '1234567' }, { role: 'ADMIN' }, { email: ' ' },
  { name: null }, { password: 'x'.repeat(73) }, { password: 12345678 },
])('TC-004/005/006/009 rejects invalid registration %j', fields => {
  expect(() => registration({ ...valid, ...fields })).toThrow(expect.objectContaining({ code: 'VALIDATION_ERROR' }));
});
test('requires signing configuration', () => {
  expect(() => createAuthService({}, '')).toThrow('JWT_SECRET');
});
