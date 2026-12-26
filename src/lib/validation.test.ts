import assert from 'node:assert/strict';
import test from 'node:test';
import { clampString, isSafeHttpUrl, isValidFirestoreId } from './validation.ts';

test('isValidFirestoreId accepts safe ids and rejects path traversal', () => {
  assert.equal(isValidFirestoreId('mat_abc-123'), true);
  assert.equal(isValidFirestoreId('../evil'), false);
  assert.equal(isValidFirestoreId('a/b'), false);
  assert.equal(isValidFirestoreId(''), false);
});

test('isSafeHttpUrl allows http/https and rejects javascript/data schemes', () => {
  assert.equal(isSafeHttpUrl('https://learnsphere.ai/docs'), true);
  assert.equal(isSafeHttpUrl('http://example.com'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,hi'), false);
});

test('clampString trims and caps length', () => {
  assert.equal(clampString('  hello world  ', 5), 'hello');
});
