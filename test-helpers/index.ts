/*
 * @adonisjs/lucid
 *
 * (c) Harminder Virk <virk@adonisjs.com>
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import dotenv from 'dotenv'
import { Chance } from 'chance'
import { join } from 'node:path'
import knex, { type Knex } from 'knex'
import { fileURLToPath } from 'node:url'
import { Logger } from '@adonisjs/core/logger'
import { Emitter } from '@adonisjs/core/events'
import { type Application } from '@adonisjs/core/app'
import { AppFactory } from '@adonisjs/core/factories/app'
import { getActiveTest, getActiveTestOrFail } from '@japa/runner'

import {
  type DatabaseConfig,
  type ConnectionConfig,
  type ConnectionContract,
  type QueryClientContract,
} from '../src/types/database.js'

import {
  type RawQueryBuilderContract,
  type InsertQueryBuilderContract,
  type DatabaseQueryBuilderContract,
} from '../src/types/querybuilder.js'

import { BaseSchema } from '../src/schema/main.js'
import { Database } from '../src/database/main.js'
import LibSQLClient from '../src/clients/libsql.cjs'
import { Adapter } from '../src/orm/adapter/index.js'
import { BaseModel } from '../src/orm/base_model/index.js'
import { QueryClient } from '../src/query_client/index.js'
import { type MigratorOptions } from '../src/types/migrator.js'
import { MigrationRunner } from '../src/migration/runner.js'
import { RawQueryBuilder } from '../src/database/query_builder/raw.js'
import { InsertQueryBuilder } from '../src/database/query_builder/insert.js'
import { type LucidRow, type LucidModel, type AdapterContract } from '../src/types/model.js'
import { DatabaseQueryBuilder } from '../src/database/query_builder/database.js'
import { OrmSchemaBuilder } from '../src/orm/schema_generator/builder.js'
import { type DatabaseTable } from '../src/types/schema_generator.js'
import { type FileSystem } from '@japa/file-system'

dotenv.config()
export const APP_ROOT = new URL('./tmp', import.meta.url)
export const SQLITE_BASE_PATH = fileURLToPath(APP_ROOT)

const app = new AppFactory().create(APP_ROOT, () => {})
export const emitter = new Emitter<any>(app)
export const logger = new Logger({})
export const createEmitter = () => new Emitter<any>(app)

/**
 * Returns config for a given database dialect
 */
export function getConfigForDb(db: string): ConnectionConfig {
  switch (db) {
    case 'sqlite':
      return {
        client: 'sqlite3',
        connection: {
          filename: join(SQLITE_BASE_PATH, 'db.sqlite'),
        },
        useNullAsDefault: true,
        debug: !!process.env.DEBUG,
      }
    case 'libsql':
      return {
        client: 'libsql',
        connection: {
          filename: `file:${join(SQLITE_BASE_PATH, 'libsql.db')}`,
        },
        useNullAsDefault: true,
        debug: !!process.env.DEBUG,
      }
    case 'better_sqlite':
      return {
        client: 'better-sqlite3',
        connection: {
          filename: join(SQLITE_BASE_PATH, 'better-sqlite-db.sqlite'),
        },
        useNullAsDefault: true,
        debug: !!process.env.DEBUG,
      }
    case 'mysql':
      return {
        client: 'mysql2',
        connection: {
          host: process.env.MYSQL_HOST as string,
          port: Number(process.env.MYSQL_PORT),
          database: process.env.MYSQL_DATABASE as string,
          user: process.env.MYSQL_USER as string,
          password: process.env.MYSQL_PASSWORD as string,
          // The local MySQL 8 test service uses caching_sha2_password without TLS.
          allowPublicKeyRetrieval: true,
        },
        debug: !!process.env.DEBUG,
        useNullAsDefault: true,
      }
    case 'mysql_legacy':
      return {
        client: 'mysql2',
        connection: {
          host: process.env.LEGACY_MYSQL_HOST as string,
          port: Number(process.env.LEGACY_MYSQL_PORT),
          database: process.env.LEGACY_MYSQL_DATABASE as string,
          user: process.env.LEGACY_MYSQL_USER as string,
          password: process.env.LEGACY_MYSQL_PASSWORD as string,
        },
        debug: !!process.env.DEBUG,
        useNullAsDefault: true,
      }
    case 'pg':
      return {
        client: 'pg',
        connection: {
          host: process.env.PG_HOST as string,
          port: Number(process.env.PG_PORT),
          database: process.env.PG_DATABASE as string,
          user: process.env.PG_USER as string,
          password: process.env.PG_PASSWORD as string,
        },
        debug: !!process.env.DEBUG,
        useNullAsDefault: true,
      }
    case 'mssql':
      return {
        client: 'mssql',
        connection: {
          server: process.env.MSSQL_HOST as string,
          port: Number(process.env.MSSQL_PORT! as string),
          user: process.env.MSSQL_USER as string,
          password: process.env.MSSQL_PASSWORD as string,
          database: 'master',
          options: {
            enableArithAbort: true,
          },
        },
        debug: !!process.env.DEBUG,
        pool: {
          min: 0,
          idleTimeoutMillis: 300,
        },
      }
    default:
      throw new Error(`Missing test config for ${db} connection`)
  }
}

