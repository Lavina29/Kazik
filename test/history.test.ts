import assert from 'node:assert'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { materialCatalog } from '../src/materials/catalog.js'
import type { PullOutcome } from '../src/gacha/drop.js'
import { roster } from '../src/ponies/roster.js'
import { buildCollection, historyStats, materialRecord, ponyRecord, recordPull, recordPulls } from '../src/history/collection.js'
import { createFileStore } from '../src/history/fileStore.js'
import { parseRecords } from '../src/history/parse.js'

const fallenstar = roster[0]      // 5★ банерна
const honey = roster[1]     // 5★ стандартний
const feather = materialCatalog[2]  // матеріал прокачки, випадає як 3★

const toRecord = ponyRecord
const pulled = (pony: typeof fallenstar): PullOutcome => ({ kind: 'pony', pony })
const found = (material: typeof feather, amount = 1): PullOutcome => ({ kind: 'material', material, amount })

describe('history', () => {
    describe('parseRecords', () => {
        it('порожнє сховище — порожня історія', () => {
            assert.deepStrictEqual(parseRecords(null), [])
            assert.deepStrictEqual(parseRecords(''), [])
        })

        it('пошкоджений текст не ламає гру', () => {
            assert.deepStrictEqual(parseRecords('{не json'), [])
            assert.deepStrictEqual(parseRecords('{"a":1}'), [])
        })

        it('пропускає биті записи, лишає цілі', () => {
            const text = JSON.stringify([toRecord(fallenstar, 1), { name: 'X' }, null, toRecord(honey, 2)])
            assert.deepStrictEqual(parseRecords(text).map(r => r.name), ['Fallenstar', 'Honey Drizzle'])
        })

        it('читає записи матеріалів (3★)', () => {
            const text = JSON.stringify([materialRecord(feather, 1), { ...materialRecord(feather, 2), rarity: 2 }])
            const records = parseRecords(text)
            assert.deepStrictEqual(records.map(r => r.rarity), [3], 'рідкість 2 не існує — такий запис пропускаємо')
            assert.strictEqual(records[0].name, feather.name)
        })
    })

    describe('buildCollection', () => {
        it('рахує, скільки разів випав кожен персонаж', () => {
            const records = [toRecord(fallenstar, 1), toRecord(fallenstar, 5), toRecord(honey, 3)]
            const byName = new Map(buildCollection(records).map(e => [e.name, e]))
            assert.strictEqual(byName.get('Fallenstar')?.count, 2)
            assert.strictEqual(byName.get('Fallenstar')?.lastAt, 5)
            assert.strictEqual(byName.get('Honey Drizzle')?.count, 1)
        })

        it('показує всіх персонажів програми, навіть не вибитих', () => {
            const entries = buildCollection([])
            assert.strictEqual(entries.length, roster.length)
            assert.ok(entries.every(entry => entry.count === 0 && entry.lastAt === null))
        })

        it('матеріали не потрапляють у колекцію поні', () => {
            const sneaky = { ...feather, name: fallenstar.name }
            const entries = buildCollection([materialRecord(sneaky, 1), toRecord(fallenstar, 2)])
            const byName = new Map(entries.map(e => [e.name, e]))
            assert.strictEqual(byName.get('Fallenstar')?.count, 1, 'рахуємо лише саму поні')
            assert.strictEqual(entries.length, roster.length, 'зайвих рядків не з\'явилось')
        })

        it('зібрані йдуть першими', () => {
            const entries = buildCollection([toRecord(roster[roster.length - 1], 1)])
            assert.strictEqual(entries[0].name, roster[roster.length - 1].name)
            assert.strictEqual(entries[1].count, 0)
        })
    })

    describe('historyStats', () => {
        it('рахує підсумки за рідкістю та зібраних', () => {
            const stats = historyStats([toRecord(fallenstar, 1), toRecord(fallenstar, 2), toRecord(roster[3], 3)])
            assert.deepStrictEqual(stats, { total: 3, five: 2, four: 1, three: 0, collected: 2 })
        })

        it('матеріали рахуються окремо й не йдуть у колекцію', () => {
            const stats = historyStats([toRecord(fallenstar, 1), materialRecord(feather, 2), materialRecord(feather, 3)])
            assert.deepStrictEqual(stats, { total: 3, five: 1, four: 0, three: 2, collected: 1 })
        })

        it('матеріал з іменем поні не зараховується в колекцію', () => {
            const sneaky = { ...feather, name: fallenstar.name }
            const stats = historyStats([materialRecord(sneaky, 1)])
            assert.strictEqual(stats.collected, 0)
            assert.strictEqual(stats.three, 1)
        })
    })

    describe('createFileStore', () => {
        let dir: string
        let file: string

        beforeEach(() => {
            dir = mkdtempSync(join(tmpdir(), 'kazik-history-'))
            file = join(dir, 'nested', 'pull-history.json')
        })
        afterEach(() => rmSync(dir, { recursive: true, force: true }))

        it('файла ще немає — історія порожня', () => {
            assert.deepStrictEqual(createFileStore(file).load(), [])
        })

        it('записує й читає назад, створюючи теку', () => {
            const store = createFileStore(file)
            recordPull(store, pulled(fallenstar))
            recordPull(store, pulled(honey))
            assert.deepStrictEqual(store.load().map(r => r.name), ['Fallenstar', 'Honey Drizzle'])
        })

        it('матеріал теж потрапляє в історію — як 3★', () => {
            const store = createFileStore(file)
            recordPull(store, found(feather, 12))
            assert.deepStrictEqual(store.load(), [{
                at: store.load()[0].at, name: feather.name, rarity: 3, standart: false,
            }])
        })

        it('серія крутів дописується пачкою', () => {
            const store = createFileStore(file)
            recordPull(store, pulled(fallenstar))
            recordPulls(store, [pulled(honey), found(feather), pulled(fallenstar)])
            assert.deepStrictEqual(store.load().map(r => r.name), ['Fallenstar', 'Honey Drizzle', feather.name, 'Fallenstar'])
        })

        it('clear() лишає порожню історію', () => {
            const store = createFileStore(file)
            recordPulls(store, [pulled(fallenstar), pulled(honey)])
            store.clear()
            assert.deepStrictEqual(store.load(), [])
        })
    })
})
