import type { Database as Sqlite } from 'sqlite3'
import type { Database as LibSQL } from '@libsql/sqlite3'
import type { Options } from 'better-sqlite3'
import type { SqliteConfig } from '../../../src/types/database.js'
import type { AssertUnchanged, Changes } from './check.js'

// Both sqlite3 clients receive positional arguments. Knex builds mode from flags.
type Arguments = [filename: string, mode?: number, callback?: (err: Error | null) => void]
type Reviewed = {
  readonly?: boolean
  fileMustExist?: boolean
  timeout?: number
  verbose?: (message?: unknown, ...additionalArgs: unknown[]) => void
  nativeBinding?: string
}
// Knex passes only these constructor options and calls defaultSafeIntegers separately.
type Forwarded = Pick<Reviewed, 'readonly' | 'nativeBinding'> & { safeIntegers?: boolean }
type Settings = Extract<SqliteConfig, { client: 'better-sqlite3' }>['connection']
export type Checks = [
  AssertUnchanged<Changes<{ args: ConstructorParameters<typeof Sqlite> }, { args: Arguments }>>,
  AssertUnchanged<Changes<{ args: ConstructorParameters<typeof LibSQL> }, { args: Arguments }>>,
  AssertUnchanged<Changes<Options, Reviewed>>,
  AssertUnchanged<Changes<NonNullable<Settings['options']>, Forwarded>>,
]