/**
 * Returns config based upon DB set in environment variables
 */
export function getConfig(): ConnectionConfig {
  return getConfigForDb(process.env.DB!)
}

/**
 * Returns a connection config pointing to a database dedicated to the
 * "db:create" and "db:drop" commands tests, so that the database used
 * by the rest of the test suite is never touched.
 *
 * MySQL requires a user with global "CREATE" privileges to create
 * databases, therefore we connect using the root user.
 */
export function getDbManagementConfig(): ConnectionConfig {
  const config = getConfig()

  if (typeof config.connection === 'object' && 'filename' in config.connection) {
    return {
      ...config,
      connection: {
        ...config.connection,
        filename:
          config.client === 'libsql'
            ? `file:${join(SQLITE_BASE_PATH, 'db-management.sqlite')}`
            : join(SQLITE_BASE_PATH, 'db-management.sqlite'),
      },
    } as ConnectionConfig
  }

  return {
    ...config,
    connection: {
      ...(config.connection as object),
      ...(['mysql', 'mysql2'].includes(config.client) ? { user: 'root' } : {}),
      database: 'lucid_db_management',
    },
  } as ConnectionConfig
}

/**
 * Returns an instance of knex for testing
 */
export function getKnex(config: Knex.Config | ConnectionConfig): Knex {
  return knex(
    Object.assign(
      {},
      {
        ...config,
        client: config.client === 'libsql' ? (LibSQLClient as any) : config.client,
      },
      { debug: false }
    ) as Knex.Config
  )
}

/**
 * Creates all test tables on the given knex connection
 */
