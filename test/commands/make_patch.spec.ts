/*
 * @adonisjs/lucid
 *
 * (c) AdonisJS
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import { AceFactory } from '@adonisjs/core/factories'
import MakePatch from '../../commands/make_patch.js'

test.group('MakePatch', () => {
  test('make a patch', async ({ fs, assert }) => {
    const ace = await new AceFactory().make(fs.baseUrl, { importer: () => {} })
    await ace.app.init()
    ace.ui.switchMode('raw')

    const command = await ace.create(MakePatch, ['normalizeEmails'])
    await command.exec()

    command.assertLog('green(DONE:)    create database/patches/00001_normalize_emails.ts')
    await assert.fileContains(
      'database/patches/00001_normalize_emails.ts',
      `import { BaseSchema } from '@adonisjs/lucid/schema'`
    )
    await assert.fileContains('database/patches/00001_normalize_emails.ts', 'this.defer(')
  })

  test('increment the highest existing patch number', async ({ fs, assert }) => {
    await fs.create('database/patches/00002_first.ts', '')
    await fs.create('database/patches/users/00009_second.ts', '')
    await fs.create('database/patches/users/2025_notes.md', '')

    const ace = await new AceFactory().make(fs.baseUrl, { importer: () => {} })
    await ace.app.init()
    ace.ui.switchMode('raw')

    const command = await ace.create(MakePatch, ['third'])
    await command.exec()

    command.assertLog('green(DONE:)    create database/patches/00010_third.ts')
    await assert.fileExists('database/patches/00010_third.ts')
  })

  test('make a patch using --contents-from flag', async ({ fs, assert }) => {
    await fs.create('custom_patch.ts', 'export default class CustomPatch {}')

    const ace = await new AceFactory().make(fs.baseUrl, { importer: () => {} })
    await ace.app.init()
    ace.ui.switchMode('raw')

    const command = await ace.create(MakePatch, ['users', '--contents-from=custom_patch.ts'])
    await command.exec()

    await assert.fileContains(
      'database/patches/00001_users.ts',
      'export default class CustomPatch {}'
    )
  })
})
