/*
 * @adonisjs/lucid
 *
 * (c) AdonisJS
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { basename } from 'node:path'
import { isScriptFile } from '@poppinss/utils'
import { fsReadAll } from '@poppinss/utils/fs'
import { args, BaseCommand, flags } from '@adonisjs/core/ace'
import stringHelpers from '@adonisjs/core/helpers/string'
import { type CommandOptions } from '@adonisjs/core/types/ace'
import { stubsRoot } from '../stubs/main.js'

export default class MakePatch extends BaseCommand {
  static commandName = 'make:patch'
  static description = 'Make a new database patch file'

  static options: CommandOptions = {
    allowUnknownFlags: true,
  }

  /**
   * The name of the patch file.
   */
  @args.string({ description: 'Name of the patch file' })
  declare name: string

  /**
   * Read the contents from this file (if the flag exists) and use
   * it as the raw contents
   */
  @flags.string({ description: 'Use the contents of the given file as the generated output' })
  declare contentsFrom: string

  /**
   * Execute command
   */
  async run(): Promise<void> {
    const patches = await fsReadAll(this.app.makePath('database/patches'), {
      filter: isScriptFile,
      ignoreMissingRoot: true,
    })
    const lastNumber = Math.max(0, ...patches.map((file) => Number.parseInt(basename(file)) || 0))
    const prefix = String(lastNumber + 1).padStart(5, '0')

    const codemods = await this.createCodemods()
    await codemods.makeUsingStub(
      stubsRoot,
      'make/patch/main.stub',
      {
        flags: this.parsed.flags,
        patch: { fileName: `${prefix}_${stringHelpers.snakeCase(this.name)}.ts` },
      },
      {
        contentsFromFile: this.contentsFrom,
      }
    )
  }
}
