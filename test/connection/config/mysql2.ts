import type { AssertUnchanged, Changes } from './check.js'
import type { ConnectionOptions, SslOptions, TypeCastField, Connection } from 'mysql2'
import type { PxfObject } from 'node:tls'
import type { Readable } from 'node:stream'
import type { KeyLike, RsaPublicKey } from 'node:crypto'
import type { MysqlConfig } from '../../../src/types/database.js'

type Timezone = 'local' | 'Z' | (string & NonNullable<unknown>)
type AuthPlugin = (metadata: {
  connection: Connection
  command: string
}) => (data: Buffer) => Promise<string> | string | Buffer | Promise<Buffer> | null
type TypeCast = boolean | ((field: TypeCastField, next: () => unknown) => any)
type ReviewedSsl = {
  pfx?: string | Buffer | Array<string | Buffer | PxfObject>
  key?: string | string[] | Buffer | Buffer[]
  passphrase?: string
  cert?: string | string[] | Buffer | Buffer[]
  ca?: string | string[] | Buffer | Buffer[]
  crl?: string | string[] | Buffer | Buffer[]
  ciphers?: string
  ecdhCurve?: string
  sigalgs?: string
  secureOptions?: number
  rejectUnauthorized?: boolean
  minVersion?: string
  maxVersion?: string
  verifyIdentity?: boolean
}
type Reviewed = {
  decimalNumbers?: boolean
  user?: string
  password?: string
  password1?: string
  password2?: string
  password3?: string
  database?: string
  charset?: string
  host?: string
  port?: number
  localAddress?: string
  socketPath?: string
  timezone?: Timezone
  connectTimeout?: number
  stringifyObjects?: boolean
  noBackslashEscapes?: boolean
  insecureAuth?: boolean
  infileStreamFactory?: (path: string) => Readable
  typeCast?: TypeCast
  queryFormat?: (query: string, values: any) => void
  supportBigNumbers?: boolean
  bigNumberStrings?: boolean
  dateStrings?: boolean | Array<'TIMESTAMP' | 'DATETIME' | 'DATE'>
  debug?: any
  trace?: boolean
  multipleStatements?: boolean
  flags?: Array<string>
  ssl?: string | SslOptions
  rowsAsArray?: boolean
  enableKeepAlive?: boolean
  keepAliveInitialDelay?: number
  charsetNumber?: number
  compress?: boolean
  authSwitchHandler?: (data: any, callback: () => void) => any
  connectAttributes?: { [param: string]: any }
  isServer?: boolean
  maxPreparedStatements?: number
  maxAllowedPacket?: number
  pipelining?: boolean | number
  namedPlaceholders?: boolean
  nestTables?: boolean | string
  passwordSha1?: string
  pool?: any
  stream?: any
  uri?: string
  connectionLimit?: number
  maxIdle?: number
  idleTimeout?: number
  Promise?: any
  queueLimit?: number
  waitForConnections?: boolean
  disableEval?: boolean
  enableCleartextPlugin?: boolean
  allowPublicKeyRetrieval?: boolean
  serverPublicKey?: RsaPublicKey | KeyLike
  authPlugins?: { [key: string]: AuthPlugin }
  jsonStrings?: boolean
  gracefulEnd?: boolean
}
// Knex owns the pool and uses callback connections. Lucid needs flat object rows.
type Excluded =
  | 'pool'
  | 'connectionLimit'
  | 'maxIdle'
  | 'idleTimeout'
  | 'queueLimit'
  | 'waitForConnections'
  | 'Promise'
  | 'isServer'
  | 'rowsAsArray'
  | 'nestTables'
type Settings = NonNullable<Extract<MysqlConfig, { client: 'mysql2' }>['connection']>
// Common 22.x fields, Knex callbacks and narrowed any declarations.
type Overrides =
  | 'flags'
  | 'debug'
  | 'dateStrings'
  | 'typeCast'
  | 'timezone'
  | 'stream'
  | 'queryFormat'
  | 'authPlugins'
  | 'ssl'

export type Checks = [
  AssertUnchanged<Changes<ConnectionOptions, Reviewed>>,
  AssertUnchanged<Changes<Exclude<ConnectionOptions['ssl'], string | undefined>, ReviewedSsl>>,
  AssertUnchanged<
    Changes<
      Exclude<Settings['ssl'], false | string | undefined>,
      Omit<ReviewedSsl, 'ca'> & { ca?: string | Buffer | Array<string | Buffer> }
    >
  >,
  AssertUnchanged<Changes<Omit<Settings, Overrides>, Omit<Reviewed, Excluded | Overrides>>>,
]
