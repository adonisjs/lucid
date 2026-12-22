import type { AssertUnchanged, Changes } from './check.js'
import type {
  ConnectionAttributes,
  TokenAuthConfigAzure,
  TransactionPriority,
  TokenAuthConfigOci,
  EndUserSecurityParameters,
  AccessToken,
  AccessTokenConfigAzure,
  AccessTokenConfigOCI,
  AppContextOpts,
} from 'oracledb'
import type { OracleConfig } from '../../../src/types/database.js'

// The adapter constructs a fresh options object. All other driver attributes
// are excluded, even when getConnection accepts them directly.
type Reviewed = {
  tokenAuthConfigAzure?: TokenAuthConfigAzure
  txnPriority?: TransactionPriority
  tokenAuthConfigOci?: TokenAuthConfigOci
  endUserSecParams?: EndUserSecurityParameters
  accessToken?: AccessToken
  accessTokenConfig?: AccessTokenConfigAzure | AccessTokenConfigOCI
  appContext?: Array<AppContextOpts>
  connectString?: string
  connectionString?: string
  walletPassword?: string
  walletLocation?: string
  edition?: string
  events?: boolean
  externalAuth?: boolean
  matchAny?: boolean
  newPassword?: string
  password?: string
  sslAllowWeakDNMatch?: boolean
  httpsProxy?: string
  httpsProxyPort?: number
  debugJdwp?: string
  retryCount?: number
  retryDelay?: number
  connectTimeout?: number
  transportConnectTimeout?: number
  expireTime?: number
  sdu?: number
  connectionIdPrefix?: string
  configDir?: string
  sourceRoute?: string
  sslServerCertDN?: string
  sslServerDNMatch?: boolean
  poolAlias?: string
  privilege?: number
  shardingKey?: Array<string | number | Date | Buffer>
  stmtCacheSize?: number
  superShardingKey?: Array<string | number | Date | Buffer>
  tag?: string
  user?: string
  username?: string
  useEzTLS?: boolean
  useSNI?: boolean
  networkCompression?: boolean
  networkCompressionThreshold?: number
  driverName?: string
  machine?: string
  osUser?: string
  program?: string
  terminal?: string
  walletContent?: string
}
type Forwarded = 'connectString' | 'user' | 'password' | 'externalAuth' | 'stmtCacheSize'
type Settings = NonNullable<OracleConfig['connection']>

export type Checks = [
  AssertUnchanged<Changes<ConnectionAttributes, Reviewed>>,
  AssertUnchanged<Changes<Pick<Settings, Forwarded>, Pick<Reviewed, Forwarded>>>,
]
