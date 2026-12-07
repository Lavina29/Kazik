/* Древо навичок — лише дані. Правила (що відкрито, що діє) — у power.ts
   та в clicker/game/PonyClicker.ts.

   Древо складається з гілок, і гілка вирішує, коли її вузли працюють:
     «Гармонія»      — завжди, хоч ким граєш;
     класова гілка   — поки обрана поні цього класу;
     персональна     — поки обрана саме ця поні (збирається з її контракту).

   Купити вузол можна будь-коли — відкладати прокачування класу на потім
   нікому не заборонено, просто бонус мовчить, поки не обереш відповідну поні. */

import type { Pony, PonyKind } from './pony.js'
import { materialFor } from '../materials/catalog.js'
import type { Skill, SkillCost, Ultimate } from './skills.js'

/** Ціна вузла. Для матеріалу вже відомо, якого саме. */
export interface NodeCost extends SkillCost {
  /** заповнене лише для currency === 'material' */
  materialId?: string
}

export interface SkillNode extends Skill {
  cost: NodeCost
  /** вузли, які треба відкрити раніше; порожньо — корінь гілки */
  requires: string[]
  /** скільки разів можна прокачати (1 — одноразовий вузол) */
  maxLevel: number
  /** у скільки разів дорожчає кожен наступний рівень */
  growth: number
  /** заповнено лише у вузла ульти: саме він вмикає кнопку «Ульта» */
  ultimate?: Ultimate
}

/** Коли працює гілка. */
export type BranchScope = 'always' | PonyKind | 'personal'

export interface SkillBranch {
  id: string
  title: string
  /** коротко: коли гілка діє */
  note: string
  scope: BranchScope
  nodes: SkillNode[]
}

/** Вузол із заповненими типовими полями. */
const node = (
  skill: Skill & { requires?: string[]; maxLevel?: number; growth?: number; ultimate?: Ultimate },
): SkillNode => ({ requires: [], maxLevel: 1, growth: 1, ...skill })

/** Ланцюжок: кожен наступний вузол вимагає попереднього. */
const chain = (skills: Parameters<typeof node>[0][]): SkillNode[] =>
  skills.map((skill, index) => node({
    ...skill,
    requires: index > 0 ? [skills[index - 1].id] : (skill.requires ?? []),
  }))

const sparks = (amount: number) => ({ currency: 'sparks' as const, amount })
const bits = (amount: number) => ({ currency: 'bits' as const, amount })

/* ------------------------------------------------------------------ */
/* Стовбур: Елементи Гармонії. Були окремим магазином — тепер це корінь  */
/* древа. Діють завжди, бо це бонуси гравця, а не класу.                 */
/* ------------------------------------------------------------------ */

export const harmonyBranch: SkillBranch = {
  id: 'harmony',
  title: 'Гармонія',
  note: 'Діє завжди, хоч ким граєш',
  scope: 'always',
  nodes: chain([
    { id: 'harmony.honesty',    name: 'Елемент Чесності',     cost: sparks(3),   bonuses: { allPercent: 0.005 } },
    { id: 'harmony.kindness',   name: 'Елемент Доброти',      cost: sparks(5),   bonuses: { allPercent: 0.005 } },
    { id: 'harmony.laughter',   name: 'Елемент Сміху',        cost: sparks(8),   bonuses: { allPercent: 0.01 } },
    { id: 'harmony.generosity', name: 'Елемент Щедрості',     cost: sparks(12),  bonuses: { allPercent: 0.01 } },
    { id: 'harmony.loyalty',    name: 'Елемент Вірності',     cost: sparks(18),  bonuses: { allPercent: 0.015 } },
    { id: 'harmony.magic',      name: 'Елемент Магії',        cost: sparks(27),  bonuses: { allPercent: 0.015 } },
    { id: 'harmony.starAmulet', name: 'Зоряний амулет',       cost: sparks(40),  bonuses: { allPercent: 0.02 } },
    { id: 'harmony.moonPendant',name: 'Місячний кулон',       cost: sparks(60),  bonuses: { allPercent: 0.02 } },
    { id: 'harmony.sunCharm',   name: 'Сонячний оберіг',      cost: sparks(90),  bonuses: { allPercent: 0.025 } },
    { id: 'harmony.talisman',   name: 'Кришталевий талісман', cost: sparks(130), bonuses: { allPercent: 0.025 } },
  ]),
}

