import type { AssertUnchanged, Changes } from './check.js'
import type { ConnectionOptions, ConnectionAuthentication } from 'tedious'
import type { Metadata } from 'tedious/lib/metadata-parser.js'
import type { Socket } from 'node:net'
import type { SecureContextOptions } from 'node:tls'
import type { TokenCredential } from '@azure/core-auth'
import type { MssqlConfig } from '../../../src/types/database.js'
import type { ReviewedContext } from './tls.js'

type Reviewed = {
  abortTransactionOnError?: boolean
  appName?: string
  camelCaseColumns?: boolean
  cancelTimeout?: number
  columnNameReplacer?: (colName: string, index: number, metadata: Metadata) => string
  connectionRetryInterval?: number
  connector?: () => Promise<Socket>
  connectTimeout?: number
  connectionIsolationLevel?: number
  cryptoCredentialsDetails?: SecureContextOptions
  database?: string
  datefirst?: number
  dateFormat?: string
  debug?: { data: boolean; packet: boolean; payload: boolean; token: boolean }
  enableAnsiNull?: boolean
  enableAnsiNullDefault?: boolean
  enableAnsiPadding?: boolean
  enableAnsiWarnings?: boolean
  enableArithAbort?: boolean
  enableConcatNullYieldsNull?: boolean
  enableCursorCloseOnCommit?: boolean | null
  enableImplicitTransactions?: boolean
  enableNumericRoundabort?: boolean
  enableQuotedIdentifier?: boolean
  encrypt?: string | boolean
  fallbackToDefaultDb?: boolean
  instanceName?: string
  isolationLevel?: number
  language?: string
  localAddress?: string
  lowerCaseGuids?: boolean
  maxRetriesOnTransientErrors?: number
  multiSubnetFailover?: boolean
  packetSize?: number
  port?: number
  readOnlyIntent?: boolean
  requestTimeout?: number
  rowCollectionOnDone?: boolean
  rowCollectionOnRequestCompletion?: boolean
  tdsVersion?: string
  textsize?: number
  trustServerCertificate?: boolean
  serverName?: string
  useColumnNames?: boolean
  useUTC?: boolean
  workstationId?: string
}
type Authentication = {
  'default': { userName?: string; password?: string }
  'ntlm': { userName: string; password: string; domain: string }
  'token-credential': { credential: TokenCredential }
  'azure-active-directory-password': {
    userName: string
    password: string
    clientId: string
    tenantId: string
  }
  'azure-active-directory-access-token': { token: string }
  'azure-active-directory-default': { clientId?: string }
  'azure-active-directory-msi-vm': { clientId?: string }
  'azure-active-directory-msi-app-service': { clientId?: string }
  'azure-active-directory-service-principal-secret': {
    clientId: string
    clientSecret: string
    tenantId: string
  }
}
type Settings = NonNullable<MssqlConfig['connection']>
// Knex consumes rows by index and uses original column names.
type Excluded =
  | 'camelCaseColumns'
  | 'columnNameReplacer'
  | 'rowCollectionOnDone'
  | 'rowCollectionOnRequestCompletion'
  | 'useColumnNames'
// Knex handles mapBinding. Keep the 22.x isolation strings and trustedConnection.
type Overrides = 'mapBinding' | 'trustedConnection' | 'isolationLevel' | 'encrypt'

export type Checks = [
  AssertUnchanged<Changes<ConnectionOptions, Reviewed>>,
  AssertUnchanged<
    Changes<{ [A in ConnectionAuthentication as A['type']]: A['options'] }, Authentication>
  >,
  AssertUnchanged<
    Changes<Record<NonNullable<Settings['type']>, true>, Record<keyof Authentication, true>>
  >,
  AssertUnchanged<
    Changes<NonNullable<ConnectionOptions['cryptoCredentialsDetails']>, ReviewedContext>
  >,
  AssertUnchanged<
    Changes<Omit<NonNullable<Settings['options']>, Overrides>, Omit<Reviewed, Excluded | Overrides>>
  >,
]
