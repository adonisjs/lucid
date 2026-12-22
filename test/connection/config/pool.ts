import type { Knex } from 'knex'
import type { PoolOptions } from 'tarn/dist/Pool.js'
import type { SharedConfigNode } from '../../../src/types/database.js'
import type { AssertUnchanged, Changes } from './check.js'

type Timeouts = {
  acquireTimeoutMillis?: number
  createTimeoutMillis?: number
  destroyTimeoutMillis?: number
  idleTimeoutMillis?: number
  createRetryIntervalMillis?: number
  reapIntervalMillis?: number
  propagateCreateError?: boolean
}

type Reviewed = Timeouts & {
  min?: number
  max?: number
  log?: (message: string, logLevel: string) => void
  validate?: (connection: any) => boolean | Promise<boolean>
  maxConnectionLifetimeMillis?: number
  maxConnectionLifetimeJitterMillis?: number
}

// Knex keeps legacy keys in its declarations but Tarn rejects them.
type Legacy = {
  name?: string
  refreshIdle?: boolean
  returnToHead?: boolean
  priorityRange?: number
}
type Tarn = Timeouts & {
  min: number
  max: number
  create: (callback: (error: Error | null, resource: unknown) => any) => any
  destroy: (resource: unknown) => any
  log?: (message: string) => any
  validate?: (resource: unknown) => boolean
}

export type Checks = [
  AssertUnchanged<Changes<PoolOptions<unknown>, Tarn>>,
  AssertUnchanged<Changes<Knex.PoolConfig, Reviewed & Legacy & { afterCreate?: Function }>>,
  AssertUnchanged<
    Changes<
      NonNullable<SharedConfigNode['pool']>,
      Reviewed & { afterCreate?: (connection: any, done: any) => void }
    >
  >,
]
