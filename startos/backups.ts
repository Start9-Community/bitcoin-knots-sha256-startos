import { storeJson } from './fileModels/store.json'
import { sdk } from './sdk'

export const { createBackup, restoreInit } = sdk.setupBackups(async () =>
  sdk.Backups.ofVolumes('main')
    .setOptions({
      exclude: [
        '/blocks/',
        '/chainstate/',
        '/chainstate.old/',
        // A UTXO snapshot's chainstate, kept until background validation reaches its height.
        '/chainstate_snapshot/',
        // Download UTXO Snapshot's download (up to about 11 GiB), left behind if the service stopped mid-download.
        '/tmp/',
        '/indexes/',
        '/.cookie',
      ],
    })
    .addVolume('i2pd', {
      options: {
        delete: true,
        exclude: [
          // i2pd. router.info is derived from router.keys but kept: restoring keys
          // without it lands i2pd on a "malformed, creating new" path that emits one
          // Identity parse error per netDb entry before it recovers.
          '/data/addressbook/',
          '/data/certificates/',
          '/data/netDb/',
          '/data/peerProfiles/',
          '/data/tags/',
          '/data/i2pd.pid',
        ],
      },
    })
    // The restored volume has no chain, so the node syncs again from scratch:
    // the source node's snapshot and sync markers no longer describe it.
    .setPostRestore(async (effects) => {
      await storeJson.merge(effects, {
        snapshotInUse: false,
        fullySynced: false,
      })
    }),
)
