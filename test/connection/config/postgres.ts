import type { AssertUnchanged, Changes } from './check.js'
import type { ClientConfig } from 'pg'
import type { TypeId } from 'pg-types'
import type { Duplex } from 'node:stream'
import type { ConnectionOptions } from 'node:tls'
import type { PostgreConfig, RedshiftConfig } from '../../../src/types/database.js'
import type { ReviewedTls } from './tls.js'

type Reviewed = {
  user?: string
  database?: string
  password?: string | (() => string | Promise<string>)
  port?: number
  host?: string
  connectionString?: string
  keepAlive?: boolean
  stream?: () => Duplex | undefined
  statement_timeout?: false | number
  ssl?: boolean | ConnectionOptions
  enableChannelBinding?: boolean
  sslnegotiation?: 'postgres' | 'direct'
  query_timeout?: number
  lock_timeout?: number
  keepAliveInitialDelayMillis?: number
  idle_in_transaction_session_timeout?: number
  application_name?: string
  fallback_application_name?: string
  connectionTimeoutMillis?: number
  types?: { getTypeParser: (id: TypeId, format?: 'text' | 'binary') => any }
  options?: string
  client_encoding?: string
  pipeline?: boolean
}
type Settings = Exclude<PostgreConfig['connection'], string | undefined>

export type Checks = [
  AssertUnchanged<Changes<ClientConfig, Reviewed>>,
  AssertUnchanged<Changes<Exclude<ClientConfig['ssl'], boolean | undefined>, ReviewedTls>>,
  AssertUnchanged<Changes<Omit<Settings, 'types'>, Omit<Reviewed, 'types'>>>,
  AssertUnchanged<
    Changes<
      NonNullable<Settings['types']>,
      { getTypeParser: (oid: number, format: 'text' | 'binary') => any }
    >
  >,
  AssertUnchanged<
    Changes<
      { connection: RedshiftConfig['connection'] },
      { connection: PostgreConfig['connection'] }
    >
  >,
]
