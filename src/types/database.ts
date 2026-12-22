/*
 * @adonisjs/lucid
 *
 * (c) Harminder Virk <virk@adonisjs.com>
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Knex } from 'knex'
import type { Pool } from 'tarn'
import type { EventEmitter } from 'node:events'
import type { Socket } from 'node:net'
import type { Duplex, Readable } from 'node:stream'
import type { KeyLike, RsaPublicKey } from 'node:crypto'
import type { PxfObject, SecureContextOptions } from 'node:tls'
import type { Emitter } from '@adonisjs/core/events'
import { type LucidModel, type ModelQueryBuilderContract } from './model.js'
import {
  type FromTable,
  type RawQueryBindings,
  type RawBuilderContract,
  type RawQueryBuilderContract,
  type ReferenceBuilderContract,
  type InsertQueryBuilderContract,
  type DatabaseQueryBuilderContract,
} from './querybuilder.js'
import { type OrmSchemaGeneratorConfig } from './schema_generator.ts'

/**
 * Same as knex. Need to redefine, as knex doesn't export this
 * type
 */
export type IsolationLevels =
  'read uncommitted' | 'read committed' | 'snapshot' | 'repeatable read' | 'serializable'

/**
 * Options accepted when creating a transaction. These options are
 * ignored by savepoints (nested transactions)
 */
export type TransactionOptions = {
  isolationLevel?: IsolationLevels

  /**
   * Start the transaction in read only mode. Ignored by SQLite, MSSQL
   * and Oracle
   */
  readOnly?: boolean
}

export type ColumnInfo = Knex.ColumnInfo

/**
 * Migration node returned by the migration source
 * implementation
 */
export type FileNode<T> = {
  absPath: string
  name: string
  getSource: () => T | Promise<T>
}

/**
 * Dialect specific methods
 */
export interface DialectContract {
  readonly name:
    | 'mssql'
    | 'mysql'
    | 'oracledb'
    | 'postgres'
    | 'redshift'
    | 'sqlite3'
    | 'libsql'
    | 'better-sqlite3'
  readonly dateTimeFormat: string

  readonly version?: string
  readonly supportsAdvisoryLocks: boolean
  readonly supportsViews: boolean
  readonly supportsTypes: boolean
  readonly supportsDomains: boolean
  readonly supportsReturningStatement: boolean

  getAllTables(schemas?: string[]): Promise<string[]>
  getAllTablesWithSchema(schemas?: string[]): Promise<{ name: string; schema?: string }[]>
  dropAllTables(schemas?: string[]): Promise<void>

  getAllViews(schemas?: string[]): Promise<string[]>
  dropAllViews(schemas?: string[]): Promise<void>

  getAllTypes(schemas?: string[]): Promise<string[]>
  dropAllTypes(schemas?: string[]): Promise<void>

  getAllDomains(schemas?: string[]): Promise<string[]>
  dropAllDomains(schemas?: string[]): Promise<void>

  truncate(table: string, cascade?: boolean): Promise<void>
  truncateAllTables(excludeTables?: string[], schemas?: string[]): Promise<void>

  getPrimaryKeys(tableName: string): Promise<string[]>

  getAdvisoryLock(key: string | number, timeout?: number): Promise<boolean>
  releaseAdvisoryLock(key: string | number): Promise<boolean>
}

/**
 * Dialect specific implementation of database level administration
 * operations like creating or dropping a database.
 *
 * The methods are static (exposed on the dialect class) since the
 * database in question may not exist yet and therefore no lucid
 * connection can be established.
 */
export type DialectAdministrationContract =
  | {
      /**
       * The dialect stores the database inside a file on
       * disk (sqlite, libsql)
       */
      usesFileDatabase: true
    }
  | {
      usesFileDatabase?: false

      /**
       * The database to connect to when running "CREATE DATABASE"
       * and "DROP DATABASE" queries. Set to null when the dialect
       * accepts connections without a selected database (MySQL)
       */
      maintenanceDatabase: string | null

      /**
       * Returns a boolean to know if the given database exists. The
       * client is connected to the maintenance database
       */
      databaseExists(client: Knex, databaseName: string): Promise<boolean>
    }

