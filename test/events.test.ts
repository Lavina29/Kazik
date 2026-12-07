import assert from 'node:assert'
import {
    bannerRates, bitsMultiplier, defaultEvent, eventStatus,
    isPlayable, playableOrDefault, resolveEvent,
} from '../src/events/catalog.js'
import { describeEvent, describeSchedule } from '../src/events/describe.js'
import { DEFAULT_EVENT_ID, eventCatalog } from '../src/events/data/events.js'
import type { GameEvent } from '../src/events/types.js'
import { DEFAULT_RATES, Pull } from '../src/gacha/core.js'

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.parse('2027-01-10T12:00:00Z')

const makeEvent = (overrides: Partial<GameEvent> = {}): GameEvent => ({
    id: 'test', title: 'Тест', emoji: '🧪', tagline: 'Для тестів', rules: {}, ...overrides,
})

describe('events', () => {
    describe('каталог', () => {
        it('id не повторюються', () => {
            const ids = eventCatalog.map(event => event.id)
            assert.strictEqual(new Set(ids).size, ids.length)
        })

        it('у кожного івенту є назва, емодзі й опис', () => {
            for (const event of eventCatalog) {
                assert.ok(event.title.trim(), event.id + ': порожня назва')
                assert.ok(event.emoji.trim(), event.id + ': немає емодзі')
                assert.ok(event.tagline.trim(), event.id + ': немає опису')
            }
        })

        it('звичайний режим нічого не змінює', () => {
            const classic = defaultEvent()
            assert.strictEqual(classic.id, DEFAULT_EVENT_ID)
            assert.strictEqual(bitsMultiplier(classic), 1)
            assert.deepStrictEqual(bannerRates(classic), DEFAULT_RATES)
        })

        it('усі івенти доступні просто зараз', () => {
            for (const event of eventCatalog) assert.ok(isPlayable(event), event.id + ': недоступний')
        })
    })

    describe('resolveEvent', () => {
        it('знаходить за id', () => {
            assert.strictEqual(resolveEvent('cider').id, 'cider')
        })

        it('невідомий id — звичайний режим', () => {
            assert.strictEqual(resolveEvent('такого немає').id, DEFAULT_EVENT_ID)
            assert.strictEqual(resolveEvent(null).id, DEFAULT_EVENT_ID)
            assert.strictEqual(resolveEvent(undefined).id, DEFAULT_EVENT_ID)
        })
    })

    describe('eventStatus', () => {
        it('без дат — постійний режим', () => {
            assert.strictEqual(eventStatus(makeEvent(), NOW), 'running')
            assert.strictEqual(describeSchedule(makeEvent(), NOW), 'Постійний режим')
        })

        it('ще не почався', () => {
            const event = makeEvent({ schedule: { from: '2027-01-20' } })
            assert.strictEqual(eventStatus(event, NOW), 'soon')
            assert.match(describeSchedule(event, NOW), /^Почнеться 20\.01$/)
        })

        it('уже завершився', () => {
            const event = makeEvent({ schedule: { to: '2027-01-05' } })
            assert.strictEqual(eventStatus(event, NOW), 'ended')
            assert.match(describeSchedule(event, NOW), /^Завершився 05\.01$/)
        })

        it('іде просто зараз', () => {
            const event = makeEvent({ schedule: { from: '2027-01-01', to: '2027-01-14' } })
            assert.strictEqual(eventStatus(event, NOW), 'running')
            assert.match(describeSchedule(event, NOW), /^Іде до 14\.01$/)
        })

        it('криві дати не ламають гру', () => {
            const event = makeEvent({ schedule: { from: 'колись', to: 'потім' } })
            assert.strictEqual(eventStatus(event, NOW), 'running')
        })

        it('завершений режим підміняється звичайним', () => {
            const ended = makeEvent({ schedule: { to: new Date(NOW - DAY).toISOString() } })
            assert.strictEqual(playableOrDefault(ended, NOW).id, DEFAULT_EVENT_ID)
            assert.strictEqual(playableOrDefault(makeEvent(), NOW).id, 'test')
        })
    })

    describe('правила', () => {
        it('множник бітсів читається, а сміття ігнорується', () => {
            assert.strictEqual(bitsMultiplier(makeEvent({ rules: { bitsMultiplier: 3 } })), 3)
            assert.strictEqual(bitsMultiplier(makeEvent({ rules: {} })), 1)
            assert.strictEqual(bitsMultiplier(makeEvent({ rules: { bitsMultiplier: 0 } })), 1)
            assert.strictEqual(bitsMultiplier(makeEvent({ rules: { bitsMultiplier: NaN } })), 1)
        })

        it('шанси банера — базові плюс перевизначені', () => {
            const event = makeEvent({ rules: { banner: { hard_pity_5: 50 } } })
            const rates = bannerRates(event)
            assert.strictEqual(rates.hard_pity_5, 50)
            assert.strictEqual(rates.initial_chance_5, DEFAULT_RATES.initial_chance_5)
        })

        it('Pull грає за правилами івенту', () => {
            const pull = new Pull(bannerRates(makeEvent({ rules: { banner: { hard_pity_5: 5, initial_chance_5: 0 } } })))
            assert.strictEqual(pull.chance, 0)
            assert.strictEqual(pull.hard_pity_5, 5)
            assert.strictEqual(pull.hard_pity_4, DEFAULT_RATES.hard_pity_4)

            pull.pulls = 5
            assert.strictEqual(pull.pulling_5(), true, 'гарант івенту має спрацювати на 5-й крутці')
        })

        it('Pull без аргументів лишається звичайним', () => {
            const pull = new Pull()
            assert.strictEqual(pull.hard_pity_5, DEFAULT_RATES.hard_pity_5)
            assert.strictEqual(pull.chance, DEFAULT_RATES.initial_chance_5)
        })
    })

    describe('describeEvent', () => {
        it('звичайний режим — один рядок про відсутність змін', () => {
            assert.deepStrictEqual(describeEvent(defaultEvent()), ['Правила без змін — класична гра'])
        })

        it('перелічує лише те, що справді змінено', () => {
            const lines = describeEvent(makeEvent({
                rules: {
                    bitsMultiplier: 2,
                    banner: { hard_pity_5: 50, initial_chance_4: DEFAULT_RATES.initial_chance_4 },
                },
            }))
            assert.deepStrictEqual(lines, [
                'Бітси в клікері: ×2',
                'Гарант 5★: 50-та крутка (зазвичай 90-та крутка)',
            ])
        })

        it('кожен івент каталогу щось пояснює', () => {
            for (const event of eventCatalog) {
                assert.ok(describeEvent(event).length > 0, event.id + ': порожній опис правил')
            }
        })
    })
})
