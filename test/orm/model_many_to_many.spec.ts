/*
 * @adonisjs/lucid
 *
 * (c) Harminder Virk <virk@adonisjs.com>
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { ExtractModelRelations, ManyToMany } from '../../src/types/relations.js'

import { scope } from '../../src/orm/base_model/index.js'
import { column, manyToMany } from '../../src/orm/decorators/index.js'
import { ManyToManyQueryBuilder } from '../../src/orm/relations/many_to_many/query_builder.js'

import {
  getDb,
  getBaseModel,
  ormAdapter,
  setup,
  resetTables,
  cleanup,
} from '../../test-helpers/index.js'

import { DateTime } from 'luxon'
import { AppFactory } from '@adonisjs/core/factories/app'

const sleep = (time: number) => new Promise<void>((resolve) => setTimeout(resolve, time))

test.group('Model | ManyToMany | Options', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  test('raise error when localKey is missing', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    assert.plan(1)

    try {
      class Skill extends BaseModel {}

      class User extends BaseModel {
        @manyToMany(() => Skill)
        declare skills: ManyToMany<typeof Skill>
      }

      User.$getRelation('skills')!.boot()
    } catch ({ message }: any) {
      assert.equal(
        message,
        'Relation "User.skills" expects "id" to exist on "User" model, but is missing. Did you forget to define the column?'
      )
    }
  })

  test('use primary key as the local key', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    assert.equal(User.$getRelation('skills')!['localKey'], 'id')
    assert.equal(User.$getRelation('skills')!['localKeyColumnName'], 'id')
  })

  test('use custom defined local key', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare uid: number

      @manyToMany(() => Skill, { localKey: 'uid' })
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    assert.equal(User.$getRelation('skills')!['localKey'], 'uid')
    assert.equal(User.$getRelation('skills')!['localKeyColumnName'], 'uid')
  })

  test('raise error when relatedKey is missing', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    assert.plan(1)

    try {
      class Skill extends BaseModel {}

      class User extends BaseModel {
        @column({ isPrimary: true })
        declare id: number

        @manyToMany(() => Skill)
        declare skills: ManyToMany<typeof Skill>
      }

      User.$getRelation('skills')!.boot()
    } catch ({ message }: any) {
      assert.equal(
        message,
        'Relation "User.skills" expects "id" to exist on "Skill" model, but is missing. Did you forget to define the column?'
      )
    }
  })

  test('use related model primary key as the related key', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    assert.equal(User.$getRelation('skills')!['relatedKey'], 'id')
    assert.equal(User.$getRelation('skills')!['relatedKeyColumnName'], 'id')
  })

  test('use custom defined related key', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare uid: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, { relatedKey: 'uid' })
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    assert.equal(User.$getRelation('skills')!['relatedKey'], 'uid')
    assert.equal(User.$getRelation('skills')!['relatedKeyColumnName'], 'uid')
  })

  test('compute pivotForeignKey from table name + primary key', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    assert.equal(User.$getRelation('skills')!['pivotForeignKey'], 'user_id')
  })

  test('use custom defined pivotForeignKey', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, { pivotForeignKey: 'user_uid' })
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    assert.equal(User.$getRelation('skills')!['pivotForeignKey'], 'user_uid')
  })

  test('compute relatedPivotForeignKey from related model name + primary key', async ({
    fs,
    assert,
  }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    assert.equal(User.$getRelation('skills')!['pivotRelatedForeignKey'], 'skill_id')
  })

  test('use custom defined relatedPivotForeignKey', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, { pivotRelatedForeignKey: 'skill_uid' })
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    assert.equal(User.$getRelation('skills')!['pivotRelatedForeignKey'], 'skill_uid')
  })

  test('clone relationship instance with options during inheritance', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class BaseUser extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, { pivotRelatedForeignKey: 'skill_uid' })
      declare skills: ManyToMany<typeof Skill>
    }

    class User extends BaseUser {}
    User.$getRelation('skills')!.boot()

    assert.deepEqual(User.$getRelation('skills')!.model, User)
    assert.equal(User.$getRelation('skills')!['pivotRelatedForeignKey'], 'skill_uid')
  })

  test('allow optional relation', async ({ fs, expectTypeOf }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills?: ManyToMany<typeof Skill>
    }

    expectTypeOf<ExtractModelRelations<User>>().toEqualTypeOf<'skills' | undefined>()
  })
})

test.group('Model | ManyToMany | Set Relations', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  test('set related model instance', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    const user = new User()
    const skill = new Skill()
    User.$getRelation('skills')!.setRelated(user, [skill])
    assert.deepEqual(user.skills, [skill])
  })

  test('push related model instance', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    const user = new User()
    const skill = new Skill()
    const skill1 = new Skill()

    User.$getRelation('skills')!.setRelated(user, [skill])
    User.$getRelation('skills')!.pushRelated(user, [skill1])
    assert.deepEqual(user.skills, [skill, skill1])
  })

  test('set many of related instances', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => User)
      declare users: ManyToMany<typeof User>
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()
    Skill.$getRelation('users')!.boot()

    const user = new User()
    user.fill({ id: 1 })

    const user1 = new User()
    user1.fill({ id: 2 })

    const user2 = new User()
    user2.fill({ id: 3 })

    const skill = new Skill()
    skill.$extras = {
      pivot_user_id: 1,
    }

    const skill1 = new Skill()
    skill1.$extras = {
      pivot_user_id: 2,
    }

    const skill2 = new Skill()
    skill2.$extras = {
      pivot_user_id: 1,
    }

    User.$getRelation('skills')!.setRelatedForMany([user, user1, user2], [skill, skill1, skill2])
    assert.deepEqual(user.skills, [skill, skill2])
    assert.deepEqual(user1.skills, [skill1])
    assert.deepEqual(user2.skills, [] as any)
  })
})

test.group('Model | ManyToMany | bulk operations', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('generate correct sql for selecting related rows', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })

    const user = await User.find(1)
    const { sql, bindings } = user!.related('skills').query().toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .select(
        'skills.*',
        'skill_user.user_id as pivot_user_id',
        'skill_user.skill_id as pivot_skill_id'
      )
      .innerJoin('skill_user', 'skills.id', 'skill_user.skill_id')
      .where('skill_user.user_id', 1)
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('generate correct sql for selecting related for many rows', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').multiInsert([{ username: 'virk' }, { username: 'nikk' }])

    const users = await User.all()
    User.$getRelation('skills')!.boot()

    const related = User.$getRelation('skills')!.eagerQuery(users, db.connection())
    const { sql, bindings } = related.toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .select(
        'skills.*',
        'skill_user.user_id as pivot_user_id',
        'skill_user.skill_id as pivot_skill_id'
      )
      .innerJoin('skill_user', 'skills.id', 'skill_user.skill_id')
      .whereIn('skill_user.user_id', [2, 1])
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('select extra columns', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, {
        pivotColumns: ['score'],
      })
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })

    const user = await User.find(1)
    const { sql, bindings } = user!.related('skills').query().toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .select(
        'skills.*',
        'skill_user.user_id as pivot_user_id',
        'skill_user.skill_id as pivot_skill_id',
        'skill_user.score as pivot_score'
      )
      .innerJoin('skill_user', 'skills.id', 'skill_user.skill_id')
      .where('skill_user.user_id', 1)
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('select extra columns at runtime', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })

    const user = await User.find(1)
    const { sql, bindings } = user!.related('skills').query().pivotColumns(['score']).toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .select(
        'skill_user.score as pivot_score',
        'skills.*',
        'skill_user.user_id as pivot_user_id',
        'skill_user.skill_id as pivot_skill_id'
      )
      .innerJoin('skill_user', 'skills.id', 'skill_user.skill_id')
      .where('skill_user.user_id', 1)
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('generate correct sql for updating rows', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })

    const user = await User.find(1)

    const now = new Date()
    const { sql, bindings } = user!.related('skills').query().update({ updated_at: now }).toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skill_user')
      .where('skill_user.user_id', 1)
      .update({ updated_at: now })
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('generate correct sql for deleting rows', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })

    const user = await User.find(1)

    const { sql, bindings } = user!.related('skills').query().del().toSQL()
    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skill_user')
      .where('skill_user.user_id', 1)
      .del()
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('convert timestamps instance of Luxon', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, {
        pivotTimestamps: true,
      })
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }])
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
          created_at: DateTime.local().toFormat(db.connection().dialect.dateTimeFormat),
          updated_at: DateTime.local().toFormat(db.connection().dialect.dateTimeFormat),
        },
      ])

    const user = await User.find(1)
    const skills = await user!.related('skills').query()

    assert.lengthOf(skills, 1)
    assert.equal(skills[0].name, 'Programming')
    assert.equal(skills[0].$extras.pivot_user_id, 1)
    assert.equal(skills[0].$extras.pivot_skill_id, 1)
    assert.instanceOf(skills[0].$extras.pivot_created_at, DateTime as any)
    assert.instanceOf(skills[0].$extras.pivot_updated_at, DateTime as any)
  })
})

test.group('Model | ManyToMany | sub queries', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('generate correct sub query for selecting rows', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    const { sql, bindings } = User.$getRelation('skills')!.subQuery(db.connection()).toSQL()
    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .knexQuery()
      .from('skills')
      .innerJoin('skill_user', 'skills.id', 'skill_user.skill_id')
      .where('users.id', '=', db.connection().getReadClient().ref('skill_user.user_id'))
      .toSQL()

    assert.deepEqual(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('create aggregate query', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    const { sql, bindings } = User.$getRelation('skills')!
      .subQuery(db.connection())
      .count('* as total')
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .knexQuery()
      .count('* as total')
      .from('skills')
      .innerJoin('skill_user', 'skills.id', 'skill_user.skill_id')
      .where('users.id', '=', db.connection().getReadClient().ref('skill_user.user_id'))
      .toSQL()

    assert.deepEqual(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('allow selecting custom columns', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    const { sql, bindings } = User.$getRelation('skills')!
      .subQuery(db.connection())
      .select('name')
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .knexQuery()
      .from('skills')
      .select('skills.name')
      .innerJoin('skill_user', 'skills.id', 'skill_user.skill_id')
      .where('users.id', '=', db.connection().getReadClient().ref('skill_user.user_id'))
      .toSQL()

    assert.deepEqual(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('generate correct self relationship subquery', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => User, {
        pivotTable: 'follows',
        pivotForeignKey: 'user_id',
        pivotRelatedForeignKey: 'following_user_id',
      })
      declare follows: ManyToMany<typeof User>
    }

    User.$getRelation('follows')!.boot()

    const { sql, bindings } = User.$getRelation('follows')!.subQuery(db.connection()).toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .knexQuery()
      .from('users as adonis_temp_0')
      .innerJoin('follows', 'adonis_temp_0.id', 'follows.following_user_id')
      .where('users.id', '=', db.connection().getReadClient().ref('follows.user_id'))
      .toSQL()

    assert.deepEqual(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add where pivot clause when self relationship subQuery', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => User, {
        pivotTable: 'follows',
        pivotForeignKey: 'user_id',
        pivotRelatedForeignKey: 'following_user_id',
      })
      declare follows: ManyToMany<typeof User>
    }

    User.$getRelation('follows')!.boot()

    const { sql, bindings } = User.$getRelation('follows')!
      .subQuery(db.connection())
      .select('name')
      .wherePivot('following_user_id', 10)
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .knexQuery()
      .from('users as adonis_temp_0')
      .select('adonis_temp_0.name')
      .innerJoin('follows', 'adonis_temp_0.id', 'follows.following_user_id')
      .where((query) => query.where('follows.following_user_id', 10))
      .where((query) =>
        query.where('users.id', '=', db.connection().getReadClient().ref('follows.user_id'))
      )
      .toSQL()

    assert.deepEqual(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('allow selecting custom pivot columns', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    const { sql, bindings } = User.$getRelation('skills')!
      .subQuery(db.connection())
      .pivotColumns(['proficiency'])
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .knexQuery()
      .from('skills')
      .select('skill_user.proficiency')
      .innerJoin('skill_user', 'skills.id', 'skill_user.skill_id')
      .where('users.id', '=', db.connection().getReadClient().ref('skill_user.user_id'))
      .toSQL()

    assert.deepEqual(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('run onQuery method when defined', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, {
        onQuery: (query) => query.where('name', 'Programming'),
      })
      declare skills: ManyToMany<typeof Skill>
    }

    User.$getRelation('skills')!.boot()

    const { sql, bindings } = User.$getRelation('skills')!.subQuery(db.connection()).toSQL()
    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .knexQuery()
      .from('skills')
      .innerJoin('skill_user', 'skills.id', 'skill_user.skill_id')
      .where((query) => query.where('name', 'Programming'))
      .where((query) =>
        query.where('users.id', '=', db.connection().getReadClient().ref('skill_user.user_id'))
      )
      .toSQL()

    assert.deepEqual(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })
})

test.group('Model | Many To Many | aggregates', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('get total of all related rows', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })
    await db
      .table('skills')
      .multiInsert([{ name: 'Programming' }, { name: 'Cooking' }, { name: 'Dancing' }])
    await db.table('skill_user').multiInsert([
      { user_id: 1, skill_id: 1 },
      { user_id: 1, skill_id: 2 },
      { user_id: 2, skill_id: 2 },
    ])

    const user = await User.find(1)
    const total = await user!.related('skills').query().count('* as total')

    assert.deepEqual(Number(total[0].$extras.total), 2)
  })

  test('select extra columns with count', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })
    await db
      .table('skills')
      .multiInsert([{ name: 'Programming' }, { name: 'Cooking' }, { name: 'Dancing' }])
    await db.table('skill_user').multiInsert([
      { user_id: 1, skill_id: 1 },
      { user_id: 1, skill_id: 2 },
      { user_id: 2, skill_id: 2 },
    ])

    const user = await User.find(1)
    const total = await user!
      .related('skills')
      .query()
      .select('name', 'id')
      .groupBy('skills.name', 'skills.id')
      .count('* as total')
      .orderBy('skills.id', 'desc')

    assert.lengthOf(total, 2)
    assert.equal(total[0].$extras.name, 'Cooking')
    assert.equal(Number(total[0].$extras.total), 1)

    assert.equal(total[1].$extras.name, 'Programming')
    assert.equal(Number(total[1].$extras.total), 1)
  })

  test('select extra pivot columns with count', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })
    await db
      .table('skills')
      .multiInsert([{ name: 'Programming' }, { name: 'Cooking' }, { name: 'Dancing' }])
    await db.table('skill_user').multiInsert([
      { user_id: 1, skill_id: 1, proficiency: 'Beginner' },
      { user_id: 1, skill_id: 2, proficiency: 'Advanced' },
      { user_id: 2, skill_id: 2, proficiency: 'Beginner' },
    ])

    const user = await User.find(1)
    const total = await user!
      .related('skills')
      .query()
      .pivotColumns(['proficiency'])
      .select('id')
      .groupBy('skill_user.proficiency', 'skills.id')
      .count('* as total')
      .orderBy('skills.id', 'desc')

    assert.lengthOf(total, 2)
    assert.equal(total[0].$extras.pivot_proficiency, 'Advanced')
    assert.equal(Number(total[0].$extras.total), 1)

    assert.equal(total[1].$extras.pivot_proficiency, 'Beginner')
    assert.equal(Number(total[1].$extras.total), 1)
  })
})

test.group('Model | ManyToMany | preload', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('preload relation', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }])
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
      ])

    const users = await User.query().preload('skills')
    assert.lengthOf(users, 1)
    assert.lengthOf(users[0].skills, 1)
    assert.equal(users[0].skills[0].name, 'Programming')
    assert.equal(users[0].skills[0].$extras.pivot_user_id, 1)
    assert.equal(users[0].skills[0].$extras.pivot_skill_id, 1)
  })

  test('convert dates to luxon datetime instance during preload', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, {
        pivotTimestamps: true,
      })
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }])
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
          created_at: DateTime.local().toFormat(db.connection().dialect.dateTimeFormat),
          updated_at: DateTime.local().toFormat(db.connection().dialect.dateTimeFormat),
        },
      ])

    const users = await User.query().preload('skills')
    assert.lengthOf(users, 1)
    assert.lengthOf(users[0].skills, 1)
    assert.equal(users[0].skills[0].name, 'Programming')
    assert.equal(users[0].skills[0].$extras.pivot_user_id, 1)
    assert.equal(users[0].skills[0].$extras.pivot_skill_id, 1)
    assert.instanceOf(users[0].skills[0].$extras.pivot_created_at, DateTime as any)
    assert.instanceOf(users[0].skills[0].$extras.pivot_updated_at, DateTime as any)
  })

  test('preload relation for many', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
        {
          user_id: 2,
          skill_id: 2,
        },
      ])

    const users = await User.query().preload('skills')
    assert.lengthOf(users, 2)
    assert.lengthOf(users[0].skills, 2)
    assert.lengthOf(users[1].skills, 1)

    assert.equal(users[0].skills[0].name, 'Programming')
    assert.equal(users[0].skills[0].$extras.pivot_user_id, 1)
    assert.equal(users[0].skills[0].$extras.pivot_skill_id, 1)

    assert.equal(users[0].skills[1].name, 'Dancing')
    assert.equal(users[0].skills[1].$extras.pivot_user_id, 1)
    assert.equal(users[0].skills[1].$extras.pivot_skill_id, 2)

    assert.equal(users[1].skills[0].name, 'Dancing')
    assert.equal(users[1].skills[0].$extras.pivot_user_id, 2)
    assert.equal(users[1].skills[0].$extras.pivot_skill_id, 2)
  })

  test('preload for many groups related rows per parent without cross-contamination', async ({
    fs,
    assert,
  }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }, { username: 'romain' }])
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }, { name: 'Singing' }])

    /**
     * - user 1 → skills 1, 3
     * - user 2 → skill 2
     * - user 3 → no skills (must receive an empty array, not another user's rows)
     */
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        { user_id: 1, skill_id: 3 },
        { user_id: 2, skill_id: 2 },
        { user_id: 1, skill_id: 1 },
      ])

    /**
     * The related query is ordered explicitly so the grouped bucket order is
     * deterministic (SQL result order is otherwise unspecified).
     */
    const users = await User.query()
      .orderBy('id', 'asc')
      .preload('skills', (query) => query.orderBy('skills.id', 'asc'))
    assert.lengthOf(users, 3)

    assert.deepEqual(
      users[0].skills.map((skill) => skill.id),
      [1, 3]
    )
    assert.deepEqual(
      users[1].skills.map((skill) => skill.id),
      [2]
    )
    assert.lengthOf(users[2].skills, 0)

    /**
     * Every related row is associated with exactly one parent (no duplication
     * across parents).
     */
    const totalAssociated = users.reduce((sum, user) => sum + user.skills.length, 0)
    assert.equal(totalAssociated, 3)
  })

  test('preload relation using model instance', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
        {
          user_id: 2,
          skill_id: 2,
        },
      ])

    const users = await User.query().orderBy('id', 'asc')
    assert.lengthOf(users, 2)

    await users[0].load('skills')
    await users[1].load('skills')

    assert.lengthOf(users[0].skills, 2)
    assert.lengthOf(users[1].skills, 1)

    assert.equal(users[0].skills[0].name, 'Programming')
    assert.equal(users[0].skills[0].$extras.pivot_user_id, 1)
    assert.equal(users[0].skills[0].$extras.pivot_skill_id, 1)

    assert.equal(users[0].skills[1].name, 'Dancing')
    assert.equal(users[0].skills[1].$extras.pivot_user_id, 1)
    assert.equal(users[0].skills[1].$extras.pivot_skill_id, 2)

    assert.equal(users[1].skills[0].name, 'Dancing')
    assert.equal(users[1].skills[0].$extras.pivot_user_id, 2)
    assert.equal(users[1].skills[0].$extras.pivot_skill_id, 2)
  })

  test('convert dates to luxon datetime instance when preload using model instance', async ({
    assert,
    fs,
  }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, {
        pivotTimestamps: true,
      })
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }])
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
          created_at: DateTime.local().toFormat(db.connection().dialect.dateTimeFormat),
          updated_at: DateTime.local().toFormat(db.connection().dialect.dateTimeFormat),
        },
      ])

    const users = await User.query()
    await users[0].load('skills')

    assert.lengthOf(users, 1)
    assert.lengthOf(users[0].skills, 1)
    assert.equal(users[0].skills[0].name, 'Programming')
    assert.equal(users[0].skills[0].$extras.pivot_user_id, 1)
    assert.equal(users[0].skills[0].$extras.pivot_skill_id, 1)
    assert.instanceOf(users[0].skills[0].$extras.pivot_created_at, DateTime as any)
    assert.instanceOf(users[0].skills[0].$extras.pivot_updated_at, DateTime as any)
  })

  test('select extra pivot columns', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string

      @column()
      declare proficiency: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, { pivotColumns: ['proficiency'] })
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
          proficiency: 'expert',
        },
        {
          user_id: 1,
          skill_id: 2,
          proficiency: 'beginner',
        },
        {
          user_id: 2,
          skill_id: 2,
          proficiency: 'beginner',
        },
      ])

    const users = await User.query().preload('skills')
    assert.lengthOf(users, 2)
    assert.lengthOf(users[0].skills, 2)
    assert.lengthOf(users[1].skills, 1)

    assert.equal(users[0].skills[0].name, 'Programming')
    assert.equal(users[0].skills[0].$extras.pivot_user_id, 1)
    assert.equal(users[0].skills[0].$extras.pivot_skill_id, 1)
    assert.equal(users[0].skills[0].$extras.pivot_proficiency, 'expert')

    assert.equal(users[0].skills[1].name, 'Dancing')
    assert.equal(users[0].skills[1].$extras.pivot_user_id, 1)
    assert.equal(users[0].skills[1].$extras.pivot_skill_id, 2)
    assert.equal(users[0].skills[1].$extras.pivot_proficiency, 'beginner')

    assert.equal(users[1].skills[0].name, 'Dancing')
    assert.equal(users[1].skills[0].$extras.pivot_user_id, 2)
    assert.equal(users[1].skills[0].$extras.pivot_skill_id, 2)
    assert.equal(users[1].skills[0].$extras.pivot_proficiency, 'beginner')
  })

  test('select extra pivot columns at runtime', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string

      @column()
      declare proficiency: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
          proficiency: 'expert',
        },
        {
          user_id: 1,
          skill_id: 2,
          proficiency: 'beginner',
        },
        {
          user_id: 2,
          skill_id: 2,
          proficiency: 'beginner',
        },
      ])

    const users = await User.query().preload('skills', (builder) => {
      builder.pivotColumns(['proficiency'])
    })

    assert.lengthOf(users, 2)
    assert.lengthOf(users[0].skills, 2)
    assert.lengthOf(users[1].skills, 1)

    assert.equal(users[0].skills[0].name, 'Programming')
    assert.equal(users[0].skills[0].$extras.pivot_user_id, 1)
    assert.equal(users[0].skills[0].$extras.pivot_skill_id, 1)
    assert.equal(users[0].skills[0].$extras.pivot_proficiency, 'expert')

    assert.equal(users[0].skills[1].name, 'Dancing')
    assert.equal(users[0].skills[1].$extras.pivot_user_id, 1)
    assert.equal(users[0].skills[1].$extras.pivot_skill_id, 2)
    assert.equal(users[0].skills[1].$extras.pivot_proficiency, 'beginner')

    assert.equal(users[1].skills[0].name, 'Dancing')
    assert.equal(users[1].skills[0].$extras.pivot_user_id, 2)
    assert.equal(users[1].skills[0].$extras.pivot_skill_id, 2)
    assert.equal(users[1].skills[0].$extras.pivot_proficiency, 'beginner')
  })

  test('cherry pick columns during preload', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }])
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
      ])

    const users = await User.query().preload('skills', (builder) => {
      return builder.select('name')
    })

    assert.lengthOf(users, 1)
    assert.lengthOf(users[0].skills, 1)
    assert.equal(users[0].skills[0].name, 'Programming')
    assert.deepEqual(users[0].skills[0].$extras, { pivot_user_id: 1, pivot_skill_id: 1 })
  })

  test('raise error when local key is not selected', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    assert.plan(1)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
        {
          user_id: 2,
          skill_id: 2,
        },
      ])

    try {
      await User.query().select('username').preload('skills')
    } catch ({ message }: any) {
      assert.equal(message, 'Cannot preload "skills", value of "User.id" is undefined')
    }
  })

  test('do not run preload query when parent rows are empty', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const users = await User.query().preload('skills', () => {
      throw new Error('not expected to be here')
    })
    assert.lengthOf(users, 0)
  })
})