/**
 * Shape of the transaction function to create a new transaction
 */
export interface TransactionFn {
  <T>(
    callback: (trx: TransactionClientContract) => Promise<T>,
    options?: TransactionOptions
  ): Promise<T>
  (options?: TransactionOptions): Promise<TransactionClientContract>
}

/**
 * Shape of the query client, that is used to retrieve instances
 * of query builder
 */
export interface QueryClientContract {
  emitter: Emitter<any>

  /**
   * Tells if client is a transaction client or not
   */
  readonly isTransaction: boolean

  /**
   * The database dialect in use
   */
  readonly dialect: DialectContract

  /**
   * The client mode in which it is execute queries
   */
  readonly mode: 'dual' | 'write' | 'read'

  /**
   * The name of the connection from which the client
   * was originated
   */
  readonly connectionName: string

  /**
   * Is debug enabled on the connection or not. Also opens up the API to
   * disable debug for a given client
   */
  debug: boolean

  /**
   * A raw connection of the pool that the client uses for each query,
   * its schema queries and its transactions. The client never acquires
   * or releases it. The owner of the connection releases it.
   */
  readonly pinnedConnection?: unknown

  /**
   * Returns schema instance for the write client
   */
  schema: Knex.SchemaBuilder

  /**
   * Returns the read and write clients
   */
  getReadClient(): Knex<any, any>
  getWriteClient(): Knex<any, any>

  /**
   * Returns the query builder for a given model
   */
  modelQuery<T extends LucidModel, Result = T>(model: T): ModelQueryBuilderContract<T, Result>

  /**
   * Returns the knex query builder instance
   */
  knexQuery(): Knex.QueryBuilder

  /**
   * Returns the knex raw query builder instance
   */
  knexRawQuery(sql: string, bindings?: RawQueryBindings): Knex.Raw

  /**
   * Get new query builder instance for select, update and
   * delete calls
   */
  query<Result = any>(): DatabaseQueryBuilderContract<Result>

  /**
   * Get new query builder instance inserts
   */
  insertQuery<ReturnColumns = any>(): InsertQueryBuilderContract<ReturnColumns[]>

  /**
   * Get raw query builder instance
   */
  rawQuery<Result = any>(sql: string, bindings?: RawQueryBindings): RawQueryBuilderContract<Result>

  /**
   * Returns instance of reference builder
   */
  ref(reference: string): ReferenceBuilderContract

  /**
   * Returns instance of raw builder
   */
  raw(sql: string, bindings?: RawQueryBindings): RawBuilderContract

  /**
   * Truncate a given table
   */
  truncate(table: string, cascade?: boolean): Promise<void>

  /**
   * Truncate all tables
   */
  truncateAllTables(excludeTables?: string[], schemas?: string[]): Promise<void>

  /**
   * Returns columns info for a given table
   */
  columnsInfo(
    table: string,
    column?: string,
    schema?: string
  ): Promise<{ [column: string]: Knex.ColumnInfo }>
  columnsInfo(table: string, column: string, schema?: string): Promise<Knex.ColumnInfo>

  /**
   * Returns the primary key column names for a given table
   */
  getPrimaryKeys(tableName: string): Promise<string[]>

  /**
   * Get all tables of the database
   */
  getAllTables(schemas?: string[]): Promise<string[]>

  /**
   * Get all tables with their schema names
   */
  getAllTablesWithSchema(schemas?: string[]): Promise<{ name: string; schema?: string }[]>

  /**
   * Returns an array of all views names for one or many schemas
   */
  getAllViews(schemas?: string[]): Promise<string[]>

  /**
   * Returns an array of all types names
   */
  getAllTypes(schemas?: string[]): Promise<string[]>

  /**
   * Returns an array of all domain names
   */
  getAllDomains(schemas?: string[]): Promise<string[]>

  /**
   * Drop all tables inside database
   */
  dropAllTables(schemas?: string[]): Promise<void>

  /**
   * Drop all views inside the database
   */
  dropAllViews(schemas?: string[]): Promise<void>

