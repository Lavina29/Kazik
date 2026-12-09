import assert from 'node:assert'
import { formatDuration, formatNumber, formatPercent, formatTime } from '../src/shared/format.js'

describe('формат чисел', () => {
  it('до тисячі — як є', () => {
    assert.strictEqual(formatNumber(0), '0')
    assert.strictEqual(formatNumber(999), '999')
  })

  it('скорочує тисячі, мільйони й далі', () => {
    assert.strictEqual(formatNumber(1500), '1,5 т.')
    assert.strictEqual(formatNumber(10500), '10,5 т.')
    assert.strictEqual(formatNumber(1234567), '1,23 млн.')
    assert.strictEqual(formatNumber(2_500_000_000), '2,5 млрд.')
  })

  it('не зрізає значущі нулі', () => {
    // Через це 100 000 бітсів показувалися як «1 т.» — наче грошей у сто разів менше.
    assert.strictEqual(formatNumber(100_000), '100 т.')
    assert.strictEqual(formatNumber(200_000), '200 т.')
    assert.strictEqual(formatNumber(20_000), '20 т.')
    assert.strictEqual(formatNumber(100_000_000), '100 млн.')
  })

  it('круглі числа лишаються без хвоста', () => {
    assert.strictEqual(formatNumber(1000), '1 т.')
    assert.strictEqual(formatNumber(1_000_000), '1 млн.')
  })

  it('відсотки, час і тривалість', () => {
    assert.strictEqual(formatPercent(0.05), '+5%')
    assert.strictEqual(formatTime(95), '1:35')
    assert.strictEqual(formatDuration(30), '30 с.')
    assert.strictEqual(formatDuration(300), '5 хв.')
  })
})
