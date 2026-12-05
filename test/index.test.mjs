import test from 'node:test'
import assert from 'node:assert/strict'
import { encodeZatcaTlv, decodeZatcaTlv, validateZatcaQr } from '../src/index.mjs'

test('round-trips ZATCA Phase 1 Arabic seller name with exact UTF-8 byte lengths', () => {
  const qr = encodeZatcaTlv({
    sellerName: 'شركة دوجيذر تك للبرمجيات',
    vatNumber: '310122393500003',
    timestamp: '2026-12-05T14:30:00Z',
    invoiceTotal: '1150.00',
    vatTotal: '150.00',
  })
  const result = validateZatcaQr(qr, { phase: 1 })
  assert.equal(result.valid, true)
  assert.equal(result.errors.length, 0)
  assert.equal(result.decoded.sellerName, 'شركة دوجيذر تك للبرمجيات')
  assert.equal(result.decoded.vatNumber, '310122393500003')
  assert.equal(result.decoded.invoiceTotal, '1150.00')
  assert.equal(result.decoded.vatTotal, '150.00')
})

test('validates complete ZATCA Phase 2 (9-tag) cryptographic QR payload', () => {
  const qr = encodeZatcaTlv({
    sellerName: 'DoGether Demo Trading LLC',
    vatNumber: '300000000000003',
    timestamp: '2026-12-05T14:35:00Z',
    invoiceTotal: '2300.00',
    vatTotal: '300.00',
    invoiceHash: '47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=',
    ecdsaSignature: new Uint8Array(64).fill(0xab),
    ecdsaPublicKey: new Uint8Array(65).fill(0x04),
    csidStamp: new Uint8Array(32).fill(0x7f),
  })
  const result = validateZatcaQr(qr, { phase: 2 })
  assert.equal(result.valid, true)
  assert.equal(result.errors.length, 0)
  assert.equal(result.warnings.length, 0)
  assert.equal(result.decoded.tags.size, 9)
  assert.equal(result.decoded.tags.get(7).length, 64)
  assert.equal(result.decoded.tags.get(8).length, 65)
  assert.equal(result.decoded.tags.get(9).length, 32)
})

test('rejects Phase 1 QR when validated strictly against Phase 2', () => {
  const qr = encodeZatcaTlv({
    sellerName: 'Riyadh Industrial Supply',
    vatNumber: '310122393500003',
    timestamp: '2026-12-05T14:30:00Z',
    invoiceTotal: '115.00',
    vatTotal: '15.00',
  })
  const result = validateZatcaQr(qr, { phase: 2 })
  assert.equal(result.valid, false)
  assert.ok(result.errors.some((e) => e.includes('tag 6')))
  assert.ok(result.errors.some((e) => e.includes('tag 7')))
  assert.ok(result.errors.some((e) => e.includes('tag 8')))
  assert.ok(result.warnings.some((w) => w.includes('Tag 9')))
})

test('rejects invalid Saudi 15-digit VAT number and VAT > Invoice Total', () => {
  const qr = encodeZatcaTlv({
    sellerName: 'Test Store',
    vatNumber: '123456789012345',
    timestamp: '2026-12-05T14:30:00Z',
    invoiceTotal: '100.00',
    vatTotal: '150.00',
  })
  const result = validateZatcaQr(qr, { phase: 1 })
  assert.equal(result.valid, false)
  assert.ok(result.errors.some((e) => e.includes('Tag 2')))
  assert.ok(result.errors.some((e) => e.includes('cannot exceed')))
})

test('throws on truncated TLV byte stream or malformed Base64', () => {
  assert.throws(() => decodeZatcaTlv('!!!not-base64!!!'), /Invalid Base64/)
  const truncated = Buffer.from([1, 10, 65, 66]).toString('base64')
  assert.throws(() => decodeZatcaTlv(truncated), /Truncated TLV value/)
})