  /**
   * Drop all types inside the database
   */
  dropAllTypes(schemas?: string[]): Promise<void>

  /**
   * Drop all domains inside the database
   */
  dropAllDomains(schemas?: string[]): Promise<void>

  /**
   * Same as `query()`, but also selects the table for the query. The `from` method
   * doesn't allow defining the return type and one must use `query` to define
   * that.
   */
  from: FromTable<DatabaseQueryBuilderContract<any>>

  /**
   * Same as `insertQuery()`, but also selects the table for the query.
   * The `table` method doesn't allow defining the return type and
   * one must use `insertQuery` to define that.
   */
  table: <ReturnColumns = any>(table: string) => InsertQueryBuilderContract<ReturnColumns[]>

  /**
   * Get instance of transaction client
   */
  transaction: TransactionFn

  /**
   * Work with advisory locks
   */
  getAdvisoryLock(key: string | number, timeout?: number): Promise<boolean>
  releaseAdvisoryLock(key: string | number): Promise<boolean>
}

/**
 * The shape of transaction client to run queries under a given
 * transaction on a single connection
 */
export interface TransactionClientContract extends QueryClientContract, EventEmitter {
  knexClient: Knex.Transaction

  /**
   * Is transaction completed or not
   */
  isCompleted: boolean

  /**
   * Commit transaction
   */
  commit(): Promise<void>

  /**
   * Rollback transaction
   */
  rollback(): Promise<void>

  /**
   * Returns the read and write transaction clients
   */
  getReadClient(): Knex.Transaction<any, any>
  getWriteClient(): Knex.Transaction<any, any>

  /**
   * Transaction named events
   */
  on(event: 'commit', handler: (client: this) => void): this
  on(event: 'rollback', handler: (client: this) => void): this

  once(event: 'commit', handler: (client: this) => void): this
  once(event: 'rollback', handler: (client: this) => void): this

  after(event: 'rollback' | 'commit', handler: () => void | Promise<void>): this
}

/**
 * Migrations config
 */
export type MigratorConfig = {
  disableTransactions?: boolean
  paths?: string[]
  tableName?: string
  disableRollbacksInProduction?: boolean
  naturalSort?: boolean
}

/**
 * Seeders config
 */
export type SeedersConfig = {
  paths?: string[]
  naturalSort?: boolean
}

/**
 * Shared config options for all clients
 */
export type SharedConfigNode = {
  useNullAsDefault?: boolean
  debug?: boolean
  asyncStackTraces?: boolean
  revision?: number
  migrations?: MigratorConfig
  seeders?: SeedersConfig
  schemaGeneration?: Partial<
    Pick<OrmSchemaGeneratorConfig, 'enabled' | 'outputPath' | 'rulesPaths' | 'excludeTables'>
  >
  wipe?: { ignoreTables?: string[] }
  pool?: Pick<
    Knex.PoolConfig,
    | 'min'
    | 'max'
    | 'acquireTimeoutMillis'
    | 'createTimeoutMillis'
    | 'destroyTimeoutMillis'
    | 'idleTimeoutMillis'
    | 'createRetryIntervalMillis'
    | 'reapIntervalMillis'
    | 'log'
    | 'validate'
    | 'propagateCreateError'
    | 'maxConnectionLifetimeMillis'
    | 'maxConnectionLifetimeJitterMillis'
  > & {
    afterCreate?: (conn: any, done: any) => void
  }
}

/**
 * Lucid merges each replica with the main connection before the adapter
 * resolves its settings. The two pools can override the same pool options.
 */
type NetworkConfig<Settings> = SharedConfigNode & {
  connection?: Settings
  replicas?: {
    write: { connection: Settings | undefined; pool?: SharedConfigNode['pool'] }
    read: { connection: (Settings | undefined)[]; pool?: SharedConfigNode['pool'] }
  }
}

type SqliteConnection = Pick<Knex.Sqlite3ConnectionConfig, 'filename' | 'flags' | 'debug'> & {
  /** @deprecated Knex builds the mode from flags. */
  mode?: any
}

