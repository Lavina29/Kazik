/* Форматування чисел і часу українською. Чисті функції — зручно перевіряти. */

// т. — тисяча, млн. — мільйон, млрд. — мільярд, трлн. — трильйон
const numberUnits = [
  { limit: 1e12, label: 'трлн.' },
  { limit: 1e9,  label: 'млрд.' },
  { limit: 1e6,  label: 'млн.'  },
  { limit: 1e3,  label: 'т.'    },
]

export function formatNumber(value: number): string {
  const n = Math.floor(value)
  if (n < 1000) return String(n)
  const unit = numberUnits.find(u => n >= u.limit) ?? numberUnits[numberUnits.length - 1]
  const scaled = n / unit.limit
  const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2
  const text = scaled.toFixed(digits).replace(/\.?0+$/, '').replace('.', ',')
  return text + ' ' + unit.label
}

/** 0.05 -> «+5%» */
export const formatPercent = (fraction: number): string =>
  '+' + String(Number((fraction * 100).toFixed(1))).replace('.', ',') + '%'

/** 95 -> «1:35» */
export const formatTime = (totalSeconds: number): string => {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return minutes + ':' + String(seconds).padStart(2, '0')
}

/** 300 -> «5 хв.» */
export const formatDuration = (seconds: number): string =>
  seconds < 60 ? seconds + ' с.' : (seconds / 60) + ' хв.'
