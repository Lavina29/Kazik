import assert from 'node:assert'
import { readConfig } from '../src/account/config.js'
import { describeError } from '../src/account/errors.js'
import { createAccountService } from '../src/account/service.js'
import { mergeHistories, pickSave, syncHistory } from '../src/account/sync.js'
import type { AccountApi, AccountUser, AuthApi, RemoteApi } from '../src/account/types.js'
import type { HistoryStore, PullRecord } from '../src/history/types.js'

const record = (at: number, name: string, rarity: 5 | 4 = 4): PullRecord =>
    ({ at, name, rarity, standart: false })

/** Сховище історії в пам'яті — щоб не чіпати ні файл, ні localStorage. */
function memoryStore(initial: PullRecord[] = []): HistoryStore {
    let records = [...initial]
    return {
        load: () => [...records],
        append(entry) { records.push(entry) },
        appendMany(entries) { records.push(...entries) },
        clear() { records = [] },
    }
}

describe('account', () => {
    describe('readConfig', () => {
        it('без projectId акаунти вимкнені', () => {
            assert.strictEqual(readConfig({}), null)
            assert.strictEqual(readConfig({ projectId: '   ' }), null)
            assert.strictEqual(readConfig(undefined), null)
        })

        it('підставляє типові значення', () => {
            const config = readConfig({ projectId: 'abc' })
            assert.strictEqual(config?.projectId, 'abc')
            assert.strictEqual(config?.databaseId, 'kazik')
            assert.deepStrictEqual(config?.tables, { saves: 'saves', pulls: 'pulls' })
            assert.ok(config?.endpoint.startsWith('https://'))
        })

        it('власні значення перемагають', () => {
            const config = readConfig({
                projectId: 'abc', endpoint: 'https://my.appwrite/v1',
                databaseId: 'db', tables: { saves: 's', pulls: 'p' },
            })
            assert.strictEqual(config?.endpoint, 'https://my.appwrite/v1')
            assert.deepStrictEqual(config?.tables, { saves: 's', pulls: 'p' })
        })
    })

    describe('describeError', () => {
        it('перекладає відомі помилки Appwrite', () => {
            assert.match(describeError({ type: 'user_invalid_credentials' }), /Невірний email/)
            assert.match(describeError({ type: 'user_already_exists' }), /уже зареєстровано/)
        })

        it('пояснює відсутність зв’язку', () => {
            assert.match(describeError({ message: 'Failed to fetch' }), /Немає зв/)
        })

        it('не падає на чому завгодно', () => {
            assert.strictEqual(typeof describeError(null), 'string')
            assert.strictEqual(typeof describeError('дивина'), 'string')
        })
    })

    describe('mergeHistories', () => {
        it('об’єднує без дублікатів і за часом', () => {
            const local = [record(3, 'Fallenstar'), record(1, 'Honey Drizzle')]
            const remote = [record(1, 'Honey Drizzle'), record(2, 'Velvet Rose')]
            const merge = mergeHistories(local, remote)

            assert.deepStrictEqual(merge.merged.map(r => r.at), [1, 2, 3])
            assert.deepStrictEqual(merge.missingLocally.map(r => r.name), ['Velvet Rose'])
            assert.deepStrictEqual(merge.missingRemotely.map(r => r.name), ['Fallenstar'])
        })

        it('однакові списки нічого не міняють', () => {
            const same = [record(1, 'Fallenstar')]
            const merge = mergeHistories(same, [...same])
            assert.strictEqual(merge.missingLocally.length, 0)
            assert.strictEqual(merge.missingRemotely.length, 0)
        })
    })

    describe('pickSave', () => {
        const save = (mined: number) => JSON.stringify({ totalBitsMined: mined })

        it('перемагає більший прогрес', () => {
            assert.deepStrictEqual(pickSave(save(10), save(99)), { json: save(99), source: 'remote' })
            assert.deepStrictEqual(pickSave(save(99), save(10)), { json: save(99), source: 'local' })
        })

        it('за рівного прогресу лишається локальний', () => {
            assert.strictEqual(pickSave(save(5), save(5)).source, 'local')
        })

        it('порожнеча й сміття нікого не ламають', () => {
            assert.deepStrictEqual(pickSave(null, null), { json: null, source: 'none' })
            assert.strictEqual(pickSave(null, save(1)).source, 'remote')
            assert.strictEqual(pickSave('{биті дані', save(1)).source, 'remote')
        })
    })

    describe('syncHistory', () => {
        function fakeRemote(initial: PullRecord[] = []) {
            let cloud = [...initial]
            const api: RemoteApi = {
                loadHistory: async () => [...cloud],
                appendHistory: async (_userId, records) => { cloud.push(...records) },
                clearHistory: async () => { cloud = [] },
                loadSave: async () => null,
                saveState: async () => {},
            }
            return { api, peek: () => cloud }
        }

        it('доливає хмарні записи локально й навпаки', async () => {
            const store = memoryStore([record(3, 'Fallenstar')])
            const remote = fakeRemote([record(1, 'Honey Drizzle')])

            const result = await syncHistory(store, remote.api, 'user-1')

            assert.deepStrictEqual(result, { downloaded: 1, uploaded: 1, total: 2 })
            assert.deepStrictEqual(store.load().map(r => r.at), [1, 3])
            assert.deepStrictEqual(remote.peek().map(r => r.name).sort(), ['Fallenstar', 'Honey Drizzle'])
        })

        it('повторний запуск нічого не дублює', async () => {
            const store = memoryStore([record(1, 'Honey Drizzle')])
            const remote = fakeRemote([record(1, 'Honey Drizzle')])

            const result = await syncHistory(store, remote.api, 'user-1')
            assert.deepStrictEqual(result, { downloaded: 0, uploaded: 0, total: 1 })
            assert.strictEqual(store.load().length, 1)
            assert.strictEqual(remote.peek().length, 1)
        })
    })

    describe('createAccountService', () => {
        const user: AccountUser = { id: 'u1', name: 'Настя', email: 'a@b.c' }

        function fakeApi(overrides: Partial<AuthApi> = {}): AccountApi {
            const auth: AuthApi = {
                current: async () => null,
                register: async () => user,
                login: async () => user,
                logout: async () => {},
                ...overrides,
            }
            const remote = {} as RemoteApi
            return { auth, remote }
        }

        it('без налаштувань — стан unconfigured', () => {
            const service = createAccountService(null)
            assert.strictEqual(service.getState().status, 'unconfigured')
        })

        it('refresh знаходить живу сесію', async () => {
            const service = createAccountService(fakeApi({ current: async () => user }))
            await service.refresh()
            assert.deepStrictEqual(service.getState(), { status: 'user', user })
        })

        it('без сесії — гість', async () => {
            const service = createAccountService(fakeApi())
            await service.refresh()
            assert.strictEqual(service.getState().status, 'guest')
        })

        it('вхід і вихід міняють стан та сповіщають підписників', async () => {
            const service = createAccountService(fakeApi())
            const seen: string[] = []
            service.subscribe(state => seen.push(state.status))

            await service.login({ email: 'a@b.c', password: 'secret12' })
            assert.strictEqual(service.getState().status, 'user')
            await service.logout()
            assert.strictEqual(service.getState().status, 'guest')
            assert.deepStrictEqual(seen, ['loading', 'user', 'guest'])
        })

        it('помилку Appwrite показує зрозумілим текстом', async () => {
            const service = createAccountService(fakeApi({
                login: async () => { throw { type: 'user_invalid_credentials', code: 401 } },
            }))
            await assert.rejects(
                () => service.login({ email: 'a@b.c', password: 'nope' }),
                /Невірний email або пароль/,
            )
        })

        it('відписка працює', async () => {
            const service = createAccountService(fakeApi())
            let calls = 0
            const unsubscribe = service.subscribe(() => calls++)
            unsubscribe()
            await service.refresh()
            assert.strictEqual(calls, 1) // лише початковий виклик
        })
    })
})