export type SqliteConfig = SharedConfigNode & { replicas?: never } & (
    | { client: 'sqlite' | 'sqlite3'; connection: SqliteConnection }
    | {
        client: 'better-sqlite3'
        connection: SqliteConnection & Pick<Knex.BetterSqlite3ConnectionConfig, 'options'>
      }
  )

export type LibSQLConfig = SharedConfigNode & {
  client: 'libsql'
  connection: SqliteConnection
  replicas?: never
}

// Both drivers read charsetNumber, though Knex only declares it for mysql2.
type MysqlConnection = Pick<Knex.MySql2ConnectionConfig, 'charsetNumber'> &
  Pick<
    Knex.MySqlConnectionConfig,
    | 'host'
    | 'port'
    | 'user'
    | 'password'
    | 'database'
    | 'socketPath'
    | 'localAddress'
    | 'charset'
    | 'timezone'
    | 'connectTimeout'
    | 'stringifyObjects'
    | 'insecureAuth'
    | 'queryFormat'
    | 'supportBigNumbers'
    | 'bigNumberStrings'
    | 'trace'
    | 'multipleStatements'
  > & {
    dateStrings?: boolean | string[]
    flags?: string | string[]
    debug?: boolean | string[]
    typeCast?:
      | boolean
      | ((
          field: {
            type: string
            length: number
            db: string
            table: string
            name: string
            string(encoding?: string): string | null
            buffer(): Buffer | null
            geometry(): unknown
          },
          next: () => unknown
        ) => any)
  }

type Mysql2Certificate = string | string[] | Buffer | Buffer[]

type Mysql2Connection = MysqlConnection &
  Pick<
    Knex.MySql2ConnectionConfig,
    | 'decimalNumbers'
    | 'authPlugins'
    | 'authSwitchHandler'
    | 'compress'
    | 'connectAttributes'
    | 'enableKeepAlive'
    | 'keepAliveInitialDelay'
    | 'maxPreparedStatements'
    | 'namedPlaceholders'
    | 'passwordSha1'
    | 'uri'
  > & {
    password1?: string
    password2?: string
    password3?: string
    noBackslashEscapes?: boolean
    infileStreamFactory?: (path: string) => Readable
    maxAllowedPacket?: number
    pipelining?: boolean | number
    stream?: Duplex | ((options: any) => Duplex)
    disableEval?: boolean
    enableCleartextPlugin?: boolean
    allowPublicKeyRetrieval?: boolean
    serverPublicKey?: RsaPublicKey | KeyLike
    jsonStrings?: boolean
    gracefulEnd?: boolean
    ssl?:
      | false
      | string
      | {
          pfx?: string | Buffer | Array<string | Buffer | PxfObject>
          key?: Mysql2Certificate
          passphrase?: string
          cert?: Mysql2Certificate
          ca?: SecureContextOptions['ca']
          crl?: Mysql2Certificate
          ciphers?: string
          ecdhCurve?: string
          sigalgs?: string
          secureOptions?: number
          rejectUnauthorized?: boolean
          minVersion?: string
          maxVersion?: string
          verifyIdentity?: boolean
        }
  }

export type MysqlConfig = { version?: string } & (
  | ({ client: 'mysql' } & NetworkConfig<
      MysqlConnection & {
        localInfile?: boolean
        ssl?:
          | false
          | string
          | (Pick<SecureContextOptions, 'ca' | 'cert' | 'key' | 'passphrase' | 'ciphers'> & {
              rejectUnauthorized?: boolean
            })
        /** @deprecated The mysql driver ignores decimalNumbers. Use mysql2. */
        decimalNumbers?: boolean
      }
    >)
  | ({ client: 'mysql2' } & NetworkConfig<Mysql2Connection>)
)

type PostgresConnection = Pick<
  Knex.PgConnectionConfig,
  | 'host'
  | 'port'
  | 'user'
  | 'password'
  | 'database'
  | 'connectionString'
  | 'keepAlive'
  | 'stream'
  | 'statement_timeout'
  | 'ssl'
  | 'query_timeout'
  | 'keepAliveInitialDelayMillis'
  | 'idle_in_transaction_session_timeout'
  | 'application_name'
  | 'connectionTimeoutMillis'
  | 'options'