test.group('Model | ManyToMany | withCount', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('get count of a relationship rows', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])

    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
        {
          user_id: 2,
          skill_id: 2,
        },
      ])

    const users = await User.query().withCount('skills').orderBy('id', 'asc')
    assert.lengthOf(users, 2)

    assert.deepEqual(Number(users[0].$extras.skills_count), 2)
    assert.deepEqual(Number(users[1].$extras.skills_count), 1)
  })

  test('ignore relation order and pagination when using withCount', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, {
        onQuery: (query) => {
          query.orderBy('skills.id', 'asc').limit(1).offset(1)
        },
      })
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])

    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }, { name: 'Singing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
        {
          user_id: 2,
          skill_id: 2,
        },
      ])

    const query = User.query().withCount('skills').orderBy('id', 'asc')

    const users = await query
    assert.lengthOf(users, 2)
    assert.deepEqual(Number(users[0].$extras.skills_count), 2)
    assert.deepEqual(Number(users[1].$extras.skills_count), 1)
  })

  test('apply constraints to the withCount subquery', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])

    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
        {
          user_id: 2,
          skill_id: 2,
        },
      ])

    const users = await User.query()
      .withCount('skills', (query) => {
        query.where('name', 'Programming')
      })
      .orderBy('id', 'asc')

    assert.lengthOf(users, 2)
    assert.deepEqual(Number(users[0].$extras.skills_count), 1)
    assert.deepEqual(Number(users[1].$extras.skills_count), 0)
  })

  test('allow subquery to have custom aggregates', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])

    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
        {
          user_id: 2,
          skill_id: 2,
        },
      ])

    const users = await User.query()
      .withAggregate('skills', (query) => {
        query.countDistinct('skill_user.user_id').as('skillsCount')
      })
      .orderBy('id', 'asc')

    assert.lengthOf(users, 2)
    assert.deepEqual(Number(users[0].$extras.skillsCount), 1)
    assert.deepEqual(Number(users[1].$extras.skillsCount), 1)
  })

  test('allow cherry picking columns', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])

    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
        {
          user_id: 2,
          skill_id: 2,
        },
      ])

    const users = await User.query().select('username').withCount('skills').orderBy('id', 'asc')

    assert.lengthOf(users, 2)
    assert.deepEqual(users[0].$attributes, { username: 'virk' })
    assert.deepEqual(users[1].$attributes, { username: 'nikk' })
  })

  test('get count of self relationship', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => User, {
        pivotTable: 'follows',
        pivotForeignKey: 'user_id',
        pivotRelatedForeignKey: 'following_user_id',
      })
      declare follows: ManyToMany<typeof User>
    }

    await db
      .insertQuery()
      .table('users')
      .multiInsert([
        { username: 'virk' },
        { username: 'nikk' },
        { username: 'romain' },
        { username: 'joe' },
      ])

    await db
      .insertQuery()
      .table('follows')
      .insert([
        {
          user_id: 1,
          following_user_id: 2,
        },
        {
          user_id: 1,
          following_user_id: 3,
        },
        {
          user_id: 3,
          following_user_id: 1,
        },
      ])

    const users = await User.query().withCount('follows').orderBy('id', 'asc')

    assert.lengthOf(users, 4)
    assert.deepEqual(Number(users[0].$extras.follows_count), 2)
    assert.deepEqual(Number(users[1].$extras.follows_count), 0)
    assert.deepEqual(Number(users[2].$extras.follows_count), 1)
    assert.deepEqual(Number(users[3].$extras.follows_count), 0)
  })

  test('define custom alias for the count', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])

    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
        {
          user_id: 2,
          skill_id: 2,
        },
      ])

    const users = await User.query()
      .select('username')
      .withCount('skills', (query) => {
        query.as('mySkills')
      })
      .orderBy('id', 'asc')

    assert.lengthOf(users, 2)
    assert.deepEqual(Number(users[0].$extras.mySkills), 2)
    assert.deepEqual(Number(users[1].$extras.mySkills), 1)
  })

  test('get count of a nested relationship rows', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    class Group extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => User)
      declare users: ManyToMany<typeof User>
    }

    await db
      .insertQuery()
      .table('groups')
      .insert([{ name: 'Tech' }, { name: 'Movie' }])

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])

    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
        {
          user_id: 2,
          skill_id: 2,
        },
      ])

    await db
      .insertQuery()
      .table('group_user')
      .insert([
        {
          user_id: 1,
          group_id: 1,
        },
        {
          user_id: 2,
          group_id: 1,
        },
        {
          user_id: 2,
          group_id: 2,
        },
      ])

    const firstGroup = await Group.firstOrFail()
    const query = firstGroup.related('users').query().withCount('skills').orderBy('id', 'asc')

    const { sql, bindings } = query.toSQL()
    const { sql: rawSql, bindings: rawBindings } = db
      .from('users')
      .select('users.*')
      .select(
        db
          .from('skills')
          .count('*')
          .innerJoin('skill_user', 'skills.id', 'skill_user.skill_id')
          .whereColumn('users.id', 'skill_user.user_id')
          .as('skills_count')
      )
      .select('group_user.group_id as pivot_group_id')
      .select('group_user.user_id as pivot_user_id')
      .innerJoin('group_user', 'users.id', 'group_user.user_id')
      .where('group_user.group_id', firstGroup.id)
      .orderBy('id', 'asc')
      .toSQL()

    assert.equal(sql, rawSql)
    assert.deepEqual(bindings, rawBindings)

    const users = await query
    assert.lengthOf(users, 2)
    assert.deepEqual(Number(users[0].$extras.skills_count), 2)
    assert.deepEqual(Number(users[1].$extras.skills_count), 1)
  })

  test('lazy load count of relationship rows', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }])

    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
      ])

    const user = await User.query().firstOrFail()
    await user.loadCount('skills')

    assert.deepEqual(Number(user.$extras.skills_count), 2)
  })

  test('apply constraints to the loadCount subquery', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }])

    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
      ])

    const user = await User.query().firstOrFail()
    await user.loadCount('skills', (query) => {
      query.where('name', 'Programming')
    })

    assert.deepEqual(Number(user.$extras.skills_count), 1)
  })
})

