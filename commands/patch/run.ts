/*
 * @adonisjs/lucid
 *
 * (c) AdonisJS
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { flags } from '@adonisjs/core/ace'
import { type CommandOptions } from '@adonisjs/core/types/ace'
import MigrationsBase from '../migration/_base.js'
import { registerPatchesConnection } from './_connection.js'
import { MigrationRunner } from '../../src/migration/runner.js'

export default class PatchRun extends MigrationsBase {
  static commandName = 'patch:run'
  static description = 'Run pending database patches'
  static options: CommandOptions = {
    startApp: true,
  }

  /**
   * Custom connection for running patches.
   */
  @flags.string({ description: 'Define a custom database connection', alias: 'c' })
  declare connection: string

  /**
   * Force run patches in production
   */
  @flags.boolean({ description: 'Explicitly force to run patches in production' })
  declare force: boolean

  /**
   * Disable advisory locks
   */
  @flags.boolean({ description: 'Disable locks acquired to run patches safely' })
  declare disableLocks: boolean

  /**
   * Execute command
   */
  async run(): Promise<void> {
    const db = await this.app.container.make('lucid.db')
    const connectionName = this.connection || db.primaryConnectionName

    if (this.app.inProduction && !this.force && !(await this.takeProductionConsent())) {
      return
    }

    if (!db.manager.has(connectionName)) {
      this.printNotAValidConnection(connectionName)
      this.exitCode = 1
      return
    }

    const patchesConnectionName = registerPatchesConnection(db, connectionName)
    const migrator = new MigrationRunner(db, this.app, {
      direction: 'up',
      connectionName: patchesConnectionName,
      disableLocks: this.disableLocks,
    })
    await this.runMigrations(migrator, patchesConnectionName)
    await db.manager.close(patchesConnectionName, true)
  }
}