> & {
  // Knex widens the format to string, which rejects pg.types under strictFunctionTypes.
  types?: { getTypeParser: (oid: number, format: 'text' | 'binary') => any }
  enableChannelBinding?: boolean
  sslnegotiation?: 'postgres' | 'direct'
  lock_timeout?: number
  fallback_application_name?: string
  client_encoding?: string
  pipeline?: boolean
}

type PostgresConfig = NetworkConfig<string | PostgresConnection> & {
  version?: string
  returning?: string
  searchPath?: string[]
  wrapIdentifier?: (value: string) => string
}

export type PostgreConfig = PostgresConfig & { client: 'pg' | 'postgres' | 'postgresql' }
export type RedshiftConfig = PostgresConfig & { client: 'redshift' }

type OracleConnection = Partial<
  Pick<Knex.OracleDbConnectionConfig, 'host' | 'user' | 'password' | 'database' | 'connectString'>
> & {
  port?: number
  externalAuth?: boolean
  prefetchRowCount?: number
  stmtCacheSize?: number
  // Kept for Lucid 22.x callers. The adapter does not forward these settings.
  autoCommit?: boolean
  connectionClass?: string
  edition?: string
  fetchArraySize?: number
  fetchAsBuffer?: any[]
  lobPrefetchSize?: number
  maxRows?: number
  oracleClientVersion?: number
}

export type OracleConfig = NetworkConfig<OracleConnection> & {
  client: 'oracledb'
  fetchAsString?: any[]
}

// Knex declares these fields readonly, but Lucid 22.x lets apps update them.
type Mutable<T> = { -readonly [Key in keyof T]: T[Key] }

type MssqlOptions = Mutable<
  Pick<
    NonNullable<Knex.MsSqlConnectionConfigBase['options']>,
    | 'useUTC'
    | 'tdsVersion'
    | 'appName'
    | 'abortTransactionOnError'
    | 'trustedConnection'
    | 'instanceName'
    | 'enableArithAbort'
    | 'maxRetriesOnTransientErrors'
    | 'multiSubnetFailover'
    | 'packetSize'
    | 'trustServerCertificate'
    | 'mapBinding'
  >
> & {
  encrypt?: boolean | 'strict'
  isolationLevel?: number | NonNullable<Knex.MsSqlConnectionConfigBase['options']>['isolationLevel']
  cancelTimeout?: number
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
  enableConcatNullYieldsNull?: boolean
  enableCursorCloseOnCommit?: boolean | null
  enableImplicitTransactions?: boolean
  enableNumericRoundabort?: boolean
  enableQuotedIdentifier?: boolean
  fallbackToDefaultDb?: boolean
  language?: string
  localAddress?: string
  lowerCaseGuids?: boolean
  port?: number
  readOnlyIntent?: boolean
  requestTimeout?: number
  serverName?: string
  textsize?: number
  workstationId?: string
}

type MssqlConnection = Pick<
  Knex.MsSqlConnectionConfigBase,
  | 'server'
  | 'userName'
  | 'password'
  | 'domain'
  | 'port'
  | 'connectionTimeout'
  | 'requestTimeout'
  | 'parseJSON'
> & {
  host?: string
  user?: string
  database?: string
  type?: Knex.MsSqlAuthenticationTypeOptions | 'azure-active-directory-default'
  token?: string
  clientId?: string
  clientSecret?: string
  tenantId?: string
  msiEndpoint?: string
  credential?: Knex.MsSqlTokenCredential
  encrypt?: boolean | 'strict'
  timeout?: number
  debug?: boolean
  options?: MssqlOptions
}

export type MssqlConfig = NetworkConfig<MssqlConnection> & {
  client: 'mssql'
  version?: string
}

/**
 * Connection config must be the config from one of the
 * available dialects
 */
export type ConnectionConfig =
  | SqliteConfig
  | LibSQLConfig
  | MysqlConfig
  | PostgreConfig
  | OracleConfig
  | RedshiftConfig
  | MssqlConfig

