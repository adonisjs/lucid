/*
 * @adonisjs/lucid
 *
 * (c) AdonisJS
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { type Database } from '../../src/database/main.js'

/**
 * Registers the connection used to run patches. It is the same as the given
 * connection, except that the migrations runner reads the patches directory
 * and tracks them in their own table
 */
export function registerPatchesConnection(db: Database, connectionName: string) {
  const { config } = db.manager.get(connectionName)!
  const patchesConnectionName = `${connectionName}_patches`

  db.manager.patch(patchesConnectionName, {
    ...config,
    migrations: {
      ...config.migrations,
      paths: ['database/patches'],
      tableName: 'adonis_patches',
    },
  })

  return patchesConnectionName
}
