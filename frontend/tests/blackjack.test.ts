// The blackjack coach's maths against known blackjack figures.
import assert from 'node:assert/strict'
import { it } from 'vitest'
import { advise, bustChance, composition, counting, dealerOdds, isBlackjack, newShoe, score, type Card } from '~/museum/blackjack'

it('matches known blackjack odds and basic strategy', () => {
  const c = (rank: number): Card => ({ rank, suit: 0 })
  const fresh = composition(newShoe())

  assert.equal(newShoe().length, 312)
  assert.deepEqual(score([c(1), c(6)]), { hard: 7, total: 17, soft: true })
  assert.deepEqual(score([c(1), c(6), c(10)]), { hard: 17, total: 17, soft: false })
  assert.equal(score([c(1), c(1), c(9)]).total, 21)
  assert.ok(isBlackjack([c(1), c(13)]) && !isBlackjack([c(7), c(7), c(7)]))
  assert.equal(bustChance([c(10), c(2)], fresh), 16 / 52) // only 10-valued cards bust 12
  assert.equal(bustChance([c(1), c(5)], fresh), 0) // soft hand never busts on one card

  // Dealer standing on soft 17: busts ≈ 42 % with a 6 up, ≈ 21–23 % with a 10 up after the peek.
  const six = dealerOdds(6, fresh)
  assert.ok(Math.abs(six.reduce((a, b) => a + b) - 1) < 1e-9)
  assert.ok(six[5] > 0.41 && six[5] < 0.44, `6 up bust ${six[5]}`)
  const ten = dealerOdds(10, fresh)
  assert.ok(ten[5] > 0.2 && ten[5] < 0.24, `10 up bust ${ten[5]}`)

  // Basic strategy landmarks.
  const act = (p: number[], up: number) => advise(p.map(c), up, fresh, true).action
  assert.equal(act([10, 6], 10), 'hit')
  assert.equal(act([10, 2], 4), 'stand')
  assert.equal(act([6, 5], 6), 'double')
  assert.equal(act([10, 7], 1), 'stand')
  assert.equal(act([1, 7], 9), 'hit') // soft 18 vs 9
  assert.equal(act([9, 3], 2), 'hit')

  assert.equal(counting(0, 312).trueCount, 0)
  assert.equal(counting(12, 156).trueCount, 4)
})
