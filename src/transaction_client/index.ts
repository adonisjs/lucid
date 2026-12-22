/*
 * @adonisjs/lucid
 *
 * (c) Harminder Virk <virk@adonisjs.com>
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { type Knex } from 'knex'
import Hooks from '@poppinss/hooks'
import { EventEmitter } from 'node:events'
import type { Emitter } from '@adonisjs/core/events'
import {
  type TransactionOptions,
  type DialectContract,
  type TransactionClientContract,
} from '../types/database.js'

import { ModelQueryBuilder } from '../orm/query_builder/index.js'
import { RawBuilder } from '../database/static_builder/raw.js'
import { RawQueryBuilder } from '../database/query_builder/raw.js'
import { InsertQueryBuilder } from '../database/query_builder/insert.js'
import { ReferenceBuilder } from '../database/static_builder/reference.js'
import { DatabaseQueryBuilder } from '../database/query_builder/database.js'
import { type LucidModel, type ModelQueryBuilderContract } from '../types/model.js'

/**
 * Transaction uses a dedicated connection from the connection pool
 * and executes queries inside a given transaction.
 */
export class TransactionClient extends EventEmitter implements TransactionClientContract {
  /**
   * Always true
   */
  isTransaction: true = true

  /**
   * Transactions are always in write mode, since they always needs
   * the primary connection
   */
  mode: 'dual' = 'dual'

  private hooks = new Hooks<any>()
  private parentHooks?: Hooks<any>

  constructor(
    public knexClient: Knex.Transaction,
    public dialect: DialectContract,
    public connectionName: string,
    public debug: boolean,
    public emitter: Emitter<any>
  ) {
    super()

    /**
     * Lucid models listens for transaction events to delete the reference. During
     * testing, it is common to generate more than 10 model instances and hence
     * the max listeners limit needs to be removed
     */
    this.setMaxListeners(Number.POSITIVE_INFINITY)
  }

  /**
   * Whether or not transaction has been completed
   */
  get isCompleted() {
    return this.knexClient.isCompleted()
  }

  /**
   * Returns schema instance for the write client
   */
  get schema() {
    return this.getWriteClient().schema
  }

  /**
   * Returns the read client. Which is just a single client in case
   * of transactions
   */
  getReadClient() {
    return this.knexClient
  }

  /**
   * Returns the write client. Which is just a single client in case
   * of transactions
   */
  getWriteClient() {
    return this.knexClient
  }

  /**
   * Truncate tables inside a transaction
   */
  async truncate(table: string, cascade: boolean = false): Promise<void> {
    await this.dialect.truncate(table, cascade)
  }

  /**
   * Truncate all tables
   */
  async truncateAllTables(excludeTables?: string[], schemas?: string[]): Promise<void> {
    await this.dialect.truncateAllTables(excludeTables, schemas)
  }

  /**
   * Returns the primary key column names for a given table
   */
  async getPrimaryKeys(tableName: string): Promise<string[]> {
    return this.dialect.getPrimaryKeys(tableName)
  }

  /**
   * Get columns info inside a transaction. You won't need it here, however
   * added for API compatibility with the [[QueryClient]] class
   */
  async columnsInfo(table: string, column?: string, schema?: string): Promise<any> {
    let query = this.knexClient.select(table)
    if (schema) {
      query = query.withSchema(schema)
    }
    const result = await (column ? query.columnInfo(column) : query.columnInfo())
    return result
  }

  /**
   * Returns an array of table names
   */
  async getAllTables(schemas?: string[]): Promise<string[]> {
    return this.dialect.getAllTables(schemas)
  }

  /**
   * Returns an array of tables with their schema names
   */
  async getAllTablesWithSchema(schemas?: string[]): Promise<{ name: string; schema?: string }[]> {
    return this.dialect.getAllTablesWithSchema(schemas)
  }

  /**
   * Returns an array of all views names
   */
  async getAllViews(schemas?: string[]): Promise<string[]> {
    return this.dialect.getAllViews(schemas)
  }

  /**
   * Returns an array of all types names
   */
  async getAllTypes(schemas?: string[]): Promise<string[]> {
    return this.dialect.getAllTypes(schemas)
  }

  /**
   * Returns an array of all domains names
   */
  async getAllDomains(schemas?: string[]): Promise<string[]> {
    return this.dialect.getAllDomains(schemas)
  }

  /**
   * Drop all tables inside database
   */
  async dropAllTables(schemas?: string[]): Promise<void> {
    return this.dialect.dropAllTables(schemas || ['public'])
  }

  /**
   * Drop all views inside the database
   */
  async dropAllViews(schemas?: string[]): Promise<void> {
    return this.dialect.dropAllViews(schemas || ['public'])
  }

  /**
   * Drop all custom types inside the database
   */
  async dropAllTypes(schemas?: string[]): Promise<void> {
    return this.dialect.dropAllTypes(schemas || ['public'])
  }

