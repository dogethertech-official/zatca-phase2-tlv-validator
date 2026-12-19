# `@dogethertech/zatca-phase2-tlv-validator`

Zero-dependency, MIT-licensed **Saudi ZATCA (FATOORA) Phase 1 & Phase 2 TLV QR** encoder, binary decoder, and schema validator for Node.js (`>=18`) and modern browsers.

Built and maintained by **[DoGether Tech (دوجيذر تك)](https://dogethertech.com)** for custom ERP, POS, and accounting integrations targeting Saudi Arabia's ZATCA Phase 2 Clearance (B2B) and Reporting (B2C) architecture.

## Features

- **Exact UTF-8 multi-byte TLV encoding** for Arabic & English seller names (`Tag | ByteLength | Bytes`).
- **Phase 1 (Tags 1–5)** and **Phase 2 (Tags 1–9)** support including SHA-256 XML Invoice Hash (`Tag 6`), ECDSA Signature (`Tag 7`), ECDSA Public Key (`Tag 8`), and CSID Cryptographic Stamp (`Tag 9`).
- **Strict validation** of Saudi 15-digit VAT numbers (`3xxxxxxxxxxxxx3`), ISO-8601 timestamps, decimal invoice/VAT bounds, and truncated/duplicate TLV streams.
- **Zero runtime dependencies** with TypeScript declarations included (`src/index.d.ts`).

## Installation

```bash
npm install @dogethertech/zatca-phase2-tlv-validator
```

## Usage

```js
import { encodeZatcaTlv, validateZatcaQr } from '@dogethertech/zatca-phase2-tlv-validator'

const qrBase64 = encodeZatcaTlv({
  sellerName: 'شركة دوجيذر تك للبرمجيات',
  vatNumber: '310122393500003',
  timestamp: '2026-12-05T14:30:00Z',
  invoiceTotal: '1150.00',
  vatTotal: '150.00',
  invoiceHash: '47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=',
  ecdsaSignature: new Uint8Array(64),
  ecdsaPublicKey: new Uint8Array(65),
  csidStamp: new Uint8Array(32),
})

const result = validateZatcaQr(qrBase64, { phase: 2 })
console.log(result.valid, result.errors, result.decoded?.sellerName)
```

## ZATCA TLV Tag Reference

| Tag | Field | Encoding | Phase |
| :---: | :--- | :--- | :---: |
| `1` | Seller Name | UTF-8 | Phase 1 & 2 |
| `2` | Seller VAT Registration Number (15 digits) | UTF-8 (`3...3`) | Phase 1 & 2 |
| `3` | Invoice Timestamp (ISO-8601) | UTF-8 | Phase 1 & 2 |
| `4` | Invoice Total (with VAT) | UTF-8 decimal | Phase 1 & 2 |
| `5` | VAT Total | UTF-8 decimal | Phase 1 & 2 |
| `6` | SHA-256 XML Invoice Hash (Base64 string) | UTF-8 | Phase 2 |
| `7` | ECDSA Signature | Binary bytes | Phase 2 |
| `8` | ECDSA Public Key | Binary bytes | Phase 2 |
| `9` | Cryptographic Stamp (CSID Signature, B2C Simplified) | Binary bytes | Phase 2 (B2C) |

## Run Tests

```bash
npm test
```

## Related Engineering Resources (DoGether Tech)

- **npm package:** [`@dogethertech/zatca-phase2-tlv-validator`](https://www.npmjs.com/package/@dogethertech/zatca-phase2-tlv-validator) (`npm i @dogethertech/zatca-phase2-tlv-validator`)
- [Free ZATCA Phase 2 Compliance Checker (EN)](https://dogethertech.com/en/tools/zatca-compliance-checker) · [Arabic Version](https://dogethertech.com/tools/zatca-compliance-checker)
- [ZATCA Phase 2 (FATOORA) Engineering Study](https://dogethertech.com/technical-studies/zatca-phase2-fatoora-integration)
- [Custom ERP Software Architecture for Saudi Arabia](https://dogethertech.com/en/saudi-arabia/erp-software)

## License

MIT © 2026 [DoGether Tech](https://dogethertech.com)
