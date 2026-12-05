/**
 * @dogethertech/zatca-phase2-tlv-validator
 * Zero-dependency Saudi ZATCA (FATOORA) Phase 1 & Phase 2 TLV QR encoder, decoder, and validator.
 * MIT License — DoGether Tech (https://dogethertech.com)
 */

const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder('utf-8', { fatal: true })

export const ZATCA_TLV_TAGS = Object.freeze({
  SELLER_NAME: 1,
  VAT_NUMBER: 2,
  TIMESTAMP: 3,
  INVOICE_TOTAL: 4,
  VAT_TOTAL: 5,
  INVOICE_HASH: 6,
  ECDSA_SIGNATURE: 7,
  ECDSA_PUBLIC_KEY: 8,
  CSID_STAMP: 9,
})

const UTF8_TAGS = new Set([1, 2, 3, 4, 5, 6])

function toUint8Array(value, tag) {
  if (value instanceof Uint8Array) return value
  if (typeof Buffer !== 'undefined' && Buffer.isBuffer(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
  }
  if (typeof value === 'string') {
    return textEncoder.encode(value)
  }
  throw new TypeError(`TLV tag ${tag} value must be a UTF-8 string or Uint8Array`)
}

function encodeTlvEntry(tag, valueBytes) {
  if (!Number.isInteger(tag) || tag < 1 || tag > 255) {
    throw new RangeError(`TLV tag must be an integer between 1 and 255; received ${tag}`)
  }
  if (valueBytes.length > 255) {
    throw new RangeError(`TLV tag ${tag} exceeds single-byte ZATCA length limit (255 bytes); got ${valueBytes.length}`)
  }
  const out = new Uint8Array(2 + valueBytes.length)
  out[0] = tag
  out[1] = valueBytes.length
  out.set(valueBytes, 2)
  return out
}

function concatBytes(chunks) {
  const total = chunks.reduce((sum, c) => sum + c.length, 0)
  const merged = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.length
  }
  return merged
}

function bytesToBase64(bytes) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64')
  }
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i])
  return btoa(binary)
}

function base64ToBytes(base64) {
  if (typeof base64 !== 'string' || !base64.trim()) {
    throw new TypeError('ZATCA QR payload must be a non-empty Base64 string')
  }
  const normalized = base64.trim()
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalized) || normalized.length % 4 !== 0) {
    throw new Error('Invalid Base64 format in ZATCA QR payload')
  }
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(normalized, 'base64')
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
  }
  const binary = atob(normalized)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/**
 * Encodes ZATCA Phase 1 (tags 1-5) or Phase 2 (tags 1-9) fields into a Base64 TLV QR payload.
 */
export function encodeZatcaTlv(fields) {
  if (!fields || typeof fields !== 'object') {
    throw new TypeError('fields object is required')
  }
  const ordered = [
    [ZATCA_TLV_TAGS.SELLER_NAME, fields.sellerName],
    [ZATCA_TLV_TAGS.VAT_NUMBER, fields.vatNumber],
    [ZATCA_TLV_TAGS.TIMESTAMP, fields.timestamp],
    [ZATCA_TLV_TAGS.INVOICE_TOTAL, fields.invoiceTotal != null ? String(fields.invoiceTotal) : undefined],
    [ZATCA_TLV_TAGS.VAT_TOTAL, fields.vatTotal != null ? String(fields.vatTotal) : undefined],
    [ZATCA_TLV_TAGS.INVOICE_HASH, fields.invoiceHash],
    [ZATCA_TLV_TAGS.ECDSA_SIGNATURE, fields.ecdsaSignature],
    [ZATCA_TLV_TAGS.ECDSA_PUBLIC_KEY, fields.ecdsaPublicKey],
    [ZATCA_TLV_TAGS.CSID_STAMP, fields.csidStamp],
  ]

  const chunks = []
  for (const [tag, raw] of ordered) {
    if (raw === undefined || raw === null) continue
    chunks.push(encodeTlvEntry(tag, toUint8Array(raw, tag)))
  }

  if (chunks.length === 0) {
    throw new Error('At least one TLV tag must be provided')
  }
  return bytesToBase64(concatBytes(chunks))
}

/**
 * Decodes a Base64 ZATCA TLV QR string into structured tags and parsed fields.
 */
