// Run with: npm test  (node --experimental-strip-types --test test/)
// The guard reads bitcoinConfFile.read(), which returns the FORM shape (fileToForm): the block filter index is
// blockfilters.blockfilterindex, not a top-level key. These cases use that shape on purpose.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  snapshotBlocked,
  snapshotBlockedByIndex as blocked,
  snapshotBlockedOnNode,
} from '../startos/snapshotGuard.ts'

test('pruned with an index blocks the snapshot action (bitcoin/bitcoin#36939)', () => {
  assert.equal(
    blocked({ prune: 550, blockfilters: { blockfilterindex: true } }),
    true,
  )
  assert.equal(
    blocked({ prune: 5000, blockfilters: { blockfilterindex: true } }),
    true,
  )
  assert.equal(blocked({ prune: 10000, coinstatsindex: true }), true)
})

test('unpruned, or pruned without either index, is allowed', () => {
  assert.equal(
    blocked({
      prune: 0,
      coinstatsindex: true,
      blockfilters: { blockfilterindex: true },
    }),
    false,
  )
  assert.equal(blocked({ prune: 550 }), false)
  assert.equal(
    blocked({
      prune: 550,
      coinstatsindex: false,
      blockfilters: { blockfilterindex: false },
    }),
    false,
  )
  assert.equal(blocked(null), false)
})

test('the running node decides when it has been probed', () => {
  const off = { prune: 550, blockfilters: { blockfilterindex: null } }
  assert.equal(snapshotBlocked(true, off), true)
  assert.equal(
    snapshotBlocked(false, {
      prune: 550,
      blockfilters: { blockfilterindex: true },
    }),
    false,
  )
  assert.equal(snapshotBlocked(null, off), false)
  assert.equal(
    snapshotBlocked(null, { prune: 550, coinstatsindex: true }),
    true,
  )
})

test('an index enabled only by includeconf still blocks a pruned node', () => {
  assert.equal(
    snapshotBlockedOnNode(true, {
      'basic block filter index': { synced: true, best_block_height: 1 },
    }),
    true,
  )
  assert.equal(
    snapshotBlockedOnNode(true, {
      coinstatsindex: { synced: false, best_block_height: 0 },
    }),
    true,
  )
  assert.equal(
    snapshotBlockedOnNode(true, {
      txindex: { synced: true, best_block_height: 1 },
    }),
    false,
  )
  assert.equal(
    snapshotBlockedOnNode(false, {
      'basic block filter index': { synced: true, best_block_height: 1 },
    }),
    false,
  )
})
