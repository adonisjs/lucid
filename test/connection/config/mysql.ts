import type { AssertUnchanged, Changes } from './check.js'
import type { ConnectionConfig, Types, GeometryType, UntypedFieldInfo } from 'mysql'
import type { SecureContextOptions } from 'node:tls'
import type { MysqlConfig } from '../../../src/types/database.js'
import type { ReviewedContext } from './tls.js'

type Reviewed = {
  user?: string
  password?: string
  database?: string
  charset?: string
  timeout?: number
  host?: string
  port?: number
  localAddress?: string
  socketPath?: string
  timezone?: string
  connectTimeout?: number
  stringifyObjects?: boolean
  insecureAuth?: boolean
  typeCast?:
    | boolean
    | ((
        field: UntypedFieldInfo & {
          type: string
          length: number
          string(): null | string
          buffer(): null | Buffer
          geometry(): null | GeometryType
        },
        next: () => any
      ) => any)
  queryFormat?(query: string, values: any): string
  supportBigNumbers?: boolean
  bigNumberStrings?: boolean
  dateStrings?: boolean | Array<'TIMESTAMP' | 'DATETIME' | 'DATE'>
  debug?: boolean | string[] | Types[]
  trace?: boolean
  multipleStatements?: boolean
  flags?: string | string[]
  ssl?: string | (SecureContextOptions & { rejectUnauthorized?: boolean | undefined })
}
type Settings = NonNullable<Extract<MysqlConfig, { client: 'mysql' }>['connection']>
// mysql reads connectTimeout instead of timeout. It also reads localInfile and
// charsetNumber, which @types/mysql omits. decimalNumbers stays for 22.x.
// Lucid accepts string arrays for dates and exposes the common field readers.
type Exceptions =
  | 'ssl'
  | 'localInfile'
  | 'charsetNumber'
  | 'timeout'
  | 'decimalNumbers'
  | 'debug'
  | 'dateStrings'
  | 'typeCast'

export type Checks = [
  AssertUnchanged<Changes<ConnectionConfig, Reviewed>>,
  AssertUnchanged<
    Changes<
      Exclude<ConnectionConfig['ssl'], string | undefined>,
      ReviewedContext & { rejectUnauthorized?: boolean }
    >
  >,
  AssertUnchanged<
    Changes<
      Exclude<Settings['ssl'], false | string | undefined>,
      Pick<ReviewedContext, 'ca' | 'cert' | 'key' | 'passphrase' | 'ciphers'> & {
        rejectUnauthorized?: boolean
      }
    >
  >,
  AssertUnchanged<Changes<Omit<Settings, Exceptions>, Omit<Reviewed, Exceptions>>>,
]
