export declare const ZATCA_TLV_TAGS: Readonly<{
  SELLER_NAME: 1
  VAT_NUMBER: 2
  TIMESTAMP: 3
  INVOICE_TOTAL: 4
  VAT_TOTAL: 5
  INVOICE_HASH: 6
  ECDSA_SIGNATURE: 7
  ECDSA_PUBLIC_KEY: 8
  CSID_STAMP: 9
}>

export interface ZatcaTlvFields {
  sellerName: string
  vatNumber: string
  timestamp: string
  invoiceTotal: string | number
  vatTotal: string | number
  invoiceHash?: string
  ecdsaSignature?: string | Uint8Array
  ecdsaPublicKey?: string | Uint8Array
  csidStamp?: string | Uint8Array
}

export interface DecodedTlvTag {
  tag: number
  length: number
  raw: Uint8Array
  base64: string
  text?: string
}

export interface DecodedZatcaTlv {
  tags: Map<number, DecodedTlvTag>
  sellerName: string | null
  vatNumber: string | null
  timestamp: string | null
  invoiceTotal: string | null
  vatTotal: string | null
  invoiceHash: string | null
  ecdsaSignatureBase64: string | null
  ecdsaPublicKeyBase64: string | null
  csidStampBase64: string | null
}

export interface ZatcaValidationResult {
  valid: boolean
  phase: 1 | 2
  errors: string[]
  warnings: string[]
  decoded: DecodedZatcaTlv | null
}

export declare function encodeZatcaTlv(fields: ZatcaTlvFields): string
export declare function decodeZatcaTlv(base64: string): DecodedZatcaTlv
export declare function validateZatcaQr(
  base64: string,
  options?: { phase?: 1 | 2 },
): ZatcaValidationResult