test.group('Model | ManyToMany | has', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('limit rows to the existance of relationship', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])

    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
      ])

    const users = await User.query().has('skills').orderBy('id', 'asc')
    assert.lengthOf(users, 1)
    assert.deepEqual(users[0].username, 'virk')
  })

  test('define expected number of rows', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])

    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
        {
          user_id: 2,
          skill_id: 2,
        },
      ])

    const users = await User.query().has('skills', '>', 1).orderBy('id', 'asc')
    assert.lengthOf(users, 1)
    assert.deepEqual(users[0].username, 'virk')
  })
})

test.group('Model | ManyToMany | whereHas', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('limit rows to the existance of relationship', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])

    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
          proficiency: 'Beginner',
        },
        {
          user_id: 1,
          skill_id: 2,
          proficiency: 'Master',
        },
        {
          user_id: 2,
          skill_id: 2,
          proficiency: 'Beginner',
        },
      ])

    const users = await User.query()
      .whereHas('skills', (query) => {
        query.where('skill_user.proficiency', 'Master')
      })
      .orderBy('id', 'asc')

    assert.lengthOf(users, 1)
    assert.deepEqual(users[0].username, 'virk')
  })

  test('define expected number of rows', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db
      .insertQuery()
      .table('users')
      .insert([{ username: 'virk' }, { username: 'nikk' }])

    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
          proficiency: 'Beginner',
        },
        {
          user_id: 1,
          skill_id: 2,
          proficiency: 'Master',
        },
        {
          user_id: 2,
          skill_id: 2,
          proficiency: 'Beginner',
        },
      ])

    const users = await User.query()
      .whereHas(
        'skills',
        (query) => {
          query.where('skill_user.proficiency', 'Master')
        },
        '>',
        1
      )
      .orderBy('id', 'asc')

    assert.lengthOf(users, 0)
  })
})

