import { test } from '@japa/runner'
import { Connection as TediousConnection } from 'tedious'
import { Connection } from '../../../src/connection/index.js'
import { PgSchemaState } from '../../../src/migration/schema_dump/schema_states/postgres.js'
import { getConfig, getDb, logger } from '../../../test-helpers/index.js'

test.group('Connection | driver settings', () => {
  const config = getConfig()

  if (config.client === 'mysql2') {
    test('apply column conversions independently on both pools', async ({ assert, cleanup }) => {
      const connection = new Connection(
        'primary',
        {
          ...config,
          connection: { ...config.connection, noBackslashEscapes: true, decimalNumbers: true },
          pool: { min: 0, destroyTimeoutMillis: 3000 },
          replicas: {
            write: { connection: { jsonStrings: true }, pool: { max: 2 } },
            read: { connection: [{ decimalNumbers: false }], pool: { max: 1 } },
          },
        },
        logger
      )
      connection.connect()
      cleanup(() => connection.disconnect())
      const sql = 'select cast(3.25 as decimal(4,2)) as amount'
      const [written] = await connection.client!.raw(sql)
      const [read] = await connection.readClient!.raw(sql)
      assert.strictEqual(written[0].amount, 3.25)
      assert.strictEqual(read[0].amount, '3.25')
      assert.equal(connection.pool!['max'], 2)
      assert.equal(connection.readPool!['max'], 1)
      assert.equal(connection.readPool!['destroyTimeoutMillis'], 3000)
    })
  }

  if (config.client === 'mysql2' && process.env.DB === 'mysql_legacy') {
    test('pass a typeCast callback to mysql', async ({ assert, cleanup }) => {
      const connection = new Connection(
        'legacy',
        {
          client: 'mysql',
          connection: {
            host: config.connection?.host,
            port: config.connection?.port,
            user: config.connection?.user,
            password: config.connection?.password,
            typeCast: (field, next) =>
              field.name === 'amount' ? Number(field.string()) + 1 : next(),
          },
        },
        logger
      )
      connection.connect()
      cleanup(() => connection.disconnect())
      const [rows] = await connection.client!.raw('select 42 as amount')
      assert.strictEqual(rows[0].amount, 43)
    })
  }

  if (config.client === 'pg' && typeof config.connection === 'object') {
    const settings = config.connection
    const password = String(settings.password)
    test('resolve a password callback before running psql', async ({ fs, assert }) => {
      await fs.create('load.sql', 'SELECT 1;')
      let calls = 0
      const state = new PgSchemaState(
        getDb().connection(),
        {
          client: 'pg',
          connection: {
            ...settings,
            password: async () => {
              calls++
              return password
            },
          },
        },
        'adonis_schema',
        'adonis_schema_versions'
      )
      await state.load(fs.basePath + '/load.sql')
      assert.equal(calls, 1)
    })

    for (const client of ['pg', 'redshift'] as const) {
      test(`pass ${client} password callbacks and application names to pg`, async ({
        assert,
        cleanup,
      }) => {
        const connection = new Connection(
          'primary',
          {
            client,
            connection: { ...settings, password: async () => password },
            replicas: {
              write: { connection: { application_name: 'writer' } },
              read: { connection: [{ application_name: 'reader' }] },
            },
          },
          logger
        )
        connection.connect()
        cleanup(() => connection.disconnect())
        const sql = "select current_setting('application_name') as app"
        const write = await connection.client!.raw(sql)
        const read = await connection.readClient!.raw(sql)
        assert.equal(write.rows[0].app, 'writer')
        assert.equal(read.rows[0].app, 'reader')
      })
    }
  }

  if (config.client === 'mssql' && config.connection) {
    const settings = config.connection
    test('pass default authentication and options to Tedious', async ({ assert, cleanup }) => {
      const connection = new Connection(
        'primary',
        {
          ...config,
          connection: {
            ...settings,
            type: 'default',
            userName: settings.user,
            user: undefined,
            options: { appName: 'lucid', lowerCaseGuids: true },
          },
        },
        logger
      )
      connection.connect()
      cleanup(() => connection.disconnect())
      const rows = await connection.client!.raw('select APP_NAME() as app')
      assert.equal(rows[0].app, 'lucid')
    })
  }

  test('preserve the MSSQL credential on both replicas before login', async ({
    assert,
    cleanup,
  }) => {
    const credential = { getToken: async () => null }
    const connection = new Connection(
      'primary',
      {
        client: 'mssql',
        connection: { server: 'db', type: 'token-credential', credential },
        replicas: {
          write: { connection: { server: 'writer' } },
          read: { connection: [{ server: 'reader' }] },
        },
      },
      logger
    )
    connection.connect()
    cleanup(() => connection.disconnect())

    for (const [knex, server] of [
      [connection.client!, 'writer'],
      [connection.readClient!, 'reader'],
    ] as const) {
      // Let Tedious validate the options, then stop before it opens a socket.
      class TestConnection extends TediousConnection {
        connect() {
          const { authentication } = this.config
          assert.equal(this.config.server, server)
          assert.strictEqual(authentication.type, 'token-credential')
          if (authentication.type === 'token-credential') {
            assert.strictEqual(authentication.options.credential, credential)
          }
          throw new Error('stop before login')
        }
      }
      knex.client._driver = () => ({ Connection: TestConnection })
      await assert.rejects(() => knex.client.acquireRawConnection(), 'stop before login')
    }
  })

  test('apply safeIntegers on better-sqlite3', async ({ assert, cleanup }) => {
    const connection = new Connection(
      'primary',
      {
        client: 'better-sqlite3',
        useNullAsDefault: true,
        connection: { filename: ':memory:', options: { safeIntegers: true } },
      },
      logger
    )
    connection.connect()
    cleanup(() => connection.disconnect())
    const rows = await connection.client!.raw('select 42 as amount')
    assert.strictEqual(rows[0].amount, 42n)
  })

  test('map Oracle connection settings before login', async ({ assert, cleanup }) => {
    const connection = new Connection(
      'primary',
      {
        client: 'oracledb',
        connection: {
          host: 'db',
          database: 'app',
          stmtCacheSize: 0,
          prefetchRowCount: 25,
          externalAuth: true,
        },
      },
      logger
    )
    connection.connect()
    cleanup(() => connection.disconnect())
    const client = connection.client!.client
    let received
    client.driver = {
      getConnection(options: unknown, callback: (error: Error) => void) {
        received = options
        callback(new Error('stop before login'))
      },
    }
    await assert.rejects(() => client.acquireRawConnection(), 'stop before login')
    assert.deepEqual(received, {
      connectString: 'db/app',
      externalAuth: true,
      stmtCacheSize: 0,
      prefetchRows: 25,
    })
  })
})