export async function setupDb(db: Knex, destroyDb: boolean = true) {
  const hasUsersTable = await db.schema.hasTable('users')
  if (!hasUsersTable) {
    await db.schema.createTable('users', (table) => {
      table.increments()
      table.integer('country_id')
      table.integer('tenant_id').nullable()
      table.string('username').unique()
      table.string('email').unique()
      table.integer('points').defaultTo(0)
      table.timestamp('joined_at', { useTz: process.env.DB === 'mssql' })
      table.integer('parent_id').nullable()
      table.timestamp('created_at').defaultTo(db.fn.now())
      table.timestamp('updated_at').nullable()
    })
  }

  const hasUuidUsers = await db.schema.hasTable('uuid_users')
  if (!hasUuidUsers) {
    await db.schema.createTable('uuid_users', (table) => {
      table.uuid('id').primary()
      table.string('username').unique()
      table.timestamp('created_at').defaultTo(db.fn.now())
      table.timestamp('updated_at').nullable()
    })
  }

  const hasFollowTable = await db.schema.hasTable('follows')
  if (!hasFollowTable) {
    await db.schema.createTable('follows', (table) => {
      table.increments()
      table.integer('user_id')
      table.integer('following_user_id')
      table.timestamp('created_at').defaultTo(db.fn.now())
      table.timestamp('updated_at').nullable()
    })
  }

  const hasFriendsTable = await db.schema.hasTable('friends')
  if (!hasFriendsTable) {
    await db.schema.createTable('friends', (table) => {
      table.increments()
      table.string('username').unique()
      table.timestamp('created_at').defaultTo(db.fn.now())
      table.timestamp('updated_at').nullable()
    })
  }

  const hasCountriesTable = await db.schema.hasTable('countries')
  if (!hasCountriesTable) {
    await db.schema.createTable('countries', (table) => {
      table.increments()
      table.string('name')
      table.timestamps()
    })
  }

  const hasSkillsTable = await db.schema.hasTable('skills')
  if (!hasSkillsTable) {
    await db.schema.createTable('skills', (table) => {
      table.increments()
      table.string('name').notNullable()
      table.timestamps()
    })
  }

  const hasUserSkillsTable = await db.schema.hasTable('skill_user')
  if (!hasUserSkillsTable) {
    await db.schema.createTable('skill_user', (table) => {
      table.increments()
      table.integer('user_id')
      table.integer('skill_id')
      table.string('proficiency')
      table.timestamps()
    })
  }

  const hasPostsTable = await db.schema.hasTable('posts')
  if (!hasPostsTable) {
    await db.schema.createTable('posts', (table) => {
      table.increments()
      table.integer('user_id')
      table.integer('tenant_id').nullable()
      table.string('title').notNullable()
      table.boolean('is_published').defaultTo(false)
      table.timestamps()
    })
  }

  const hasComments = await db.schema.hasTable('comments')
  if (!hasComments) {
    await db.schema.createTable('comments', (table) => {
      table.increments()
      table.integer('tenant_id').nullable()
      table.integer('post_id')
      table.string('body')
      table.timestamps()
    })
  }

  const hasProfilesTable = await db.schema.hasTable('profiles')
  if (!hasProfilesTable) {
    await db.schema.createTable('profiles', (table) => {
      table.increments()
      table.integer('user_id')
      table.string('display_name').notNullable()
      table.string('type').nullable()
      table.timestamps()
    })
  }

  const hasIdentitiesTable = await db.schema.hasTable('identities')
  if (!hasIdentitiesTable) {
    await db.schema.createTable('identities', (table) => {
      table.increments()
      table.integer('profile_id')
      table.string('identity_name')
      table.timestamps()
    })
  }

  const hasGroupsTable = await db.schema.hasTable('groups')
  if (!hasGroupsTable) {
    await db.schema.createTable('groups', (table) => {
      table.increments()
      table.string('name').notNullable()
      table.timestamps()
    })
  }

  const hasGroupUsersTable = await db.schema.hasTable('group_user')
  if (!hasGroupUsersTable) {
    await db.schema.createTable('group_user', (table) => {
      table.increments()
      table.integer('group_id')
      table.integer('user_id')
      table.timestamps()
    })
  }

  if (destroyDb) {
    await db.destroy()
  }
}

/**
 * Does base setup by creating databases
 */
export async function setup(destroyDb: boolean = true) {
  const db = getKnex(Object.assign({}, getConfig(), { debug: false }))
  await setupDb(db, destroyDb)
}

/**
 * Does cleanup removes database
 */
export async function cleanup(customTables?: string[]) {
  const db = getKnex(Object.assign({}, getConfig(), { debug: false }))

  if (customTables) {
    for (let table of customTables) {
      await db.schema.dropTableIfExists(table)
    }
    await db.destroy()
    return
  }

  await db.schema.dropTableIfExists('users')
  await db.schema.dropTableIfExists('uuid_users')
  await db.schema.dropTableIfExists('follows')
  await db.schema.dropTableIfExists('friends')
  await db.schema.dropTableIfExists('countries')
  await db.schema.dropTableIfExists('skills')
  await db.schema.dropTableIfExists('skill_user')
  await db.schema.dropTableIfExists('profiles')
  await db.schema.dropTableIfExists('posts')
  await db.schema.dropTableIfExists('comments')
  await db.schema.dropTableIfExists('identities')
  await db.schema.dropTableIfExists('knex_migrations')
  await db.schema.dropTableIfExists('groups')
  await db.schema.dropTableIfExists('group_user')

  await db.destroy()
}

/**
 * Clean the default fixture tables plus extra tables specific to a test suite.
 * This keeps call sites readable without changing the legacy `cleanup()`
 * contract used by the rest of the codebase.
 */
export async function cleanupTestDatabase(extraTables: string[] = []) {
  await cleanup()

  if (extraTables.length) {
    await cleanup(extraTables)
  }
}

/**
 * Create a migration file inside the active Japa file-system sandbox.
 */
export async function createMigrationFile(options: {
  filePath: string
  className: string
  up: string
  down?: string
}) {
  const fs = getActiveTestOrFail().context.fs
  const downMethod = options.down
    ? `public async down () {
        ${options.down}
      }`
    : ''

  await fs.create(
    options.filePath,
    `import { BaseSchema as Schema } from '../../../../src/schema/main.js'

      export default class ${options.className} extends Schema {
        public async up () {
          ${options.up}
        }

        ${downMethod}
      }`
  )
}

/**
 * Remove schema dump artifacts created inside tests
 */