if (process.env.DB !== 'mysql_legacy') {
  test.group('Model | ManyToMany | Group Limit', (group) => {
    group.setup(async () => {
      await setup()
    })

    group.teardown(async () => {
      await cleanup()
    })

    group.each.teardown(async () => {
      await resetTables()
    })

    test('apply group limit', async ({ fs, assert }) => {
      const app = new AppFactory().create(fs.baseUrl, () => {})
      await app.init()
      const db = getDb()
      const adapter = ormAdapter(db)
      const BaseModel = getBaseModel(adapter)

      class Skill extends BaseModel {
        @column({ isPrimary: true })
        declare id: number

        @column()
        declare name: string
      }

      class User extends BaseModel {
        @column({ isPrimary: true })
        declare id: number

        @manyToMany(() => Skill)
        declare skills: ManyToMany<typeof Skill>
      }

      await db
        .insertQuery()
        .table('users')
        .insert([{ username: 'virk' }, { username: 'nikk' }])

      await db
        .insertQuery()
        .table('skills')
        .insert([
          { name: 'Programming' },
          { name: 'Dancing' },
          { name: 'Designing' },
          { name: 'Cooking' },
          { name: 'Singing' },
        ])

      const skillIds = [1, 2, 3, 4, 5]

      /**
       * User 1 skills
       */
      await db
        .insertQuery()
        .table('skill_user')
        .insert(
          skillIds.map((id) => {
            return { user_id: 1, skill_id: id }
          })
        )

      /**
       * User 2 skills
       */
      await db
        .insertQuery()
        .table('skill_user')
        .insert(
          skillIds.map((id) => {
            return { user_id: 2, skill_id: id }
          })
        )

      const users = await User.query().preload('skills', (query) => query.groupLimit(2))

      assert.lengthOf(users, 2)
      assert.lengthOf(users[0].skills, 2)
      assert.equal(users[0].skills[0].name, 'Singing')
      assert.equal(users[0].skills[0].$extras.pivot_user_id, 1)
      assert.equal(users[0].skills[0].$extras.pivot_skill_id, 5)
      assert.equal(users[0].skills[1].name, 'Cooking')
      assert.equal(users[0].skills[1].$extras.pivot_user_id, 1)
      assert.equal(users[0].skills[1].$extras.pivot_skill_id, 4)

      assert.equal(users[1].skills[0].name, 'Singing')
      assert.equal(users[1].skills[0].$extras.pivot_user_id, 2)
      assert.equal(users[1].skills[0].$extras.pivot_skill_id, 5)
      assert.equal(users[1].skills[1].name, 'Cooking')
      assert.equal(users[1].skills[1].$extras.pivot_user_id, 2)
      assert.equal(users[1].skills[1].$extras.pivot_skill_id, 4)
    })

    test('apply group limit with extra constraints', async ({ fs, assert }) => {
      const app = new AppFactory().create(fs.baseUrl, () => {})
      await app.init()
      const db = getDb()
      const adapter = ormAdapter(db)
      const BaseModel = getBaseModel(adapter)

      class Skill extends BaseModel {
        @column({ isPrimary: true })
        declare id: number

        @column()
        declare name: string
      }

      class User extends BaseModel {
        @column({ isPrimary: true })
        declare id: number

        @manyToMany(() => Skill)
        declare skills: ManyToMany<typeof Skill>
      }

      await db
        .insertQuery()
        .table('users')
        .insert([{ username: 'virk' }, { username: 'nikk' }])

      await db
        .insertQuery()
        .table('skills')
        .insert([
          { name: 'Programming' },
          { name: 'Dancing' },
          { name: 'Designing' },
          { name: 'Cooking' },
          { name: 'Singing' },
        ])

      /**
       * User 1 skills
       */
      await db
        .insertQuery()
        .table('skill_user')
        .insert([
          {
            user_id: 1,
            skill_id: 1,
            proficiency: 'Master',
          },
          {
            user_id: 1,
            skill_id: 2,
            proficiency: 'Beginner',
          },
          {
            user_id: 1,
            skill_id: 3,
            proficiency: 'Master',
          },
          {
            user_id: 1,
            skill_id: 4,
            proficiency: 'Beginner',
          },
          {
            user_id: 1,
            skill_id: 5,
            proficiency: 'Noob',
          },
        ])

      /**
       * User 2 skills
       */
      await db
        .insertQuery()
        .table('skill_user')
        .insert([
          {
            user_id: 2,
            skill_id: 1,
            proficiency: 'Beginner',
          },
          {
            user_id: 2,
            skill_id: 2,
            proficiency: 'Beginner',
          },
          {
            user_id: 2,
            skill_id: 3,
            proficiency: 'Master',
          },
          {
            user_id: 2,
            skill_id: 4,
            proficiency: 'Beginner',
          },
          {
            user_id: 2,
            skill_id: 5,
            proficiency: 'Master',
          },
        ])

      const users = await User.query().preload('skills', (query) => {
        query.groupLimit(2).wherePivot('proficiency', 'Master')
      })

      assert.lengthOf(users, 2)
      assert.lengthOf(users[0].skills, 2)
      assert.equal(users[0].skills[0].name, 'Designing')
      assert.equal(users[0].skills[0].$extras.pivot_user_id, 1)
      assert.equal(users[0].skills[0].$extras.pivot_skill_id, 3)
      assert.equal(users[0].skills[1].name, 'Programming')
      assert.equal(users[0].skills[1].$extras.pivot_user_id, 1)
      assert.equal(users[0].skills[1].$extras.pivot_skill_id, 1)

      assert.equal(users[1].skills[0].name, 'Singing')
      assert.equal(users[1].skills[0].$extras.pivot_user_id, 2)
      assert.equal(users[1].skills[0].$extras.pivot_skill_id, 5)
      assert.equal(users[1].skills[1].name, 'Designing')
      assert.equal(users[1].skills[1].$extras.pivot_user_id, 2)
      assert.equal(users[1].skills[1].$extras.pivot_skill_id, 3)
    })

    test('apply group limit and select custom columns', async ({ fs, assert }) => {
      const app = new AppFactory().create(fs.baseUrl, () => {})
      await app.init()
      const db = getDb()
      const adapter = ormAdapter(db)
      const BaseModel = getBaseModel(adapter)

      class Skill extends BaseModel {
        @column({ isPrimary: true })
        declare id: number

        @column()
        declare name: string
      }

      class User extends BaseModel {
        @column({ isPrimary: true })
        declare id: number

        @manyToMany(() => Skill)
        declare skills: ManyToMany<typeof Skill>
      }

      await db
        .insertQuery()
        .table('users')
        .insert([{ username: 'virk' }, { username: 'nikk' }])

      await db
        .insertQuery()
        .table('skills')
        .insert([
          { name: 'Programming' },
          { name: 'Dancing' },
          { name: 'Designing' },
          { name: 'Cooking' },
          { name: 'Singing' },
        ])

      /**
       * User 1 skills
       */
      await db
        .insertQuery()
        .table('skill_user')
        .insert([
          {
            user_id: 1,
            skill_id: 1,
            proficiency: 'Master',
          },
          {
            user_id: 1,
            skill_id: 2,
            proficiency: 'Beginner',
          },
          {
            user_id: 1,
            skill_id: 3,
            proficiency: 'Master',
          },
          {
            user_id: 1,
            skill_id: 4,
            proficiency: 'Beginner',
          },
          {
            user_id: 1,
            skill_id: 5,
            proficiency: 'Noob',
          },
        ])

      /**
       * User 2 skills
       */
      await db
        .insertQuery()
        .table('skill_user')
        .insert([
          {
            user_id: 2,
            skill_id: 1,
            proficiency: 'Beginner',
          },
          {
            user_id: 2,
            skill_id: 2,
            proficiency: 'Beginner',
          },
          {
            user_id: 2,
            skill_id: 3,
            proficiency: 'Master',
          },
          {
            user_id: 2,
            skill_id: 4,
            proficiency: 'Beginner',
          },
          {
            user_id: 2,
            skill_id: 5,
            proficiency: 'Master',
          },
        ])

      const users = await User.query().preload('skills', (query) => {
        query
          .groupLimit(2)
          .wherePivot('proficiency', 'Master')
          .select('name')
          .pivotColumns(['proficiency'])
      })

      assert.lengthOf(users, 2)
      assert.lengthOf(users[0].skills, 2)
      assert.equal(users[0].skills[0].name, 'Designing')
      assert.equal(users[0].skills[0].$extras.pivot_user_id, 1)
      assert.equal(users[0].skills[0].$extras.pivot_skill_id, 3)
      assert.equal(users[0].skills[0].$extras.pivot_proficiency, 'Master')
      assert.equal(users[0].skills[1].name, 'Programming')
      assert.equal(users[0].skills[1].$extras.pivot_user_id, 1)
      assert.equal(users[0].skills[1].$extras.pivot_skill_id, 1)
      assert.equal(users[0].skills[1].$extras.pivot_proficiency, 'Master')

      assert.equal(users[1].skills[0].name, 'Singing')
      assert.equal(users[1].skills[0].$extras.pivot_user_id, 2)
      assert.equal(users[1].skills[0].$extras.pivot_skill_id, 5)
      assert.equal(users[1].skills[0].$extras.pivot_proficiency, 'Master')
      assert.equal(users[1].skills[1].name, 'Designing')
      assert.equal(users[1].skills[1].$extras.pivot_user_id, 2)
      assert.equal(users[1].skills[1].$extras.pivot_skill_id, 3)
      assert.equal(users[1].skills[1].$extras.pivot_proficiency, 'Master')
    })

    test('define custom order by clause', async ({ fs, assert }) => {
      const app = new AppFactory().create(fs.baseUrl, () => {})
      await app.init()
      const db = getDb()
      const adapter = ormAdapter(db)
      const BaseModel = getBaseModel(adapter)

      class Skill extends BaseModel {
        @column({ isPrimary: true })
        declare id: number

        @column()
        declare name: string
      }

      class User extends BaseModel {
        @column({ isPrimary: true })
        declare id: number

        @manyToMany(() => Skill)
        declare skills: ManyToMany<typeof Skill>
      }

      await db
        .insertQuery()
        .table('users')
        .insert([{ username: 'virk' }, { username: 'nikk' }])

      await db
        .insertQuery()
        .table('skills')
        .insert([
          { name: 'Programming' },
          { name: 'Dancing' },
          { name: 'Designing' },
          { name: 'Cooking' },
          { name: 'Singing' },
        ])

      /**
       * User 1 skills
       */
      await db
        .insertQuery()
        .table('skill_user')
        .insert([
          {
            user_id: 1,
            skill_id: 1,
            proficiency: 'Master',
          },
          {
            user_id: 1,
            skill_id: 2,
            proficiency: 'Beginner',
          },
          {
            user_id: 1,
            skill_id: 3,
            proficiency: 'Master',
          },
          {
            user_id: 1,
            skill_id: 4,
            proficiency: 'Beginner',
          },
          {
            user_id: 1,
            skill_id: 5,
            proficiency: 'Noob',
          },
        ])

      /**
       * User 2 skills
       */
      await db
        .insertQuery()
        .table('skill_user')
        .insert([
          {
            user_id: 2,
            skill_id: 1,
            proficiency: 'Beginner',
          },
          {
            user_id: 2,
            skill_id: 2,
            proficiency: 'Beginner',
          },
          {
            user_id: 2,
            skill_id: 3,
            proficiency: 'Master',
          },
          {
            user_id: 2,
            skill_id: 4,
            proficiency: 'Beginner',
          },
          {
            user_id: 2,
            skill_id: 5,
            proficiency: 'Master',
          },
        ])

      const users = await User.query().preload('skills', (query) => {
        query
          .groupLimit(2)
          .wherePivot('proficiency', 'Master')
          .select('name')
          .pivotColumns(['proficiency'])
          .groupOrderBy('skills.name', 'asc')
      })

      assert.lengthOf(users, 2)
      assert.lengthOf(users[0].skills, 2)
      assert.equal(users[0].skills[0].name, 'Designing')
      assert.equal(users[0].skills[0].$extras.pivot_user_id, 1)
      assert.equal(users[0].skills[0].$extras.pivot_skill_id, 3)
      assert.equal(users[0].skills[0].$extras.pivot_proficiency, 'Master')
      assert.equal(users[0].skills[1].name, 'Programming')
      assert.equal(users[0].skills[1].$extras.pivot_user_id, 1)
      assert.equal(users[0].skills[1].$extras.pivot_skill_id, 1)
      assert.equal(users[0].skills[1].$extras.pivot_proficiency, 'Master')

      assert.equal(users[1].skills[0].name, 'Designing')
      assert.equal(users[1].skills[0].$extras.pivot_user_id, 2)
      assert.equal(users[1].skills[0].$extras.pivot_skill_id, 3)
      assert.equal(users[1].skills[0].$extras.pivot_proficiency, 'Master')
      assert.equal(users[1].skills[1].name, 'Singing')
      assert.equal(users[1].skills[1].$extras.pivot_user_id, 2)
      assert.equal(users[1].skills[1].$extras.pivot_skill_id, 5)
      assert.equal(users[1].skills[1].$extras.pivot_proficiency, 'Master')
    })

    test('apply standard limit when not eagerloading', async ({ fs, assert }) => {
      const app = new AppFactory().create(fs.baseUrl, () => {})
      await app.init()
      const db = getDb()
      const adapter = ormAdapter(db)
      const BaseModel = getBaseModel(adapter)

      class Skill extends BaseModel {
        @column({ isPrimary: true })
        declare id: number

        @column()
        declare name: string
      }

      class User extends BaseModel {
        @column({ isPrimary: true })
        declare id: number

        @manyToMany(() => Skill)
        declare skills: ManyToMany<typeof Skill>
      }

      await db
        .insertQuery()
        .table('users')
        .insert([{ username: 'virk' }, { username: 'nikk' }])

      await db
        .insertQuery()
        .table('skills')
        .insert([
          { name: 'Programming' },
          { name: 'Dancing' },
          { name: 'Designing' },
          { name: 'Cooking' },
          { name: 'Singing' },
        ])

      const skillIds = [1, 2, 3, 4, 5]

      /**
       * User 1 skills
       */
      await db
        .insertQuery()
        .table('skill_user')
        .insert(
          skillIds.map((id) => {
            return { user_id: 1, skill_id: id }
          })
        )

      const user = await User.query().firstOrFail()
      const { sql, bindings } = user.related('skills').query().groupLimit(2).toSQL()
      const { sql: knexSql, bindings: knexBindings } = db
        .query()
        .from('skills')
        .select(
          'skills.*',
          'skill_user.user_id as pivot_user_id',
          'skill_user.skill_id as pivot_skill_id'
        )
        .innerJoin('skill_user', 'skills.id', 'skill_user.skill_id')
        .where('skill_user.user_id', 1)
        .limit(2)
        .toSQL()

      assert.equal(sql, knexSql)
      assert.deepEqual(bindings, knexBindings)
    })

    test('apply standard order by when not eagerloading', async ({ fs, assert }) => {
      const app = new AppFactory().create(fs.baseUrl, () => {})
      await app.init()
      const db = getDb()
      const adapter = ormAdapter(db)
      const BaseModel = getBaseModel(adapter)

      class Skill extends BaseModel {
        @column({ isPrimary: true })
        declare id: number

        @column()
        declare name: string
      }

      class User extends BaseModel {
        @column({ isPrimary: true })
        declare id: number

        @manyToMany(() => Skill)
        declare skills: ManyToMany<typeof Skill>
      }

      await db
        .insertQuery()
        .table('users')
        .insert([{ username: 'virk' }, { username: 'nikk' }])

      await db
        .insertQuery()
        .table('skills')
        .insert([
          { name: 'Programming' },
          { name: 'Dancing' },
          { name: 'Designing' },
          { name: 'Cooking' },
          { name: 'Singing' },
        ])

      const skillIds = [1, 2, 3, 4, 5]

      /**
       * User 1 skills
       */
      await db
        .insertQuery()
        .table('skill_user')
        .insert(
          skillIds.map((id) => {
            return { user_id: 1, skill_id: id }
          })
        )

      const user = await User.query().firstOrFail()
      const { sql, bindings } = user
        .related('skills')
        .query()
        .groupLimit(2)
        .groupOrderBy('skill_user.id', 'desc')
        .toSQL()

      const { sql: knexSql, bindings: knexBindings } = db
        .query()
        .from('skills')
        .select(
          'skills.*',
          'skill_user.user_id as pivot_user_id',
          'skill_user.skill_id as pivot_skill_id'
        )
        .innerJoin('skill_user', 'skills.id', 'skill_user.skill_id')
        .where('skill_user.user_id', 1)
        .limit(2)
        .orderBy('skill_user.id', 'desc')
        .toSQL()

      assert.equal(sql, knexSql)
      assert.deepEqual(bindings, knexBindings)
    })
  })
}

