/* Готове древо для поточного складу поні: зібране один раз, щоб не
   перебирати ростер на кожен клік. Дані — у trees.ts, правила — у power.ts. */

import { roster } from './roster.js'
import { allBranches, type SkillBranch, type SkillNode } from './trees.js'

export const skillBranches: SkillBranch[] = allBranches(roster)

export const skillNodes: SkillNode[] = skillBranches.flatMap(branch => branch.nodes)

const byId = new Map(skillNodes.map(node => [node.id, node]))

export const findSkillNode = (id: string): SkillNode | undefined => byId.get(id)
