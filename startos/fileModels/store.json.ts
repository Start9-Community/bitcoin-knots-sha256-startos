import { FileHelper, T, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

export const shape = z.looseObject({
  reindexBlockchain: z.boolean().catch(false),
  reindexChainstate: z.boolean().catch(false),
  fullySynced: z.boolean().catch(false),
  snapshotInUse: z.boolean().catch(false),
  /** Wallet that the Wallet-group Actions operate on. Defaults to the
   *  historical hardcoded wallet name so existing installs are unchanged. */
  selectedWallet: z.string().catch('coin'),
  reattachPeerOnions: z.boolean().catch(false),
  enableIpc: z.boolean().catch(false),
  /** The one-time 32.x datacarriercost step (1 -> 2) has run, or this install started at 2 (decisions/0027). */
  datacarriercost32: z.boolean().catch(false),
  /** The running node is pruned with a snapshot-blocking index; null until probed this run. */
  snapshotBlockedByNode: z.boolean().nullable().catch(null),
  /** The running node serves wallet RPCs; null until probed this run. */
  walletRpcAvailable: z.boolean().nullable().catch(null),
})

export const storeJson = FileHelper.json(
  {
    base: sdk.volumes.main,
    subpath: '/store.json',
  },
  shape,
)

/** A queued full reindex supersedes a queued chainstate rebuild. */
export const queueReindex = (
  effects: T.Effects,
  mode: 'blockchain' | 'chainstate',
) =>
  storeJson.merge(effects, {
    ...(mode === 'blockchain'
      ? { reindexBlockchain: true, reindexChainstate: false }
      : { reindexChainstate: true }),
    fullySynced: false,
  })

/**
 * Queues a reindex and restarts a running service. A service a task holds
 * stopped starts on its own once the task clears. Returns whether it restarted.
 */
export const scheduleReindex = async (
  effects: T.Effects,
  mode: 'blockchain' | 'chainstate',
): Promise<boolean> => {
  await queueReindex(effects, mode)
  const status = await sdk.getStatus(effects).once()
  if (!status?.started || status.desired.main !== 'running') return false
  await sdk.restart(effects)
  return true
}