test.group('Model | ManyToMany | wherePivot', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  test('add where clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query.wherePivot('username', 'virk').toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .where('skill_user.username', 'virk')
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add where wrapped clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .where((builder) => builder.wherePivot('username', 'virk'))
      ['toSQL']()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .where((builder) => builder.where('skill_user.username', 'virk'))
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add where clause with operator', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query.wherePivot('age', '>', 22).toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .where('skill_user.age', '>', 22)
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add where clause as a raw query', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .wherePivot('age', '>', db.rawQuery('select min_age from ages limit 1;'))
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .where(
        'skill_user.age',
        '>',
        db.connection().getWriteClient().raw('select min_age from ages limit 1;')
      )
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add orWhere clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query.wherePivot('age', '>', 22).orWherePivot('age', 18).toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .where('skill_user.age', '>', 22)
      .orWhere('skill_user.age', 18)
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add orWhere wrapped clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .wherePivot('age', '>', 22)
      .orWhere((builder) => {
        builder.wherePivot('age', 18)
      })
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .where('skill_user.age', '>', 22)
      .orWhere((builder) => {
        builder.where('skill_user.age', 18)
      })
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })
})

test.group('Model | ManyToMany | whereNotPivot', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  test('add where no clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true
    const { sql, bindings } = query.whereNotPivot('username', 'virk').toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNot('skill_user.username', 'virk')
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add where not clause with operator', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query.whereNotPivot('age', '>', 22).toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNot('skill_user.age', '>', 22)
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add where not clause as a raw query', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereNotPivot('age', '>', db.rawQuery('select min_age from ages limit 1;'))
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNot(
        'skill_user.age',
        '>',
        db.connection().getWriteClient().raw('select min_age from ages limit 1;')
      )
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add orWhereNot clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query.whereNotPivot('age', '>', 22).orWhereNotPivot('age', 18).toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNot('skill_user.age', '>', 22)
      .orWhereNot('skill_user.age', 18)
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })
})

test.group('Model | ManyToMany | whereInPivot', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  test('add whereIn clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query.whereInPivot('username', ['virk', 'nikk']).toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereIn('skill_user.username', ['virk', 'nikk'])
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add whereIn as a query callback', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereInPivot('username', (builder) => {
        builder.from('accounts')
      })
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereIn('skill_user.username', (builder) => {
        builder.from('accounts')
      })
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add whereIn as a subquery', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereInPivot('username', db.query().select('id').from('accounts'))
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereIn(
        'skill_user.username',
        db.connection().getWriteClient().select('id').from('accounts')
      )
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add whereIn as a rawquery', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    const ref = db.connection().getWriteClient().ref.bind(db.connection().getWriteClient())

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereInPivot('username', [db.rawQuery(`select ${ref('id')} from ${ref('accounts')}`)])
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereIn('skill_user.username', [
        db
          .connection()
          .getWriteClient()
          .raw(`select ${ref('id')} from ${ref('accounts')}`),
      ])
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add whereIn as a subquery with array of keys', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereInPivot(['username', 'email'], db.query().select('username', 'email').from('accounts'))
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereIn(
        ['skill_user.username', 'skill_user.email'],
        db.connection().getWriteClient().select('username', 'email').from('accounts')
      )
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add whereIn as a 2d array', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query.whereInPivot(['username', 'email'], [['foo', 'bar']]).toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereIn(['skill_user.username', 'skill_user.email'], [['foo', 'bar']])
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add orWhereIn clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereInPivot('username', ['virk', 'nikk'])
      .orWhereInPivot('username', ['foo'])
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereIn('skill_user.username', ['virk', 'nikk'])
      .orWhereIn('skill_user.username', ['foo'])
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add orWhereIn as a query callback', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereInPivot('username', (builder) => {
        builder.from('accounts')
      })
      .orWhereInPivot('username', (builder) => {
        builder.from('employees')
      })
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereIn('skill_user.username', (builder) => {
        builder.from('accounts')
      })
      .orWhereIn('skill_user.username', (builder) => {
        builder.from('employees')
      })
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })
})

