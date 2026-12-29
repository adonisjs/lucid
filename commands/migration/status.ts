/*
 * @adonisjs/lucid
 *
 * (c) Harminder Virk <virk@adonisjs.com>
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { flags, BaseCommand } from '@adonisjs/core/ace'
import { type MigrationListNode } from '../../src/types/migrator.js'
import { MigrationRunner } from '../../src/migration/runner.js'
import { type CommandOptions } from '@adonisjs/core/types/ace'

/**
 * The command is meant to migrate the database by execute migrations
 * in `up` direction.
 */
export default class Status extends BaseCommand {
  static commandName = 'migration:status'
  static description = 'View migrations status'
  static options: CommandOptions = {
    startApp: true,
  }

  protected migrator?: MigrationRunner

  /**
   * Define custom connection
   */
  @flags.string({ description: 'Define a custom database connection', alias: 'c' })
  declare connection: string

  /**
   * Not a valid connection
   */
  protected printNotAValidConnection(connection: string) {
    this.logger.error(
      `"${connection}" is not a valid connection name. Double check "config/database" file`
    )
  }

  /**
   * Colorizes the status string
   */
  private colorizeStatus(status: MigrationListNode['status']): string {
    switch (status) {
      case 'pending':
        return this.colors.yellow('pending')
      case 'migrated':
        return this.colors.green('completed')
      case 'squashed':
        return this.colors.cyan('squashed')
      case 'corrupt':
        return this.colors.red('corrupt')
    }
  }

  /**
   * Instantiating the migrator instance
   */
  protected async instantiateMigrator() {
    const db = await this.app.container.make('lucid.db')

    this.migrator = new MigrationRunner(db, this.app, {
      direction: 'up',
      connectionName: this.connection,
    })
  }

  /**
   * Render list inside a table
   */
  private renderList(list: MigrationListNode[]) {
    const table = this.ui.table()
    table.head(['Name', 'Status', 'Batch', 'Message'])

    /**
     * Push a new row to the table
     */
    list.forEach((node) => {
      let message = ''
      if (node.status === 'squashed') {
        message = 'The migration file was pruned after being squashed into a schema dump'
      } else if (node.status === 'corrupt') {
        message = 'The migration file is missing on filesystem'
      }

      table.row([
        node.name,
        this.colorizeStatus(node.status),
        node.batch ? String(node.batch) : 'NA',
        message,
      ])
    })

    table.render()
  }

  /**
   * Run as a subcommand. Never close database connections or exit
   * process inside this method
   */
  private async runAsSubCommand() {
    const db = await this.app.container.make('lucid.db')
    this.connection = this.connection || db.primaryConnectionName

    /**
     * Not a valid connection
     */
    if (!db.manager.has(this.connection)) {
      this.printNotAValidConnection(this.connection)
      this.exitCode = 1
      return
    }

    await this.instantiateMigrator()
    this.renderList(await this.migrator!.getList())
  }

  /**
   * Branching out, so that if required we can implement
   * "runAsMain" separately from "runAsSubCommand".
   *
   * For now, they both are the same
   */
  private async runAsMain() {
    await this.runAsSubCommand()
  }

  /**
   * Handle command
   */
  async run(): Promise<void> {
    if (this.isMain) {
      await this.runAsMain()
    } else {
      await this.runAsSubCommand()
    }
  }

  /**
   * Lifecycle method invoked by ace after the "run"
   * method.
   */
  async completed() {
    if (this.migrator && this.isMain) {
      await this.migrator.close()
    }
  }
}
