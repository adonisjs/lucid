import { types } from 'pg'
import { defineConfig } from '../../../src/define_config.js'
import type { MysqlConfig } from '../../../src/types/database.js'

const legacy: MysqlConfig = {
  client: 'mysql',
  connection: {
    decimalNumbers: true,
    localInfile: false,
    dateStrings: ['DATE'],
    connectTimeout: 5000,
  },
  replicas: {
    read: { connection: [{ decimalNumbers: false }] },
    write: {
      connection: {
        typeCast: (field, next) => (field.name === 'count' ? Number(field.string()) : next()),
      },
    },
  },
}

defineConfig({
  connection: 'primary',
  connections: {
    legacy,
    mysqlWithoutTls: { client: 'mysql', connection: { ssl: false } },
    mysql2WithoutTls: { client: 'mysql2', connection: { ssl: false } },
    conditionalTls: {
      client: 'mysql2',
      connection: { ssl: process.env.DB_SSL === 'true' && { ca: ['cert', Buffer.alloc(0)] } },
    },
    primary: {
      client: 'mysql2',
      connection: {
        noBackslashEscapes: true,
        decimalNumbers: true,
        jsonStrings: true,
        ssl: {
          ecdhCurve: 'auto',
          sigalgs: 'RSA+SHA256',
          secureOptions: 0,
          crl: [Buffer.alloc(0)],
          pfx: [{ buf: Buffer.alloc(0) }],
        },
        typeCast: (field, next) => (field.type === 'JSON' ? field.string() : next()),
      },
      pool: {
        destroyTimeoutMillis: 5000,
        maxConnectionLifetimeMillis: 60000,
        validate: async () => true,
      },
      replicas: {
        write: {
          connection: { jsonStrings: false },
          pool: { maxConnectionLifetimeJitterMillis: 500 },
        },
        read: {
          connection: [{ noBackslashEscapes: true }],
          pool: { log: (message, level) => [message, level] },
        },
      },
    },
    reports: {
      client: 'pg',
      connection: {
        application_name: 'reports',
        types,
        password: async () => 'secret',
        ssl: { servername: 'db' },
      },
      replicas: {
        write: { connection: { lock_timeout: 2000 } },
        read: { connection: [{ password: () => 'secret' }, 'postgres://localhost/reports'] },
      },
    },
    warehouse: {
      client: 'redshift',
      connection: { application_name: 'warehouse', statement_timeout: false },
      replicas: {
        read: { connection: [{ keepAlive: true }] },
        write: { connection: { password: async () => 'secret' } },
      },
    },
    sql: {
      client: 'mssql',
      connection: {
        server: 'db',
        type: 'token-credential',
        credential: { getToken: async () => null },
        options: { encrypt: true, mapBinding: () => undefined },
      },
      replicas: {
        write: { connection: { server: 'writer', type: 'default', userName: 'user' } },
        read: { connection: [{ server: 'reader', options: { readOnlyIntent: true } }] },
      },
    },
    oracle: { client: 'oracledb', connection: { stmtCacheSize: 0, prefetchRowCount: 50 } },
    local: {
      client: 'better-sqlite3',
      connection: { filename: 'local.db', options: { readonly: true, safeIntegers: true } },
    },
    sqlite: { client: 'sqlite3', connection: { filename: 'local.db', flags: ['OPEN_URI'] } },
    libsql: { client: 'libsql', connection: { filename: 'local.db' } },
  },
})

defineConfig({
  connection: 'primary',
  connections: {
    // @ts-expect-error Only mysql2 supports noBackslashEscapes.
    primary: { client: 'mysql', connection: { noBackslashEscapes: true } },
    read: {
      client: 'mysql',
      // @ts-expect-error Replica settings must match the client.
      replicas: { read: { connection: [{ jsonStrings: true }] }, write: { connection: {} } },
    },
    write: {
      client: 'mysql',
      // @ts-expect-error Replica settings must match the client.
      replicas: { read: { connection: [{}] }, write: { connection: { jsonStrings: true } } },
    },
    // @ts-expect-error Lucid needs flat object rows.
    array: { client: 'mysql2', connection: { rowsAsArray: true } },
    // @ts-expect-error Lucid needs flat object rows.
    nested: { client: 'mysql2', connection: { nestTables: true } },
    // @ts-expect-error Check fields inside ssl.
    tls: { client: 'mysql2', connection: { ssl: { secureOptions: 'invalid' } } },
    // @ts-expect-error Knex manages the pool.
    mysqlPool: { client: 'mysql2', connection: { connectionLimit: 10 } },
    // @ts-expect-error Tarn rejects legacy pool options.
    pool: { client: 'pg', pool: { priorityRange: 2 } },
    // @ts-expect-error Only pg and Redshift support password callbacks.
    callback: { client: 'mysql2', connection: { password: () => '' } },
    // @ts-expect-error The adapter does not forward Oracle wallet settings.
    wallet: { client: 'oracledb', connection: { walletLocation: 'path' } },
    // @ts-expect-error The adapter accepts named authentication methods.
    auth: { client: 'mssql', connection: { server: 'db', type: 'wrong' } },
    // @ts-expect-error Knex does not pass timeout to better-sqlite3.
    timeout: { client: 'better-sqlite3', connection: { filename: 'db', options: { timeout: 1 } } },
    // @ts-expect-error Only better-sqlite3 accepts options.
    sqlite: { client: 'sqlite3', connection: { filename: 'db', options: { readonly: true } } },
    // @ts-expect-error LibSQL has no replicas.
    libsql: {
      client: 'libsql',
      connection: { filename: 'db' },
      replicas: { read: { connection: [] }, write: { connection: {} } },
    },
  },
})