test.group('Model | ManyToMany | whereNotInPivot', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  test('add whereNotIn clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query.whereNotInPivot('username', ['virk', 'nikk']).toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNotIn('skill_user.username', ['virk', 'nikk'])
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add whereNotIn as a query callback', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereNotInPivot('username', (builder) => {
        builder.from('accounts')
      })
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNotIn('skill_user.username', (builder) => {
        builder.from('accounts')
      })
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add whereNotIn as a sub query', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereNotInPivot('username', db.query().select('username').from('accounts'))
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNotIn(
        'skill_user.username',
        db.connection().getWriteClient().select('username').from('accounts')
      )
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add whereNotIn as a 2d array', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query.whereNotInPivot(['username', 'email'], [['foo', 'bar']]).toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNotIn(['skill_user.username', 'skill_user.email'], [['foo', 'bar']])
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add orWhereNotIn clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereNotInPivot('username', ['virk', 'nikk'])
      .orWhereNotInPivot('username', ['foo'])
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNotIn('skill_user.username', ['virk', 'nikk'])
      .orWhereNotIn('skill_user.username', ['foo'])
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add orWhereNotIn as a subquery', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereNotInPivot('username', (builder) => {
        builder.from('accounts')
      })
      .orWhereNotInPivot('username', (builder) => {
        builder.from('employees')
      })
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNotIn('skill_user.username', (builder) => {
        builder.from('accounts')
      })
      .orWhereNotIn('skill_user.username', (builder) => {
        builder.from('employees')
      })
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })
})

test.group('Model | ManyToMany | whereNullPivot', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  test('add where null clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query.whereNullPivot('deleted_at').toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNull('skill_user.deleted_at')
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add where null wrapped clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .where((builder) => builder.whereNullPivot('deleted_at'))
      ['toSQL']()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .where((builder) => builder.whereNull('skill_user.deleted_at'))
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add orWhere null clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereNullPivot('deleted_at')
      .orWhereNullPivot('updated_at')
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNull('skill_user.deleted_at')
      .orWhereNull('skill_user.updated_at')
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add orWhere null wrapped clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereNullPivot('deleted_at')
      .orWhere((builder) => {
        builder.whereNullPivot('updated_at')
      })
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNull('skill_user.deleted_at')
      .orWhere((builder) => {
        builder.whereNull('skill_user.updated_at')
      })
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })
})

test.group('Model | ManyToMany | whereNotNullPivot', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  test('add where not null clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query.whereNotNullPivot('deleted_at').toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNotNull('skill_user.deleted_at')
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add where not null wrapped clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .where((builder) => builder.whereNotNullPivot('deleted_at'))
      ['toSQL']()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .where((builder) => builder.whereNotNull('skill_user.deleted_at'))
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add orWhere not null clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereNotNullPivot('deleted_at')
      .orWhereNotNullPivot('updated_at')
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNotNull('skill_user.deleted_at')
      .orWhereNotNull('skill_user.updated_at')
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })

  test('add orWhere not null wrapped clause', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    const query = user!.related('skills').query()

    ;(query as any)['appliedConstraints'] = true

    const { sql, bindings } = query
      .whereNotNullPivot('deleted_at')
      .orWhere((builder) => {
        builder.whereNotNullPivot('updated_at')
      })
      .toSQL()

    const { sql: knexSql, bindings: knexBindings } = db
      .connection()
      .getWriteClient()
      .from('skills')
      .whereNotNull('skill_user.deleted_at')
      .orWhere((builder) => {
        builder.whereNotNull('skill_user.updated_at')
      })
      .toSQL()

    assert.equal(sql, knexSql)
    assert.deepEqual(bindings, knexBindings)
  })
})

test.group('Model | ManyToMany | save', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('save related instance', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    await user.related('skills').save(skill)

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })

  test('save related instance with pivot attributes', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    await user.related('skills').save(skill, true, {
      proficiency: 'Master',
    })

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.equal(skillUsers[0].proficiency, 'Master')
    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })

  test('do not attach duplicates when save is called more than once', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    await user.related('skills').save(skill)
    await user.related('skills').save(skill)

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })

  test('perform update with different pivot attributes', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    await user.related('skills').save(skill, true, {
      proficiency: 'Master',
    })
    await user.related('skills').save(skill, true, {
      proficiency: 'Beginner',
    })

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.equal(skillUsers[0].proficiency, 'Beginner')

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })

  test('attach duplicates when save is called more than once with with checkExisting = false', async ({
    assert,
    fs,
  }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    await user.related('skills').save(skill)
    await user.related('skills').save(skill, false)

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 2)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)

    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, skill.id)

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })

  test('attach duplicates with different pivot attributes and with checkExisting = false', async ({
    assert,
    fs,
  }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    await user.related('skills').save(skill, true, {
      proficiency: 'Master',
    })
    await user.related('skills').save(skill, false, {
      proficiency: 'Beginner',
    })

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user').orderBy('id', 'desc')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 2)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.equal(skillUsers[0].proficiency, 'Beginner')

    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, skill.id)
    assert.equal(skillUsers[1].proficiency, 'Master')

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })

  test('attach when related pivot entry exists but for a different parent @sanityCheck', async ({
    assert,
    fs,
  }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const user1 = new User()
    user1.username = 'nikk'
    await user1.save()

    const skill = new Skill()
    skill.name = 'Programming'

    await user.related('skills').save(skill)
    await user1.related('skills').save(skill)

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 2)
    assert.equal(totalSkills[0].total, 1)

    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)

    assert.equal(skillUsers[1].user_id, user1.id)
    assert.equal(skillUsers[1].skill_id, skill.id)

    assert.isUndefined(user.$trx)
    assert.isUndefined(user1.$trx)
    assert.isUndefined(skill.$trx)
  })

  test('save related instance with timestamps', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill, {
        pivotTimestamps: true,
      })
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    await user.related('skills').save(skill)

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.isNotNull(skillUsers[0].created_at)
    assert.isNotNull(skillUsers[0].updated_at)
    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })

  test('do not set created_at on update', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill, {
        pivotTimestamps: true,
      })
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    await user.related('skills').save(skill)

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    await sleep(1000)
    await user.related('skills').save(skill, true, {
      proficiency: 'Master',
    })

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.isNotNull(skillUsers[0].created_at)
    assert.isNotNull(skillUsers[0].updated_at)
    assert.notEqual(skillUsers[0].created_at, skillUsers[0].updated_at)
    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })

  test('do not set updated_at when disabled', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill, {
        pivotTimestamps: {
          createdAt: true,
          updatedAt: false,
        },
      })
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    await user.related('skills').save(skill)

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.isNotNull(skillUsers[0].created_at)
    assert.isNull(skillUsers[0].updated_at)
    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })

  test('do not set created_at when disabled', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill, {
        pivotTimestamps: {
          createdAt: false,
          updatedAt: true,
        },
      })
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    await user.related('skills').save(skill)

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.isNull(skillUsers[0].created_at)
    assert.isNotNull(skillUsers[0].updated_at)
    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })

  test('do not set timestamps when disabled', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    await user.related('skills').save(skill)

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.isNull(skillUsers[0].created_at)
    assert.isNull(skillUsers[0].updated_at)
    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })
})

test.group('Model | ManyToMany | saveMany', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('save many of related instance', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    const skill1 = new Skill()
    skill1.name = 'Cooking'

    await user.related('skills').saveMany([skill, skill1])

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 2)

    assert.lengthOf(skillUsers, 2)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, skill1.id)

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
    assert.isUndefined(skill1.$trx)
  })

  test('save many of related instance with pivot attributes', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    const skill1 = new Skill()
    skill1.name = 'Cooking'

    await user.related('skills').saveMany([skill, skill1], true, [
      {
        proficiency: 'Master',
      },
      {
        proficiency: 'Beginner',
      },
    ])

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 2)

    assert.lengthOf(skillUsers, 2)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.equal(skillUsers[0].proficiency, 'Master')

    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, skill1.id)
    assert.equal(skillUsers[1].proficiency, 'Beginner')

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
    assert.isUndefined(skill1.$trx)
  })

  test('allow pivot rows without custom pivot attributes', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    const skill1 = new Skill()
    skill1.name = 'Cooking'

    await user.related('skills').saveMany([skill, skill1], true, [
      undefined,
      {
        proficiency: 'Beginner',
      },
    ])

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 2)

    assert.lengthOf(skillUsers, 2)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.isNull(skillUsers[0].proficiency)

    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, skill1.id)
    assert.equal(skillUsers[1].proficiency, 'Beginner')

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
    assert.isUndefined(skill1.$trx)
  })

  test('do not attach duplicates when saveMany is called more than once', async ({
    fs,
    assert,
  }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    const skill1 = new Skill()
    skill1.name = 'Cooking'

    await user.related('skills').saveMany([skill, skill1])
    await user.related('skills').saveMany([skill, skill1])

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 2)

    assert.lengthOf(skillUsers, 2)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, skill1.id)

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
    assert.isUndefined(skill1.$trx)
  })

  test('update pivot row when saveMany is called more than once', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    const skill1 = new Skill()
    skill1.name = 'Cooking'

    await user.related('skills').saveMany([skill, skill1], true, [
      {
        proficiency: 'Master',
      },
      {
        proficiency: 'Beginner',
      },
    ])
    await user.related('skills').saveMany([skill, skill1], true, [
      {
        proficiency: 'Master',
      },
      {
        proficiency: 'Master',
      },
    ])

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 2)

    assert.lengthOf(skillUsers, 2)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.equal(skillUsers[0].proficiency, 'Master')

    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, skill1.id)
    assert.equal(skillUsers[1].proficiency, 'Master')

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
    assert.isUndefined(skill1.$trx)
  })

  test('attach duplicates when saveMany is called more than once with checkExisting = false', async ({
    assert,
    fs,
  }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    const skill1 = new Skill()
    skill1.name = 'Cooking'

    await user.related('skills').saveMany([skill, skill1])
    await user.related('skills').saveMany([skill, skill1], false)

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 2)

    assert.lengthOf(skillUsers, 4)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, skill1.id)

    assert.equal(skillUsers[2].user_id, user.id)
    assert.equal(skillUsers[2].skill_id, skill.id)
    assert.equal(skillUsers[3].user_id, user.id)
    assert.equal(skillUsers[3].skill_id, skill1.id)

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
    assert.isUndefined(skill1.$trx)
  })

  test('attach when related pivot entry exists but for a different parent @sanityCheck', async ({
    assert,
    fs,
  }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const user1 = new User()
    user1.username = 'nikk'

    const skill = new Skill()
    skill.name = 'Programming'

    const skill1 = new Skill()
    skill1.name = 'Cooking'

    await user.related('skills').saveMany([skill, skill1])
    await user1.related('skills').saveMany([skill, skill1])

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)
    assert.isTrue(user1.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 2)
    assert.equal(totalPosts[0].total, 2)

    assert.lengthOf(skillUsers, 4)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, skill1.id)

    assert.equal(skillUsers[2].user_id, user1.id)
    assert.equal(skillUsers[2].skill_id, skill.id)
    assert.equal(skillUsers[3].user_id, user1.id)
    assert.equal(skillUsers[3].skill_id, skill1.id)

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
    assert.isUndefined(skill1.$trx)
  })

  test('wrap saveMany inside a custom transaction', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const trx = await db.transaction()

    const user = new User()
    user.username = 'virk'
    user.$trx = trx
    await user.save()

    const user1 = new User()
    user1.$trx = trx
    user1.username = 'nikk'

    const skill = new Skill()
    skill.name = 'Programming'

    const skill1 = new Skill()
    skill1.name = 'Cooking'

    await user.related('skills').saveMany([skill, skill1])
    await user1.related('skills').saveMany([skill, skill1])

    assert.isFalse(user.$trx.isCompleted)
    assert.isFalse(user1.$trx.isCompleted)

    await trx.rollback()

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 0)
    assert.equal(totalPosts[0].total, 0)

    assert.lengthOf(skillUsers, 0)
  })
})

