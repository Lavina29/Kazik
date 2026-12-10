import assert from 'node:assert'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { roster } from '../src/ponies/roster.js'
import { buildCollection, historyStats, recordPull, recordPulls, toRecord } from '../src/history/collection.js'
import { createFileStore } from '../src/history/fileStore.js'
import { parseRecords } from '../src/history/parse.js'

const fallenstar = roster[0]      // 5★ банерна
const artem = roster[1]     // 5★ стандартний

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
            const text = JSON.stringify([toRecord(fallenstar, 1), { name: 'X' }, null, toRecord(artem, 2)])
            assert.deepStrictEqual(parseRecords(text).map(r => r.name), ['Fallenstar', 'Honey Drizzle'])
        })
    })

    describe('buildCollection', () => {
        it('рахує, скільки разів випав кожен персонаж', () => {
            const records = [toRecord(fallenstar, 1), toRecord(fallenstar, 5), toRecord(artem, 3)]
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

        it('зібрані йдуть першими', () => {
            const entries = buildCollection([toRecord(roster[roster.length - 1], 1)])
            assert.strictEqual(entries[0].name, roster[roster.length - 1].name)
            assert.strictEqual(entries[1].count, 0)
        })
    })

    describe('historyStats', () => {
        it('рахує підсумки за рідкістю та зібраних', () => {
            const stats = historyStats([toRecord(fallenstar, 1), toRecord(fallenstar, 2), toRecord(roster[3], 3)])
            assert.deepStrictEqual(stats, { total: 3, five: 2, four: 1, collected: 2 })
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
            recordPull(store, fallenstar)
            recordPull(store, artem)
            assert.deepStrictEqual(store.load().map(r => r.name), ['Fallenstar', 'Honey Drizzle'])
        })

        it('порожній крут не потрапляє в історію', () => {
            const store = createFileStore(file)
            recordPull(store, undefined)
            assert.deepStrictEqual(store.load(), [])
        })

        it('серія крутів дописується пачкою', () => {
            const store = createFileStore(file)
            recordPull(store, fallenstar)
            recordPulls(store, [artem, undefined, fallenstar])
            assert.deepStrictEqual(store.load().map(r => r.name), ['Fallenstar', 'Honey Drizzle', 'Fallenstar'])
        })

        it('clear() лишає порожню історію', () => {
            const store = createFileStore(file)
            recordPulls(store, [fallenstar, artem])
            store.clear()
            assert.deepStrictEqual(store.load(), [])
        })
    })
})
