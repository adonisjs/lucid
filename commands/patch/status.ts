/*
 * @adonisjs/lucid
 *
 * (c) AdonisJS
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Status from '../migration/status.js'
import { registerPatchesConnection } from './_connection.js'
import { MigrationRunner } from '../../src/migration/runner.js'

export default class PatchStatus extends Status {
  static commandName = 'patch:status'
  static description = 'View patches status'

  /**
   * Instantiating the migrator instance
   */
  protected async instantiateMigrator() {
    const db = await this.app.container.make('lucid.db')

    this.migrator = new MigrationRunner(db, this.app, {
      direction: 'up',
      connectionName: registerPatchesConnection(db, this.connection),
    })
  }
}
