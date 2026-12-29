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
import PatchStatus from '../../../commands/patch/status.js'
import { setup, cleanup, getDb } from '../../../test-helpers/index.js'

test.group('patch:status', (group) => {
  group.each.disableTimeout()

  group.each.setup(async () => {
    await setup()

    return async () => {
      await cleanup()
      await cleanup(['adonis_patches', 'adonis_patches_versions'])
    }
  })

  test('list completed and pending patches', async ({ fs, assert }) => {
    const contents = `
      import { BaseSchema } from '../../../../src/schema/main.js'
      export default class extends BaseSchema {}
    `
    await fs.create('database/patches/00001_status_completed.ts', contents)

    const db = getDb()
    const ace = await new AceFactory().make(fs.baseUrl, { importer: () => {} })
    await ace.app.init()
    ace.app.container.singleton('lucid.db', () => db)
    ace.ui.switchMode('raw')

    const run = await ace.create(PatchRun, [])
    await run.exec()
    await fs.create('database/patches/00002_status_pending.ts', contents)

    const command = await ace.create(PatchStatus, [])
    await command.exec()

    command.assertSucceeded()
    const rows = command.logger.getLogs().slice(-3)
    assert.deepEqual(
      rows.map(({ message }) => message.split('|').slice(0, 3)),
      [
        ['Name', 'Status', 'Batch'],
        ['database/patches/00001_status_completed', 'green(completed)', '1'],
        ['database/patches/00002_status_pending', 'yellow(pending)', 'NA'],
      ]
    )
  })

  test('print error when using an invalid db connection', async ({ fs }) => {
    const db = getDb()
    const ace = await new AceFactory().make(fs.baseUrl, { importer: () => {} })
    await ace.app.init()
    ace.app.container.singleton('lucid.db', () => db)
    ace.ui.switchMode('raw')

    const command = await ace.create(PatchStatus, ['--connection=foo'])
    await command.exec()

    command.assertFailed()
    command.assertLog(
      '[ red(error) ] "foo" is not a valid connection name. Double check "config/database" file',
      'stderr'
    )
  })
})
