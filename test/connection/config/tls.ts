import type { AssertUnchanged, Changes } from './check.js'
import type { LookupFunction } from 'node:net'
import type { Duplex } from 'node:stream'
import type {
  SecureContext,
  KeyObject,
  PxfObject,
  PeerCertificate,
  PSKCallbackNegotation,
  SecureContextOptions,
  ConnectionOptions,
} from 'node:tls'
type SecureVersion = 'TLSv1' | 'TLSv1.1' | 'TLSv1.2' | 'TLSv1.3'
type CertificateCompressionAlgorithm = 'zlib' | 'brotli' | 'zstd'
export type ReviewedContext = {
  ALPNCallback?: (arg: { servername: string; protocols: string[] }) => string | undefined
  allowPartialTrustChain?: boolean
  ca?: string | Buffer | Array<string | Buffer>
  cert?: string | Buffer | Array<string | Buffer>
  certificateCompression?: readonly CertificateCompressionAlgorithm[]
  sigalgs?: string
  ciphers?: string
  clientCertEngine?: string
  crl?: string | Buffer | Array<string | Buffer>
  dhparam?: string | Buffer
  ecdhCurve?: string
  honorCipherOrder?: boolean
  key?: string | Buffer | Array<string | Buffer | KeyObject>
  privateKeyEngine?: string
  privateKeyIdentifier?: string
  maxVersion?: SecureVersion
  minVersion?: SecureVersion
  passphrase?: string
  pfx?: string | Buffer | Array<string | Buffer | PxfObject>
  secureOptions?: number
  secureProtocol?: string
  sessionIdContext?: string
  ticketKeys?: Buffer
  sessionTimeout?: number
}
export type ReviewedTls = ReviewedContext & {
  secureContext?: SecureContext
  enableTrace?: boolean
  requestCert?: boolean
  ALPNProtocols?: readonly string[] | NodeJS.ArrayBufferView
  SNICallback?: (servername: string, cb: (err: Error | null, ctx?: SecureContext) => void) => void
  rejectUnauthorized?: boolean
  requestOCSP?: boolean
  host?: string
  port?: number
  path?: string
  socket?: Duplex
  checkServerIdentity?: (hostname: string, cert: PeerCertificate) => Error | undefined
  servername?: string
  session?: Buffer
  minDHSize?: number
  lookup?: LookupFunction
  timeout?: number
  pskCallback?: (hint: string | null) => PSKCallbackNegotation | null
}
export type Checks = [
  AssertUnchanged<Changes<SecureContextOptions, ReviewedContext>>,
  AssertUnchanged<Changes<ConnectionOptions, ReviewedTls>>,
]
