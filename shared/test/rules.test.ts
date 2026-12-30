import assert from 'node:assert/strict'
import { test } from 'node:test'
import { allSeats, partyPrice, searchSchema } from '../src/index'

test('children and infants pay a share of the adult fare, in whole cents', () => {
  assert.equal(partyPrice(10_001, { adults: 2, children: 1, infants: 1 }), 20_002 + 7501 + 1000)
})

test('search rejects the same airport and more infants than adults', () => {
  const base = { from: 'DXB', to: 'LHR', date: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10) }
  assert.equal(searchSchema.safeParse({ ...base, to: 'DXB' }).success, false)
  assert.equal(searchSchema.safeParse({ ...base, adults: 1, infants: 2 }).success, false)
  assert.equal(searchSchema.safeParse({ ...base, date: '2020-01-01' }).success, false)
  assert.equal(searchSchema.safeParse(base).success, true)
})

test('seat names are unique in each cabin', () => {
  for (const cabin of ['economy', 'business'] as const)
    assert.equal(new Set(allSeats(cabin)).size, allSeats(cabin).length)
})