export async function cleanupSchemaArtifacts(fs: FileSystem, extraPaths: string[] = []) {
  for (let path of [
    'database/migrations',
    'database/schema',
    'database/schema.ts',
    'tmp/schema',
    ...extraPaths,
  ]) {
    await fs.remove(path)
  }
}

/**
 * Reset database tables
 */
export async function resetTables() {
  const db = getKnex(Object.assign({}, getConfig(), { debug: false }))
  await db.table('users').truncate()
  await db.table('uuid_users').truncate()
  await db.table('follows').truncate()
  await db.table('friends').truncate()
  await db.table('countries').truncate()
  await db.table('skills').truncate()
  await db.table('skill_user').truncate()
  await db.table('profiles').truncate()
  await db.table('posts').truncate()
  await db.table('comments').truncate()
  await db.table('identities').truncate()
  await db.table('groups').truncate()
  await db.table('group_user').truncate()
  await db.destroy()
}

/**
 * Returns the query client typed to it's interface
 */
export function getQueryClient(
  connection: ConnectionContract,
  eventEmitter?: Emitter<any>,
  mode?: 'read' | 'write' | 'dual'
): QueryClientContract {
  return new QueryClient(mode || 'dual', connection, eventEmitter || emitter) as QueryClientContract
}

/**
 * Returns query builder instance for a given connection
 */
export function getQueryBuilder(client: QueryClientContract) {
  return new DatabaseQueryBuilder(
    client.getWriteClient().queryBuilder(),
    client
  ) as DatabaseQueryBuilderContract
}

/**
 * Returns raw query builder instance for a given connection
 */
export function getRawQueryBuilder(client: QueryClientContract, sql: string, bindings?: any[]) {
  const writeClient = client.getWriteClient()
  return new RawQueryBuilder(
    bindings ? writeClient.raw(sql, bindings) : writeClient.raw(sql),
    client
  ) as RawQueryBuilderContract
}

/**
 * Returns query builder instance for a given connection
 */
export function getInsertBuilder(client: QueryClientContract) {
  return new InsertQueryBuilder(
    client.getWriteClient().queryBuilder(),
    client
  ) as InsertQueryBuilderContract
}

/**
 * Returns the database instance
 */
export function getDb(eventEmitter?: Emitter<any>, config?: DatabaseConfig) {
  const defaultConfig = {
    connection: 'primary',
    connections: {
      primary: getConfig(),
      secondary: getConfig(),
    },
  }

  const db = new Database(config || defaultConfig, logger, eventEmitter || createEmitter())
  const test = getActiveTest()
  test?.cleanup(() => {
    return db.manager.closeAll()
  })

  return db
}

/**
 * Returns a Database instance with two connections backed by different
 * databases (SQLite for primary, PostgreSQL for secondary).
 * Both databases are set up with all test tables.
 */
export async function getMultiConnectionDb() {
  const primaryConfig = getConfigForDb('sqlite')
  const secondaryConfig = getConfigForDb('pg')

  const primaryKnex = getKnex(Object.assign({}, primaryConfig, { debug: false }))
  const secondaryKnex = getKnex(Object.assign({}, secondaryConfig, { debug: false }))
  await setupDb(primaryKnex)
  await setupDb(secondaryKnex)

  const db = new Database(
    {
      connection: 'primary',
      connections: {
        primary: primaryConfig,
        secondary: secondaryConfig,
      },
    },
    logger,
    createEmitter()
  )

  const test = getActiveTest()
  test?.cleanup(async () => {
    await db.manager.closeAll()
  })

  return db
}

/**
 * Returns true when the current test database dialect supports schema dump
 * creation/restoration via external CLI tools.
 */
export const supportsSchemaDump = ['sqlite', 'better_sqlite', 'mysql', 'pg'].includes(
  process.env.DB || ''
)

/**
 * Returns the orm adapter
 */
export function ormAdapter(db: Database) {
  return new Adapter(db)
}

/**
 * Returns the base model with the adapter attached to it
 */
export function getBaseModel(adapter: AdapterContract) {
  BaseModel.$adapter = adapter
  return BaseModel
}

/**
 * Fake adapter implementation
 */
export class FakeAdapter implements AdapterContract {
  operations: any[] = []

  private _handlers: any = {
    insert: null,
    update: null,
    find: null,
    delete: null,
    findAll: null,
    refresh: null,
  }

  private _invokeHandler(
    action: keyof FakeAdapter['_handlers'],
    model: LucidRow | LucidModel,
    options?: any
  ) {
    if (typeof this._handlers[action] === 'function') {
      return this._handlers[action](model, options)
    }
  }