/**
 * Старі Елементи Гармонії з магазину -> вузли стовбура.
 * Потрібно лише для збережень, зроблених до появи древа (див. PonyClicker.loadState).
 */
export const HARMONY_MIGRATION: Record<string, string> = {
  elementHonesty: 'harmony.honesty',
  elementKindness: 'harmony.kindness',
  elementLaughter: 'harmony.laughter',
  elementGenerosity: 'harmony.generosity',
  elementLoyalty: 'harmony.loyalty',
  elementMagic: 'harmony.magic',
  starAmulet: 'harmony.starAmulet',
  moonPendant: 'harmony.moonPendant',
  sunCharm: 'harmony.sunCharm',
  crystalTalisman: 'harmony.talisman',
}

/* ------------------------------------------------------------------ */
/* Класові гілки. Кожна має розвилку: дві гілочки сходяться у вершині.   */
/* ------------------------------------------------------------------ */

const earthNodes: SkillNode[] = [
  node({ id: 'earth.roots',    name: 'Міцне коріння',   cost: bits(500),     bonuses: { perSecond: 5 }, maxLevel: 5, growth: 1.6 }),
  node({ id: 'earth.harvest',  name: 'Щедрий урожай',   cost: bits(5000),    bonuses: { secondPercent: 0.05 }, requires: ['earth.roots'] }),
  node({ id: 'earth.cart',     name: 'Яблучний візок',  cost: bits(25000),   bonuses: { perSecond: 40 }, maxLevel: 3, growth: 1.8, requires: ['earth.harvest'] }),
  node({ id: 'earth.feast',    name: 'Сімейний бенкет', cost: sparks(12),    bonuses: { boostTimePercent: 0.20 }, requires: ['earth.harvest'] }),
  node({ id: 'earth.stubborn', name: 'Упертість землі', cost: sparks(20),    bonuses: { secondPercent: 0.10 }, requires: ['earth.cart'] }),
  node({ id: 'earth.hammers',  name: 'Копита-молоти',   cost: bits(60000),   bonuses: { perHoof: 25 }, requires: ['earth.feast'] }),
  node({ id: 'earth.heart',    name: 'Серце Еквестрії', cost: sparks(60),    bonuses: { allPercent: 0.05 }, requires: ['earth.stubborn', 'earth.hammers'] }),
]

const pegasusNodes: SkillNode[] = [
  node({ id: 'pegasus.wingbeat',   name: 'Змах крил',        cost: bits(400),   bonuses: { perHoof: 3 }, maxLevel: 5, growth: 1.6 }),
  node({ id: 'pegasus.speed',      name: 'Швидкі крила',     cost: bits(4000),  bonuses: { hoofPercent: 0.06 }, requires: ['pegasus.wingbeat'] }),
  node({ id: 'pegasus.sonic',      name: 'Звуковий удар',    cost: sparks(10),  bonuses: { critChance: 0.10 }, requires: ['pegasus.speed'] }),
  node({ id: 'pegasus.cloudKick',  name: 'Розгін хмар',      cost: bits(30000), bonuses: { perHoof: 30 }, maxLevel: 3, growth: 1.8, requires: ['pegasus.speed'] }),
  node({ id: 'pegasus.rainbow',    name: 'Райдужний слід',   cost: sparks(25),  bonuses: { critPower: 0.50 }, requires: ['pegasus.sonic'] }),
  node({ id: 'pegasus.storm',      name: 'Грозова шпора',    cost: sparks(18),  bonuses: { energyPerClick: 1 }, requires: ['pegasus.cloudKick'] }),
  node({ id: 'pegasus.wonderbolt', name: 'Вандерболт',       cost: sparks(70),  bonuses: { hoofPercent: 0.15, critChance: 0.05 }, requires: ['pegasus.rainbow', 'pegasus.storm'] }),
]