test.group('Model | ManyToMany | create', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('create related instance', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = await user.related('skills').create({ name: 'Programming' })

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })

  test('create related instance with pivot attributes', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = await user.related('skills').create(
      { name: 'Programming' },
      {
        proficiency: 'Master',
      }
    )

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.equal(skillUsers[0].proficiency, 'Master')
    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })

  test('wrap create inside a custom transaction', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const trx = await db.transaction()

    const user = new User()
    user.username = 'virk'
    user.$trx = trx
    await user.save()

    const skill = await user.related('skills').create({ name: 'Programming' })
    assert.isFalse(user.$trx.isCompleted)
    assert.isFalse(skill.$trx!.isCompleted)

    await trx.commit()

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalPosts[0].total, 1)

    assert.lengthOf(skillUsers, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
  })
})

test.group('Model | ManyToMany | createMany', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('create many of related instance', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const [skill, skill1] = await user
      .related('skills')
      .createMany([{ name: 'Programming' }, { name: 'Cooking' }])

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)
    assert.isTrue(skill1.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 2)

    assert.lengthOf(skillUsers, 2)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)

    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, skill1.id)

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
    assert.isUndefined(skill1.$trx)
  })

  test('create many of related instance with pivot attributes', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const [skill, skill1] = await user
      .related('skills')
      .createMany(
        [{ name: 'Programming' }, { name: 'Cooking' }],
        [{ proficiency: 'Master' }, { proficiency: 'Beginner' }]
      )

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)
    assert.isTrue(skill1.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 2)

    assert.lengthOf(skillUsers, 2)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.equal(skillUsers[0].proficiency, 'Master')

    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, skill1.id)
    assert.equal(skillUsers[1].proficiency, 'Beginner')

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
    assert.isUndefined(skill1.$trx)
  })

  test('allow pivot entries without custom attributes', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const [skill, skill1] = await user
      .related('skills')
      .createMany(
        [{ name: 'Programming' }, { name: 'Cooking' }],
        [undefined, { proficiency: 'Beginner' }]
      )

    assert.isTrue(user.$isPersisted)
    assert.isTrue(skill.$isPersisted)
    assert.isTrue(skill1.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 2)

    assert.lengthOf(skillUsers, 2)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, skill.id)
    assert.isNull(skillUsers[0].proficiency)

    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, skill1.id)
    assert.equal(skillUsers[1].proficiency, 'Beginner')

    assert.isUndefined(user.$trx)
    assert.isUndefined(skill.$trx)
    assert.isUndefined(skill1.$trx)
  })

  test('wrap create many inside a custom transaction', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const trx = await db.transaction()

    const user = new User()
    user.username = 'virk'
    user.$trx = trx
    await user.save()

    const [skill, skill1] = await user
      .related('skills')
      .createMany([{ name: 'Programming' }, { name: 'Cooking' }])

    assert.isFalse(user.$trx.isCompleted)
    assert.isFalse(skill.$trx!.isCompleted)
    assert.isFalse(skill1.$trx!.isCompleted)

    await trx.rollback()

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalPosts = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 0)
    assert.equal(totalPosts[0].total, 0)
    assert.lengthOf(skillUsers, 0)
  })
})

test.group('Model | ManyToMany | attach', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('attach one or more ids to the pivot table', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    await user.related('skills').attach([1, 2])

    assert.isTrue(user.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 0)

    assert.lengthOf(skillUsers, 2)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, 1)

    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, 2)
  })

  test('attach with extra attributes', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    await user.related('skills').attach({
      1: {
        proficiency: 'Beginner',
      },
      2: {
        proficiency: 'Master',
      },
    })

    assert.isTrue(user.$isPersisted)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 0)

    assert.lengthOf(skillUsers, 2)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, 1)
    assert.equal(skillUsers[0].proficiency, 'Beginner')

    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, 2)
    assert.equal(skillUsers[1].proficiency, 'Master')
  })
})

test.group('Model | ManyToMany | detach', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('detach one or more ids from the pivot table', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    await db
      .insertQuery()
      .table('skill_user')
      .multiInsert([
        {
          user_id: user.id,
          skill_id: 1,
          proficiency: 'Beginner',
        },
        {
          user_id: user.id,
          skill_id: 2,
          proficiency: 'Beginner',
        },
      ])

    await user.related('skills').detach([1])

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 0)

    assert.lengthOf(skillUsers, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, 2)
  })

  test('scope detach self to @sanityCheck', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    await db
      .insertQuery()
      .table('skill_user')
      .multiInsert([
        {
          user_id: user.id,
          skill_id: 1,
          proficiency: 'Beginner',
        },
        {
          user_id: 2,
          skill_id: 2,
          proficiency: 'Beginner',
        },
      ])

    await user.related('skills').detach([2])

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 0)

    assert.lengthOf(skillUsers, 2)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, 1)

    assert.equal(skillUsers[1].user_id, 2)
    assert.equal(skillUsers[1].skill_id, 2)
  })
})

test.group('Model | ManyToMany | sync', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test("sync ids by dropping only the missing one's", async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    await db
      .insertQuery()
      .table('skill_user')
      .multiInsert([
        {
          user_id: user.id,
          skill_id: 1,
          proficiency: 'Beginner',
        },
        {
          user_id: user.id,
          skill_id: 2,
          proficiency: 'Master',
        },
        {
          user_id: 2,
          skill_id: 1,
          proficiency: 'Master',
        },
      ])

    await user.related('skills').sync([1])

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 0)
    assert.lengthOf(skillUsers, 2)

    assert.equal(skillUsers[0].id, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, 1)

    assert.equal(skillUsers[1].id, 3)
    assert.equal(skillUsers[1].user_id, 2)
    assert.equal(skillUsers[1].skill_id, 1)
  })

  test('keep duplicates of the id under sync', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    await db
      .insertQuery()
      .table('skill_user')
      .multiInsert([
        {
          user_id: user.id,
          skill_id: 1,
          proficiency: 'Beginner',
        },
        {
          user_id: user.id,
          skill_id: 2,
          proficiency: 'Master',
        },
        {
          user_id: user.id,
          skill_id: 1,
          proficiency: 'Master',
        },
      ])

    await user.related('skills').sync([1])

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 0)
    assert.lengthOf(skillUsers, 2)

    assert.equal(skillUsers[0].id, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, 1)

    assert.equal(skillUsers[1].id, 3)
    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, 1)
  })

  test('update pivot rows when additional properties are changed', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    await db
      .insertQuery()
      .table('skill_user')
      .multiInsert([
        {
          user_id: user.id,
          skill_id: 1,
          proficiency: 'Beginner',
        },
        {
          user_id: user.id,
          skill_id: 2,
          proficiency: 'Master',
        },
        {
          user_id: 2,
          skill_id: 1,
          proficiency: 'Master',
        },
      ])

    await user.related('skills').sync({
      1: {
        proficiency: 'Intermediate',
      },
    })

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user').orderBy('id', 'asc')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 0)
    assert.lengthOf(skillUsers, 2)

    assert.equal(skillUsers[0].id, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, 1)
    assert.equal(skillUsers[0].proficiency, 'Intermediate')

    assert.equal(skillUsers[1].id, 3)
    assert.equal(skillUsers[1].user_id, 2)
    assert.equal(skillUsers[1].skill_id, 1)
    assert.equal(skillUsers[1].proficiency, 'Master')
  })

  test('do not update pivot row when no extra properties are defined', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    await db
      .insertQuery()
      .table('skill_user')
      .multiInsert([
        {
          user_id: user.id,
          skill_id: 1,
          proficiency: 'Beginner',
        },
        {
          user_id: user.id,
          skill_id: 2,
          proficiency: 'Master',
        },
        {
          user_id: 2,
          skill_id: 1,
          proficiency: 'Master',
        },
      ])

    await user.related('skills').sync({ 1: {} })

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 0)
    assert.lengthOf(skillUsers, 2)

    assert.equal(skillUsers[0].id, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, 1)
    assert.equal(skillUsers[0].proficiency, 'Beginner')

    assert.equal(skillUsers[1].id, 3)
    assert.equal(skillUsers[1].user_id, 2)
    assert.equal(skillUsers[1].skill_id, 1)
    assert.equal(skillUsers[1].proficiency, 'Master')
  })

  test('do not remove rows when detach = false', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    await db
      .insertQuery()
      .table('skill_user')
      .multiInsert([
        {
          user_id: user.id,
          skill_id: 1,
          proficiency: 'Beginner',
        },
        {
          user_id: user.id,
          skill_id: 2,
          proficiency: 'Master',
        },
        {
          user_id: 2,
          skill_id: 1,
          proficiency: 'Master',
        },
      ])

    await user.related('skills').sync([1], false)

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 0)
    assert.lengthOf(skillUsers, 3)

    assert.equal(skillUsers[0].id, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, 1)
    assert.equal(skillUsers[0].proficiency, 'Beginner')

    assert.equal(skillUsers[1].id, 2)
    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, 2)
    assert.equal(skillUsers[1].proficiency, 'Master')

    assert.equal(skillUsers[2].id, 3)
    assert.equal(skillUsers[2].user_id, 2)
    assert.equal(skillUsers[2].skill_id, 1)
    assert.equal(skillUsers[2].proficiency, 'Master')
  })

  test('do not remove rows when nothing has changed', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    await db
      .insertQuery()
      .table('skill_user')
      .multiInsert([
        {
          user_id: user.id,
          skill_id: 1,
          proficiency: 'Beginner',
        },
        {
          user_id: user.id,
          skill_id: 2,
          proficiency: 'Master',
        },
        {
          user_id: 2,
          skill_id: 1,
          proficiency: 'Master',
        },
      ])

    await user.related('skills').sync([1, 2])

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 0)
    assert.lengthOf(skillUsers, 3)

    assert.equal(skillUsers[0].id, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, 1)
    assert.equal(skillUsers[0].proficiency, 'Beginner')

    assert.equal(skillUsers[1].id, 2)
    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, 2)
    assert.equal(skillUsers[1].proficiency, 'Master')

    assert.equal(skillUsers[2].id, 3)
    assert.equal(skillUsers[2].user_id, 2)
    assert.equal(skillUsers[2].skill_id, 1)
    assert.equal(skillUsers[2].proficiency, 'Master')
  })

  test('use custom transaction', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    await db
      .insertQuery()
      .table('skill_user')
      .multiInsert([
        {
          user_id: user.id,
          skill_id: 1,
          proficiency: 'Beginner',
        },
        {
          user_id: user.id,
          skill_id: 2,
          proficiency: 'Master',
        },
        {
          user_id: 2,
          skill_id: 1,
          proficiency: 'Master',
        },
      ])

    const trx = await db.transaction()
    await user.related('skills').sync(
      {
        1: {
          proficiency: 'Intermediate',
        },
        3: {
          proficiency: 'Intermediate',
        },
      },
      true,
      trx
    )

    await trx.rollback()

    const totalUsers = await db.query().from('users').count('*', 'total')
    const totalSkills = await db.query().from('skills').count('*', 'total')
    const skillUsers = await db.query().from('skill_user')

    assert.equal(totalUsers[0].total, 1)
    assert.equal(totalSkills[0].total, 0)
    assert.lengthOf(skillUsers, 3)

    assert.equal(skillUsers[0].id, 1)
    assert.equal(skillUsers[0].user_id, user.id)
    assert.equal(skillUsers[0].skill_id, 1)
    assert.equal(skillUsers[0].proficiency, 'Beginner')

    assert.equal(skillUsers[1].id, 2)
    assert.equal(skillUsers[1].user_id, user.id)
    assert.equal(skillUsers[1].skill_id, 2)
    assert.equal(skillUsers[1].proficiency, 'Master')

    assert.equal(skillUsers[2].id, 3)
    assert.equal(skillUsers[2].user_id, 2)
    assert.equal(skillUsers[2].skill_id, 1)
    assert.equal(skillUsers[2].proficiency, 'Master')
  })
})

