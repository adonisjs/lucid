/*
 * @adonisjs/lucid
 *
 * (c) AdonisJS
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import 'reflect-metadata'
import { test } from '@japa/runner'
import { AceFactory } from '@adonisjs/core/factories'

import PatchRun from '../../../commands/patch/run.js'
import DbTruncate from '../../../commands/db_truncate.js'
import { setup, cleanup, getConfig, getDb } from '../../../test-helpers/index.js'

test.group('patch:run', (group) => {
  group.each.disableTimeout()

  group.each.setup(async () => {
    await setup()

    return async () => {
      await cleanup()
      await cleanup(['adonis_patches', 'adonis_patches_versions'])
    }
  })

  test('run a patch only once', async ({ fs, assert }) => {
    await fs.create(
      'database/patches/00001_add_user.ts',
      `
      import { BaseSchema } from '../../../../src/schema/main.js'
      export default class extends BaseSchema {
        async up() {
          this.defer(async (db) => {
            await db.table('users').insert({ username: 'virk' })
          })
        }
      }
    `
    )

    const db = getDb()
    const ace = await new AceFactory().make(fs.baseUrl, { importer: () => {} })
    await ace.app.init()
    ace.app.container.singleton('lucid.db', () => db)
    ace.ui.switchMode('raw')

    const command = await ace.create(PatchRun, [])
    await command.exec()
    const secondCommand = await ace.create(PatchRun, [])
    await secondCommand.exec()

    const patches = await db.from('adonis_patches').select('name')
    const users = await db.from('users').select('username')

    assert.deepEqual(
      patches.map(({ name }) => name),
      ['database/patches/00001_add_user']
    )
    assert.lengthOf(users, 1)
    assert.isFalse(await db.connection().schema.hasTable('adonis_schema'))
  })

  test('do not re-run patches after truncating the database', async ({ fs, assert }) => {
    await fs.create(
      'database/patches/00001_add_user_before_truncate.ts',
      `
      import { BaseSchema } from '../../../../src/schema/main.js'
      export default class extends BaseSchema {
        async up() {
          this.defer(async (db) => {
            await db.table('users').insert({ username: 'virk' })
          })
        }
      }
    `
    )

    const db = getDb()
    const ace = await new AceFactory().make(fs.baseUrl, { importer: () => {} })
    await ace.app.init()
    ace.app.container.singleton('lucid.db', () => db)
    ace.ui.switchMode('raw')

    const command = await ace.create(PatchRun, [])
    await command.exec()
    const truncate = await ace.create(DbTruncate, [])
    await truncate.exec()
    const secondCommand = await ace.create(PatchRun, [])
    await secondCommand.exec()

    secondCommand.assertSucceeded()
    assert.lengthOf(await db.from('adonis_patches').select('*'), 1)
    assert.lengthOf(await db.from('users').select('*'), 0)
  })

  test('rollback and do not track a failing patch', async ({ fs, assert }) => {
    await fs.create(
      'database/patches/00001_failing.ts',
      `
      import { BaseSchema } from '../../../../src/schema/main.js'
      export default class extends BaseSchema {
        async up() {
          this.defer(async (db) => {
            await db.table('users').insert({ username: 'virk' })
            throw new Error('Failed')
          })
        }
      }
    `
    )

    const db = getDb()
    const ace = await new AceFactory().make(fs.baseUrl, { importer: () => {} })
    await ace.app.init()
    ace.app.container.singleton('lucid.db', () => db)
    ace.ui.switchMode('raw')

    const command = await ace.create(PatchRun, [])
    await command.exec()

    assert.equal(command.exitCode, 1)
    assert.lengthOf(await db.from('users').select('*'), 0)
    assert.lengthOf(await db.from('adonis_patches').select('*'), 0)
  })

  test('run patches on the given connection', async ({ fs, assert }) => {
    await fs.create(
      'database/patches/00001_given_connection.ts',
      `
      import { BaseSchema } from '../../../../src/schema/main.js'
      export default class extends BaseSchema {
        async up() {
          this.defer(async (db) => {
            await db.table('users').insert({ username: 'virk' })
          })
        }
      }
    `
    )

    const db = getDb(undefined, {
      connection: 'primary',
      connections: {
        primary: {
          client: 'sqlite3',
          connection: { filename: ':memory:' },
          useNullAsDefault: true,
        },
        secondary: getConfig(),
      },
    })
    const ace = await new AceFactory().make(fs.baseUrl, { importer: () => {} })
    await ace.app.init()
    ace.app.container.singleton('lucid.db', () => db)
    ace.ui.switchMode('raw')

    const command = await ace.create(PatchRun, ['--connection=secondary'])
    await command.exec()

    command.assertSucceeded()
    assert.lengthOf(await db.connection('secondary').from('users').select('*'), 1)
  })

  test('run patches on an in-memory database', async ({ fs, assert }) => {
    await fs.create(
      'database/patches/00001_in_memory.ts',
      `
      import { BaseSchema } from '../../../../src/schema/main.js'
      export default class extends BaseSchema {
        async up() {
          this.defer(async (db) => {
            await db.table('users').insert({ username: 'virk' })
          })
        }
      }
    `
    )

    const db = getDb(undefined, {
      connection: 'primary',
      connections: {
        primary: {
          client: 'sqlite3',
          connection: { filename: ':memory:' },
          useNullAsDefault: true,
        },
      },
    })
    await db.connection().schema.createTable('users', (table) => {
      table.string('username')
    })

    const ace = await new AceFactory().make(fs.baseUrl, { importer: () => {} })
    await ace.app.init()
    ace.app.container.singleton('lucid.db', () => db)
    ace.ui.switchMode('raw')

    const command = await ace.create(PatchRun, [])
    await command.exec()

    command.assertSucceeded()
    assert.lengthOf(await db.from('users').select('*'), 1)
  })

  test('do not load the schema dump', async ({ fs, assert }) => {
    await fs.create('database/schema/primary-schema.sql', 'invalid')
    await fs.create(
      'database/patches/00001_with_schema_dump.ts',
      `
      import { BaseSchema } from '../../../../src/schema/main.js'
      export default class extends BaseSchema {
        async up() {
          this.defer(async (db) => {
            await db.table('users').insert({ username: 'virk' })
          })
        }
      }
    `
    )

    const db = getDb()
    const ace = await new AceFactory().make(fs.baseUrl, { importer: () => {} })
    await ace.app.init()
    ace.app.container.singleton('lucid.db', () => db)
    ace.ui.switchMode('raw')

    const command = await ace.create(PatchRun, [])
    await command.exec()

    command.assertSucceeded()
    assert.lengthOf(await db.from('users').select('*'), 1)
  })

  test('do not run patches in production without consent', async ({
    fs,
    assert,
    cleanup: teardown,
  }) => {
    process.env.NODE_ENV = 'production'
    teardown(() => {
      delete process.env.NODE_ENV
    })

    const db = getDb()
    const ace = await new AceFactory().make(fs.baseUrl, { importer: () => {} })
    await ace.app.init()
    ace.app.container.singleton('lucid.db', () => db)
    ace.ui.switchMode('raw')
    await ace.app.boot()

    const command = await ace.create(PatchRun, [])
    command.prompt
      .trap('You are in production environment. Want to continue running migrations?')
      .reject()
    await command.exec()

    assert.isFalse(await db.connection().schema.hasTable('adonis_patches'))
  })

  test('print error when using an invalid db connection', async ({ fs }) => {
    const db = getDb()
    const ace = await new AceFactory().make(fs.baseUrl, { importer: () => {} })
    await ace.app.init()
    ace.app.container.singleton('lucid.db', () => db)
    ace.ui.switchMode('raw')

    const command = await ace.create(PatchRun, ['--connection=foo'])
    await command.exec()

    command.assertFailed()
    command.assertLog(
      '[ red(error) ] "foo" is not a valid connection name. Double check "config/database" file',
      'stderr'
    )
  })
})