export function decodeZatcaTlv(base64) {
  const bytes = base64ToBytes(base64)
  const tags = new Map()
  let offset = 0

  while (offset < bytes.length) {
    if (offset + 2 > bytes.length) {
      throw new Error(`Truncated TLV header at byte offset ${offset}`)
    }
    const tag = bytes[offset]
    const length = bytes[offset + 1]
    const valueStart = offset + 2
    const valueEnd = valueStart + length

    if (valueEnd > bytes.length) {
      throw new Error(`Truncated TLV value for tag ${tag}: declared ${length} bytes, only ${bytes.length - valueStart} remaining`)
    }
    if (tags.has(tag)) {
      throw new Error(`Duplicate TLV tag ${tag} encountered`)
    }

    const slice = bytes.slice(valueStart, valueEnd)
    tags.set(tag, {
      tag,
      length,
      raw: slice,
      base64: bytesToBase64(slice),
      text: UTF8_TAGS.has(tag) ? textDecoder.decode(slice) : undefined,
    })

    offset = valueEnd
  }

  return {
    tags,
    sellerName: tags.get(1)?.text ?? null,
    vatNumber: tags.get(2)?.text ?? null,
    timestamp: tags.get(3)?.text ?? null,
    invoiceTotal: tags.get(4)?.text ?? null,
    vatTotal: tags.get(5)?.text ?? null,
    invoiceHash: tags.get(6)?.text ?? null,
    ecdsaSignatureBase64: tags.get(7)?.base64 ?? null,
    ecdsaPublicKeyBase64: tags.get(8)?.base64 ?? null,
    csidStampBase64: tags.get(9)?.base64 ?? null,
  }
}

/**
 * Validates a ZATCA QR Base64 payload against Phase 1 (tags 1-5) or Phase 2 (tags 1-9) rules.
 */
export function validateZatcaQr(base64, options = {}) {
  const phase = options.phase === 1 ? 1 : 2
  const errors = []
  const warnings = []

  let decoded
  try {
    decoded = decodeZatcaTlv(base64)
  } catch (err) {
    return { valid: false, phase, errors: [err.message], warnings, decoded: null }
  }

  const requiredBase = [1, 2, 3, 4, 5]
  for (const tag of requiredBase) {
    if (!decoded.tags.has(tag) || decoded.tags.get(tag).length === 0) {
      errors.push(`Missing required ZATCA TLV tag ${tag}`)
    }
  }

  if (decoded.vatNumber && !/^3\d{13}3$/.test(decoded.vatNumber)) {
    errors.push(`Tag 2 (VAT Number) must be a 15-digit Saudi TRN starting and ending with '3'; got '${decoded.vatNumber}'`)
  }

  if (decoded.timestamp) {
    const parsedTime = Date.parse(decoded.timestamp)
    if (Number.isNaN(parsedTime) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(decoded.timestamp)) {
      errors.push(`Tag 3 (Timestamp) must be ISO-8601 format (YYYY-MM-DDTHH:mm:ssZ); got '${decoded.timestamp}'`)
    }
  }

  const invNum = decoded.invoiceTotal != null ? Number(decoded.invoiceTotal) : NaN
  const vatNum = decoded.vatTotal != null ? Number(decoded.vatTotal) : NaN
  if (decoded.invoiceTotal != null && (!/^\d+(\.\d{1,2})?$/.test(decoded.invoiceTotal) || Number.isNaN(invNum))) {
    errors.push(`Tag 4 (Invoice Total) must be a non-negative decimal with up to 2 fraction digits; got '${decoded.invoiceTotal}'`)
  }
  if (decoded.vatTotal != null && (!/^\d+(\.\d{1,2})?$/.test(decoded.vatTotal) || Number.isNaN(vatNum))) {
    errors.push(`Tag 5 (VAT Total) must be a non-negative decimal with up to 2 fraction digits; got '${decoded.vatTotal}'`)
  }
  if (!Number.isNaN(invNum) && !Number.isNaN(vatNum) && vatNum > invNum) {
    errors.push(`Tag 5 (VAT Total: ${vatNum}) cannot exceed Tag 4 (Invoice Total: ${invNum})`)
  }

  if (phase === 2) {
    for (const tag of [6, 7, 8]) {
      if (!decoded.tags.has(tag) || decoded.tags.get(tag).length === 0) {
        errors.push(`Missing required ZATCA Phase 2 cryptographic TLV tag ${tag}`)
      }
    }
    if (!decoded.tags.has(9) || decoded.tags.get(9).length === 0) {
      warnings.push('Tag 9 (CSID Cryptographic Stamp) is missing — required on simplified (B2C) Phase 2 invoices')
    }
  }

  return {
    valid: errors.length === 0,
    phase,
    errors,
    warnings,
    decoded,
  }
}