const unicornNodes: SkillNode[] = [
  node({ id: 'unicorn.spark',       name: 'Перша іскра',       cost: bits(450),   bonuses: { perHoof: 2, perSecond: 2 }, maxLevel: 5, growth: 1.6 }),
  node({ id: 'unicorn.focus',       name: 'Зосередження',      cost: bits(6000),  bonuses: { allPercent: 0.03 }, requires: ['unicorn.spark'] }),
  node({ id: 'unicorn.telekinesis', name: 'Телекінез',         cost: bits(30000), bonuses: { perSecond: 35 }, maxLevel: 3, growth: 1.8, requires: ['unicorn.focus'] }),
  node({ id: 'unicorn.starlight',   name: 'Зоряне світло',     cost: sparks(14),  bonuses: { sparkLuck: 0.10 }, requires: ['unicorn.focus'] }),
  node({ id: 'unicorn.arcane',      name: 'Таємні знання',     cost: sparks(22),  bonuses: { ultPowerPercent: 0.25 }, requires: ['unicorn.telekinesis'] }),
  node({ id: 'unicorn.resonance',   name: 'Магічний резонанс', cost: sparks(30),  bonuses: { allPercent: 0.06 }, requires: ['unicorn.starlight'] }),
  node({ id: 'unicorn.alicorn',     name: 'Шлях алікорна',     cost: sparks(80),  bonuses: { ultSeconds: 10, sparkLuck: 0.10 }, requires: ['unicorn.arcane', 'unicorn.resonance'] }),
]

export const classBranches: Record<PonyKind, SkillBranch> = {
  earth: {
    id: 'earth',
    title: 'Земні поні',
    note: 'Діє, поки обрана земна поні',
    scope: 'earth',
    nodes: earthNodes,
  },
  pegasus: {
    id: 'pegasus',
    title: 'Пегаси',
    note: 'Діє, поки обраний пегас',
    scope: 'pegasus',
    nodes: pegasusNodes,
  },
  unicorn: {
    id: 'unicorn',
    title: 'Єдинороги',
    note: 'Діє, поки обраний єдиноріг',
    scope: 'unicorn',
    nodes: unicornNodes,
  },
}

/* ------------------------------------------------------------------ */
/* Персональна гілка: ульта, далі пасивки — просто з контракту поні.     */
/* ------------------------------------------------------------------ */

export function personalBranch(pony: Pony): SkillBranch {
  const { ultimate, passives } = pony.skills
  const ordered: Skill[] = [ultimate, ...passives]
  // «Свій» матеріал поні: її клас + її рідкість.
  const own = materialFor(pony.kind, pony.rarity)
  const priceOf = (cost: Skill['cost']): NodeCost =>
    cost.currency === 'material' ? { ...cost, materialId: own.id } : cost

  return {
    id: 'personal.' + pony.name,
    title: 'Навички: ' + pony.name,
    note: 'Діє, поки обрана ця поні',
    scope: 'personal',
    nodes: ordered.map((skill, index) => node({
      id: skill.id,
      name: skill.name,
      cost: priceOf(skill.cost),
      bonuses: skill.bonuses,
      note: skill.note,
      ultimate: skill.id === ultimate.id ? ultimate : undefined,
      requires: index > 0 ? [ordered[index - 1].id] : [],
    })),
  }
}

/** Усі гілки древа: стовбур, три класові та персональні всіх поні. */
export function allBranches(ponies: Pony[]): SkillBranch[] {
  return [
    harmonyBranch,
    classBranches.earth,
    classBranches.pegasus,
    classBranches.unicorn,
    ...ponies.map(personalBranch),
  ]
}

/** Усі вузли древа одним списком. */
export const allNodes = (ponies: Pony[]): SkillNode[] =>
  allBranches(ponies).flatMap(branch => branch.nodes)