  /**
   * Drop all domains inside the database
   */
  async dropAllDomains(schemas?: string[]): Promise<void> {
    return this.dialect.dropAllDomains(schemas || ['public'])
  }

  /**
   * Get a new query builder instance
   */
  knexQuery(): Knex.QueryBuilder {
    return this.knexClient.queryBuilder()
  }

  /**
   * Returns the knex raw query builder instance. The query builder is always
   * created from the `write` client, so before executing the query, you
   * may want to decide which client to use.
   */
  knexRawQuery(sql: string, bindings?: any): Knex.Raw {
    return bindings ? this.knexClient.raw(sql, bindings) : this.knexClient.raw(sql)
  }

  /**
   * Returns a query builder instance for a given model. The `connection`
   * and `profiler` is passed down to the model, so that it continue
   * using the same options
   */
  modelQuery<T extends LucidModel, Result = T>(model: T): ModelQueryBuilderContract<T, Result> {
    return new ModelQueryBuilder(
      this.knexQuery(),
      model,
      this
    ) as unknown as ModelQueryBuilderContract<T, Result>
  }

  /**
   * Get a new query builder instance
   */
  query(): any {
    return new DatabaseQueryBuilder(this.knexQuery(), this)
  }

  /**
   * Get a new insert query builder instance
   */
  insertQuery(): any {
    return new InsertQueryBuilder(this.knexQuery(), this)
  }

  /**
   * Execute raw query on transaction
   */
  rawQuery(sql: any, bindings?: any): any {
    return new RawQueryBuilder(this.knexClient.raw(sql, bindings), this)
  }

  /**
   * Returns an instance of raw builder. This raw builder queries
   * cannot be executed. Use `rawQuery`, if you want to execute
   * queries raw queries.
   */
  raw(sql: string, bindings?: any) {
    return new RawBuilder(sql, bindings)
  }

  /**
   * Returns reference builder.
   */
  ref(reference: string) {
    return new ReferenceBuilder(reference, this.knexClient.client)
  }

  /**
   * Returns another instance of transaction with save point
   */
  async transaction(
    callback?: TransactionOptions | ((trx: TransactionClientContract) => Promise<any>),
    _options?: TransactionOptions
  ): Promise<any> {
    /**
     * Options are not forwarded, since savepoints cannot change the
     * isolation level or the access mode of the outer transaction
     */
    const trx = await this.knexClient.transaction()
    const transaction = new TransactionClient(
      trx,
      this.dialect,
      this.connectionName,
      this.debug,
      this.emitter
    )
    transaction.parentHooks = this.hooks

    /**
     * Self managed transaction
     */
    if (typeof callback === 'function') {
      try {
        const response = await callback(transaction)
        !transaction.isCompleted && (await transaction.commit())
        return response
      } catch (error) {
        await transaction.rollback()
        throw error
      }
    }

    return transaction
  }

  /**
   * Same as [[Transaction.query]] but also selects the table
   */
  from(table: any): any {
    return this.query().from(table)
  }

  /**
   * Same as [[Transaction.insertTable]] but also selects the table
   */
  table(table: any): any {
    return this.insertQuery().table(table)
  }

  /**
   * Register after commit or rollback hook
   */
  after(event: 'rollback' | 'commit', handler: () => void | Promise<void>) {
    this.hooks.add(`after:${event}`, handler)
    return this
  }

  /**
   * Commit the transaction
   */
  async commit() {
    try {
      await this.knexClient.commit()

      /**
       * Knex resolves "commit" even when the COMMIT or RELEASE SAVEPOINT
       * query fails, and rejects the execution promise instead. The
       * transaction is over without a commit, so the rollback listeners
       * are notified to drop their reference to it
       */
      await this.knexClient.executionPromise.catch((error) => {
        this.emit('rollback', this)
        throw error
      })
      this.emit('commit', this)
      this.removeAllListeners()
    } catch (error) {
      this.removeAllListeners()
      throw error
    }

    /**
     * Releasing a savepoint leaves both outcomes possible. Pass both
     * sets of hooks to the parent in registration order.
     */
    if (this.parentHooks) {
      this.parentHooks.merge(this.hooks)
      this.hooks.clear()
      return
    }

    try {
      await this.hooks.runner('after:commit').run()
      this.hooks.clear('after:commit')
    } catch {}
  }

  /**
   * Rollback the transaction
   */
  async rollback() {
    try {
      await this.knexClient.rollback()
      this.emit('rollback', this)
      this.removeAllListeners()
    } catch (error) {
      this.removeAllListeners()
      throw error
    }

    try {
      await this.hooks.runner('after:rollback').run()
      this.hooks.clear('after:rollback')
    } catch {}
  }

  /**
   * Get advisory lock on the selected connection
   */
  getAdvisoryLock(key: string, timeout?: number): any {
    return this.dialect.getAdvisoryLock(key, timeout)
  }

  /**
   * Release advisory lock
   */
  releaseAdvisoryLock(key: string): any {
    return this.dialect.releaseAdvisoryLock(key)
  }
}
