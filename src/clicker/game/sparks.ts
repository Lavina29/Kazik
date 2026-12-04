/* Іскри Дружби: скільки їх належить за намайнені бітси. Чисті функції без стану. */

import { SPARK_BASE_COST, SPARK_COST_GROWTH, SPARKS_PER_TIER } from '../config.js'
import type { SparkProgress } from '../types.js'

/** Ціна однієї Іскри на рівні tier (кожні SPARKS_PER_TIER штук дорожчає). */
export const sparkCostOfTier = (tier: number): number =>
  Math.round(SPARK_BASE_COST * Math.pow(SPARK_COST_GROWTH, tier))

/** Скільки Іскор належить за totalMined здобутих бітсів + прогрес до наступної. */
export function computeSparkProgress(totalMined: number): SparkProgress {
  let remaining = totalMined
  let count = 0
  let tier = 0

  for (;;) {
    const costEach = sparkCostOfTier(tier)
    const tierTotal = costEach * SPARKS_PER_TIER
    if (remaining >= tierTotal) {
      remaining -= tierTotal
      count += SPARKS_PER_TIER
      tier++
      continue
    }
    const inTier = Math.floor(remaining / costEach)
    return { count: count + inTier, remaining: remaining - inTier * costEach, costEach }
  }
}