  query(): any {
    return {
      client: {
        dialect: {
          dateTimeFormat: 'yyyy-MM-dd HH:mm:ss',
        },
      },
    }
  }

  on(action: 'insert', handler: (model: LucidRow, attributes: any) => void): void
  on(action: 'update', handler: (model: LucidRow, attributes: any) => void): void
  on(action: 'delete', handler: (model: LucidRow) => void): void
  on(action: 'refresh', handler: (model: LucidRow) => void): void
  on(action: 'find', handler: (model: LucidModel, options?: any) => void): void
  on(action: 'findAll', handler: (model: LucidModel, options?: any) => void): void
  on(
    action: 'insert' | 'update' | 'delete' | 'refresh' | 'find' | 'findAll',
    handler: ((model: LucidRow, attributes?: any) => void) | ((model: LucidModel) => void)
  ): void {
    this._handlers[action] = handler
  }

  modelClient(): any {}

  modelConstructorClient(): any {}

  async insert(instance: LucidRow, attributes: any) {
    this.operations.push({ type: 'insert', instance, attributes })
    return this._invokeHandler('insert', instance, attributes)
  }

  async refresh(instance: LucidRow) {
    this.operations.push({ type: 'refresh', instance })
    return this._invokeHandler('refresh', instance)
  }

  async delete(instance: LucidRow) {
    this.operations.push({ type: 'delete', instance })
    return this._invokeHandler('delete', instance)
  }

  async update(instance: LucidRow, attributes: any) {
    this.operations.push({ type: 'update', instance, attributes })
    return this._invokeHandler('update', instance, attributes)
  }

  async find(model: LucidModel, key: string, value: any, options?: any) {
    const payload: any = { type: 'find', model, key, value }
    if (options) {
      payload.options = options
    }

    this.operations.push(payload)
    return this._invokeHandler('find', model, options)
  }

  async findAll(model: LucidModel, options?: any) {
    const payload: any = { type: 'findAll', model }
    if (options) {
      payload.options = options
    }

    this.operations.push(payload)
    return this._invokeHandler('findAll', model, options)
  }
}

/**
 * Converts a map to an object
 */
export function mapToObj<T extends any>(collection: Map<any, any>): T {
  let obj = {} as T
  collection.forEach((value, key) => {
    ;(obj as any)[key] = value
  })
  return obj
}

/**
 * Returns the base schema class typed to it's interface
 */
export function getBaseSchema() {
  return BaseSchema
}

/**
 * Returns instance of migrator
 */
export function getMigrator(db: Database, application: Application<any>, config: MigratorOptions) {
  return new MigrationRunner(db, application, config)
}

/**
 * Split string to an array using cross platform new lines
 */
export function toNewlineArray(contents: string): string[] {
  return contents.split(/\r?\n/)
}

/**
 * Returns an array of users filled with random data
 */
export function getUsers(count: number) {
  const chance = new Chance()
  return [...new Array(count)].map(() => {
    return {
      username: chance.string({ alpha: true }),
      email: chance.email(),
    }
  })
}

/**
 * Returns an array of posts for a given user, filled with random data
 */
export function getPosts(count: number, userId: number) {
  const chance = new Chance()
  return [...new Array(count)].map(() => {
    return {
      user_id: userId,
      title: chance.sentence({ words: 5 }),
    }
  })
}

export async function setupReplicaDb(connection: Knex, datatoInsert: { username: string }[]) {
  const hasUsersTable = await connection.schema.hasTable('replica_users')
  if (!hasUsersTable) {
    await connection.schema.createTable('replica_users', (table) => {
      table.increments()
      table.string('username')
    })
  }

  await connection.table('replica_users').insert(datatoInsert)
}

export async function cleanupReplicaDb(connection: Knex) {
  await connection.schema.dropTable('replica_users')
}

export function sleep(timeout: number) {
  return new Promise((resolve) => setTimeout(resolve, timeout))
}