test.group('Model | ManyToMany | pagination', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('paginate using related model query builder instance', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }, { name: 'Singing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
      ])

    const user = await User.find(1)
    const skills = await user!.related('skills').query().paginate(1, 1)

    skills.baseUrl('/skills')

    assert.lengthOf(skills.all(), 1)
    assert.instanceOf(skills.all()[0], Skill)
    assert.notProperty(skills.all()[0].$extras, 'total')
    assert.equal(skills.perPage, 1)
    assert.equal(skills.currentPage, 1)
    assert.equal(skills.lastPage, 2)
    assert.isTrue(skills.hasPages)
    assert.isTrue(skills.hasMorePages)
    assert.isFalse(skills.isEmpty)
    assert.equal(skills.total, 2)
    assert.isTrue(skills.hasTotal)
    assert.deepEqual(skills.getMeta(), {
      total: 2,
      perPage: 1,
      currentPage: 1,
      pageName: 'page',
      lastPage: 2,
      firstPage: 1,
      firstPageUrl: '/skills?page=1',
      lastPageUrl: '/skills?page=2',
      nextPageUrl: '/skills?page=2',
      previousPageUrl: null,
    })
  })

  test('paginate through distinct rows using related query builder', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }, { name: 'Singing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        { user_id: 1, skill_id: 1 },
        { user_id: 1, skill_id: 2 },
        { user_id: 1, skill_id: 2 },
      ])

    const user = await User.find(1)
    for (const selected of ['name', 'skills.*']) {
      const skills = await user!.related('skills').query().distinct(selected).paginate(1, 1)

      assert.lengthOf(skills.all(), 1)
      assert.equal(skills.total, 2)
      assert.equal(skills.lastPage, 2)
    }
  })

  test('disallow paginate during preload', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    assert.plan(1)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }, { name: 'Singing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
      ])

    try {
      await User.query().preload('skills', (query) => {
        query.paginate(1, 5)
      })
    } catch ({ message }: any) {
      assert.equal(message, 'Cannot paginate relationship "skills" during preload')
    }
  })
})

test.group('Model | ManyToMany | clone', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('clone related model query builder', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }, { name: 'Singing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
      ])

    const user = await User.find(1)
    const clonedQuery = user!.related('skills').query().clone()
    assert.instanceOf(clonedQuery, ManyToManyQueryBuilder)
  })
})

test.group('Model | ManyToMany | scopes', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('apply scopes during eagerload', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string

      static programmingOnly = scope((query) => {
        query.where('name', 'Programming')
      })
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }, { name: 'Singing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
      ])

    const user = await User.query()
      .preload('skills', (query) => {
        query.apply((scopes) => scopes.programmingOnly())
      })
      .firstOrFail()

    const userWithoutScopes = await User.query().preload('skills').firstOrFail()

    assert.lengthOf(user.skills, 1)
    assert.lengthOf(userWithoutScopes.skills, 2)
    assert.equal(user.skills[0].name, 'Programming')
  })

  test('apply scopes on related query', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string

      static programmingOnly = scope((query) => {
        query.where('name', 'Programming')
      })
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }, { name: 'Singing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
      ])

    const user = await User.findOrFail(1)
    const skills = await user
      .related('skills')
      .query()
      .apply((scopes) => scopes.programmingOnly())
    const skillsWithoutScope = await user.related('skills').query()

    assert.lengthOf(skills, 1)
    assert.lengthOf(skillsWithoutScope, 2)
    assert.equal(skills[0].name, 'Programming')
  })
})

test.group('Model | ManyToMany | onQuery', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('invoke onQuery method when preloading relationship', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, {
        onQuery: (query) => query.where('name', 'Programming'),
      })
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }, { name: 'Singing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
      ])

    const user = await User.query().preload('skills').firstOrFail()
    assert.lengthOf(user.skills, 1)
    assert.equal(user.skills[0].name, 'Programming')
  })

  test('do not invoke onQuery method during preloading subqueries', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    assert.plan(3)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, {
        onQuery: (query) => {
          assert.isTrue(true)
          query.where('name', 'Programming')
        },
      })
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }, { name: 'Singing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
      ])

    const user = await User.query()
      .preload('skills', (query) => {
        query.where(() => {})
      })
      .firstOrFail()

    assert.lengthOf(user.skills, 1)
    assert.equal(user.skills[0].name, 'Programming')
  })

  test('invoke onQuery method on related query builder', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, {
        onQuery: (query) => query.where('name', 'Programming'),
      })
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }, { name: 'Singing' }])
    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
      ])

    const user = await User.findOrFail(1)
    const skills = await user.related('skills').query()
    assert.lengthOf(skills, 1)
    assert.equal(skills[0].name, 'Programming')
  })

  test('invoke onQuery method on pivot query builder', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    assert.plan(4)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @manyToMany(() => Skill, {
        onQuery: (query) => {
          assert.isTrue('isPivotOnlyQuery' in query)
        },
      })
      declare skills: ManyToMany<typeof Skill>
    }

    await db.table('users').insert({ username: 'virk' })
    await db
      .insertQuery()
      .table('skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }, { name: 'Singing' }])

    await db
      .insertQuery()
      .table('skill_user')
      .insert([
        {
          user_id: 1,
          skill_id: 1,
        },
        {
          user_id: 1,
          skill_id: 2,
        },
      ])

    const user = await User.findOrFail(1)
    const skills = await user.related('skills').pivotQuery()

    assert.lengthOf(skills, 2)
    assert.notInstanceOf(skills[0], Skill)
    assert.notInstanceOf(skills[1], Skill)
  })
})

test.group('Model | ManyToMany | delete', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('delete related instance', async ({ fs, assert }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill)
      declare skills: ManyToMany<typeof Skill>
    }

    const user = new User()
    user.username = 'virk'
    await user.save()

    const skill = new Skill()
    skill.name = 'Programming'

    const skill1 = new Skill()
    skill1.name = 'Dancing'
    await skill.save()

    await user.related('skills').save(skill)

    const { sql, bindings } = user.related('skills').query().del().toSQL()

    const { sql: rawSql, bindings: rawBindings } = db
      .from('skill_user')
      .where('skill_user.user_id', user.id)
      .del()
      .toSQL()

    assert.deepEqual(bindings, rawBindings)
    assert.deepEqual(sql, rawSql)
  })
})

test.group('Model | ManyToMany | Regressions', (group) => {
  group.setup(async () => {
    await setup()
  })

  group.teardown(async () => {
    await cleanup()
  })

  group.each.teardown(async () => {
    await resetTables()
  })

  test('properly quote camelCase pivot foreign key column in PARTITION BY clause', async ({
    fs,
    assert,
    cleanup: testCleanup,
  }) => {
    const app = new AppFactory().create(fs.baseUrl, () => {})
    await app.init()
    const db = getDb()
    const adapter = ormAdapter(db)
    const BaseModel = getBaseModel(adapter)

    class Skill extends BaseModel {
      static table = 'camel_skills'

      @column({ isPrimary: true })
      declare id: number

      @column()
      declare name: string
    }

    class User extends BaseModel {
      static table = 'camel_users'

      @column({ isPrimary: true })
      declare id: number

      @column()
      declare username: string

      @manyToMany(() => Skill, {
        pivotTable: 'camel_skill_user',
        pivotForeignKey: 'userId',
        pivotRelatedForeignKey: 'skillId',
      })
      declare skills: ManyToMany<typeof Skill>
    }

    const dropTables = async () => {
      await db.connection().schema.dropTableIfExists('camel_skill_user')
      await db.connection().schema.dropTableIfExists('camel_skills')
      await db.connection().schema.dropTableIfExists('camel_users')
    }

    // Create tables with camelCase column names
    await dropTables()

    await db.connection().schema.createTable('camel_users', (table) => {
      table.increments('id')
      table.string('username')
    })

    await db.connection().schema.createTable('camel_skills', (table) => {
      table.increments('id')
      table.string('name')
    })

    await db.connection().schema.createTable('camel_skill_user', (table) => {
      table.increments('id')
      table.integer('userId') // camelCase column name
      table.integer('skillId') // camelCase column name
    })

    testCleanup(dropTables)

    await db
      .insertQuery()
      .table('camel_users')
      .insert([{ username: 'virk' }])

    const [user0] = await db.query().from('camel_users')

    await db
      .insertQuery()
      .table('camel_skills')
      .insert([{ name: 'Programming' }, { name: 'Dancing' }])

    const [skill0, skill1] = await db.query().from('camel_skills')

    await db
      .insertQuery()
      .table('camel_skill_user')
      .insert([
        { userId: user0.id, skillId: skill0.id },
        { userId: user0.id, skillId: skill1.id },
      ])

    const users = await User.query().preload('skills', (query) => query.groupLimit(2))

    // The query should work without errors
    assert.lengthOf(users, 1)
    assert.lengthOf(users[0].skills, 2)
  }).skip(process.env.DB === 'mysql_legacy', 'Window functions not supported in MySQL 5.x')
})
