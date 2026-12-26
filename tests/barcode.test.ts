import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expandUpcE, hasValidCheckDigit, normalizeScannedCode } from '../src/domain/barcode';

test('clé de contrôle GTIN', () => {
  assert.ok(hasValidCheckDigit('3017620422003')); // EAN-13
  assert.ok(hasValidCheckDigit('96385074')); // EAN-8
  assert.ok(hasValidCheckDigit('036000291452')); // UPC-A
  assert.ok(!hasValidCheckDigit('3017620422004'));
  assert.ok(!hasValidCheckDigit('036000291453'));
  assert.ok(!hasValidCheckDigit('1234567')); // trop court
  assert.ok(!hasValidCheckDigit('12345678901')); // 11 chiffres : aucun format
});

test('UPC-E vers UPC-A', () => {
  assert.equal(expandUpcE('04252614'), '042100005264');
  assert.equal(expandUpcE('01234505'), '012000003455');
  assert.equal(expandUpcE('21234505'), null); // système de numérotation invalide
  assert.ok(hasValidCheckDigit(expandUpcE('04252614')!));
});

test('code scanné : seul un code sûr passe', () => {
  assert.equal(normalizeScannedCode('ean13', '3017620422003'), '3017620422003');
  assert.equal(normalizeScannedCode('upc_a', '036000291452'), '036000291452');
  assert.equal(normalizeScannedCode('upc_e', '04252614'), '042100005264');
  assert.equal(normalizeScannedCode('ean13', '3017620422004'), null); // lecture ratée
  assert.equal(normalizeScannedCode('qr', 'https://exemple.com'), null);
  assert.equal(normalizeScannedCode('ean13', ''), null);
});