export function replaceFactoryBindings(source: string, model: string, importPath: string) {
  return toNewlineArray(
    source
      .replace('{{{ modelImportPath }}}', importPath)
      .replace(/{{#toModelName}}{{{ model }}}{{\/toModelName}}/gi, model)
  )
}

/**
 * Returns a schema builder for a dialect. The builder reads only
 * the dialect name of the client
 */
export function getSchemaBuilder(dialectName: string) {
  return new OrmSchemaBuilder({ dialect: { name: dialectName } } as QueryClientContract)
}

/**
 * Returns a database table with an id column, for the schema builder
 */
export function getDatabaseTable(name: string, schema?: string): DatabaseTable {
  return {
    name,
    schema,
    columns: { id: { type: 'integer', nullable: false } },
    primaryKeys: ['id'],
  }
}

/**
 * Returns the first line of each generated class: the class declaration
 */
export function getClassDeclarations(classes: string[]) {
  return classes.map((definition) => definition.split('\n')[0])
}

/**
 * Creates each schema, and a table with an id column for
 * each "<schema>.<table>" name
 */
export async function createSchemaTables(db: Database, schemas: string[], tables: string[]) {
  const connection = db.connection()
  for (const schema of schemas) {
    if (process.env.DB === 'mssql') {
      await connection.rawQuery(
        `IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = '${schema}') EXEC('CREATE SCHEMA ${schema}')`
      )
    } else {
      await connection.rawQuery(`CREATE SCHEMA IF NOT EXISTS ${schema}`)
    }
  }
  for (const qualifiedName of tables) {
    const [schema, name] = qualifiedName.split('.')
    await connection.schema.withSchema(schema).dropTableIfExists(name)
    await connection.schema.withSchema(schema).createTable(name, (table) => {
      table.increments('id')
      table.string('note').nullable()
    })
  }
}

/**
 * Drops each "<schema>.<table>" table, and then each schema
 */
export async function dropSchemaTables(db: Database, schemas: string[], tables: string[]) {
  const connection = db.connection()
  for (const qualifiedName of tables) {
    const [schema, name] = qualifiedName.split('.')
    await connection.schema.withSchema(schema).dropTableIfExists(name)
  }
  for (const schema of schemas) {
    await connection.rawQuery(
      process.env.DB === 'mssql'
        ? `IF EXISTS (SELECT * FROM sys.schemas WHERE name = '${schema}') EXEC('DROP SCHEMA ${schema}')`
        : `DROP SCHEMA IF EXISTS ${schema} CASCADE`
    )
  }
}

/**
 * The databases of the tests that support advisory locks
 */
export const supportsAdvisoryLocks = ['pg', 'mysql', 'mysql_legacy'].includes(process.env.DB!)

/**
 * Returns the SQL that keeps the session busy for the given seconds
 */
export function sleepSql(seconds: number) {
  return process.env.DB === 'pg' ? `select pg_sleep(${seconds})` : `select sleep(${seconds})`
}

/**
 * Returns the source of a migration statement that fails, unless it runs
 * on the database session that holds the migration lock
 */
export function assertOnLockSessionSource() {
  const sql =
    process.env.DB === 'pg'
      ? `select count(*)::int as holds from pg_locks where locktype = 'advisory' and objid = 1 and granted and pid = pg_backend_pid()`
      : `select IS_USED_LOCK('1') = CONNECTION_ID() as holds`

  return `this.defer(async (db) => {
    const result = await db.rawQuery(\`${sql}\`)
    const row = result.rows ? result.rows[0] : result[0][0]
    if (Number(row.holds) !== 1) {
      throw new Error('The migration did not run on the session of the lock')
    }
  })`
}

/**
 * Waits until the database session that holds the migration lock runs the
 * sleep query of "sleepSql", and ends that session. It uses a connection of
 * its own, outside of the pools of the tests.
 */
export async function endLockSessionDuringSleep() {
  const db = getKnex(Object.assign({}, getConfig(), { debug: false, pool: { min: 0, max: 1 } }))
  const isPg = process.env.DB === 'pg'

  try {
    for (let attempt = 0; attempt < 200; attempt++) {
      const result = isPg
        ? await db.raw(
            `select l.pid as id from pg_locks l join pg_stat_activity a on a.pid = l.pid where l.locktype = 'advisory' and l.objid = 1 and l.granted and a.state = 'active' and a.query like '%pg_sleep%'`
          )
        : await db.raw(
            `select ID as id from information_schema.PROCESSLIST where ID = IS_USED_LOCK('1') and INFO like '%sleep(%'`
          )

      const rows = isPg ? result.rows : result[0]
      if (rows.length) {
        const id = Number(rows[0].id)
        await db.raw(isPg ? `select pg_terminate_backend(${id})` : `kill ${id}`)
        return
      }

      await sleep(50)
    }

    throw new Error('The session of the migration lock did not run the sleep query')
  } finally {
    await db.destroy()
  }
}