/**
 * Shape of config inside the database config file
 */
export type DatabaseConfig = {
  connection: string
  prettyPrintDebugQueries?: boolean
  connections: { [key: string]: ConnectionConfig }
}

/**
 * The shape of a connection within the connection manager
 */
export type ConnectionNode = {
  name: string
  config: ConnectionConfig
  connection?: ConnectionContract
  state: 'registered' | 'migrating' | 'open' | 'closing' | 'closed'
}

/**
 * Connection manager to manage one or more database
 * connections.
 */
export interface ConnectionManagerContract {
  /**
   * List of registered connection. You must check the connection state
   * to understand, if it is connected or not
   */
  connections: Map<string, ConnectionNode>

  /**
   * Add a new connection to the list of managed connection. You must call
   * connect separately to instantiate a connection instance
   */
  add(connectionName: string, config: ConnectionConfig): void

  /**
   * Instantiate a connection. It is a noop, when connection for the given
   * name is already instantiated
   */
  connect(connectionName: string): void

  /**
   * Get connection node
   */
  get(connectionName: string): ConnectionNode | undefined

  /**
   * Find if a connection name is managed by the manager or not
   */
  has(connectionName: string): boolean

  /**
   * Patch the existing connection config. This triggers the disconnect on the
   * old connection
   */
  patch(connectionName: string, config: ConnectionConfig): void

  /**
   * Find if a managed connection is instantiated or not
   */
  isConnected(connectionName: string): boolean

  /**
   * Close a given connection. This is also kill the underlying knex connection
   * pool
   */
  close(connectionName: string, release?: boolean): Promise<void>

  /**
   * Close all managed connections
   */
  closeAll(release?: boolean): Promise<void>

  /**
   * Release a given connection. Releasing a connection means, you will have to
   * re-add it using the `add` method
   */
  release(connectionName: string): Promise<void>
}

/**
 * Connection represents a single knex instance with inbuilt
 * pooling capabilities.
 */
export interface ConnectionContract extends EventEmitter {
  client?: Knex
  readClient?: Knex

  /**
   * @deprecated
   * @see clientName
   */
  readonly dialectName:
    | 'mssql'
    | 'mysql'
    | 'mysql2'
    | 'oracledb'
    | 'postgres'
    | 'redshift'
    | 'sqlite3'
    | 'libsql'
    | 'better-sqlite3'

  readonly clientName:
    | 'mssql'
    | 'mysql'
    | 'mysql2'
    | 'oracledb'
    | 'postgres'
    | 'redshift'
    | 'sqlite3'
    | 'libsql'
    | 'better-sqlite3'

  /**
   * Property to find if explicit read/write is enabled
   */
  readonly hasReadWriteReplicas: boolean

  /**
   * Read/write connection pools
   */
  pool: null | Pool<any>
  readPool: null | Pool<any>

  /**
   * Name of the connection
   */
  readonly name: string

  /**
   * Find if connection is ready or not
   */
  readonly ready: boolean

  /**
   * Untouched config
   */
  config: ConnectionConfig

  /**
   * List of emitted events
   */
  on(event: 'connect', callback: (connection: ConnectionContract) => void): this
  on(event: 'error', callback: (error: Error, connection: ConnectionContract) => void): this
  on(event: 'disconnect', callback: (connection: ConnectionContract) => void): this
  on(
    event: 'disconnect:error',
    callback: (error: Error, connection: ConnectionContract) => void
  ): this

  /**
   * Make knex connection
   */
  connect(): void

  /**
   * Disconnect knex
   */
  disconnect(): Promise<void>
}

/**
 * Options when retrieving new query client from the database
 * query builder
 */
export type DatabaseClientOptions = Partial<{
  mode: 'read' | 'write'
}>

/**
 * Shape of the data emitted by the `db:query event`
 */
export type DbQueryEventNode = {
  connection: string
  model?: string
  ddl?: boolean
  duration?: [number, number]
  method: string
  sql: string
  bindings?: any[]
  inTransaction?: boolean
}
