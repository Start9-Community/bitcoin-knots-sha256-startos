# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

## This repo

- **Package id is `bitcoind`, not `knots-sha256`.** Bitcoin Core, Bitcoin Knots and this package are drop-in flavors of one package; the repo and directory are named after the product, the flavor is `#knotssha` (letters only — StartOS's exver grammar allows nothing else), but `effects` calls, dependents, and `start-cli` all take `bitcoind`.
- **The node comes from the Bitcoin Knots SHA256 release process, not from here.** `VERSION` in the manifest is the release string printed by `tools/cfg version` in the maintainer's private framework repo (run-book `docs/RUNBOOK.md` §9.1b); `assets/release-keys/` is a copy of that repo's `config/keys/maintainer.asc`. Bump them via `UPDATING.md`, never by hand-editing a fingerprint.
- **Port generic fixes from `Start9Labs/bitcoin-core-startos` `32.x`, never from `bitcoin-knots-prerdts-startos`**, which is being retired; do not port Core's pin, migrations, or release notes. `Start9-Community/bitcoin-roots-startos` is the reference for Knots-family flavor switches. Paul's companion fork `knots-prerdts-startos` is a different animal — own id, own ports, pruned by default — so its defaults are not this package's defaults.
- **Nothing imports this package yet.** Check both registries (Paul's and Start9's) before assuming otherwise.
- **Never drop a key from `store.json`'s shape because this flavor does not act on it.** All bitcoind flavors share one store, and dropping the declaration would discard another flavor's pending state on a switch.
- **`startos/i2pdLogFilter.ts` and `test/i2pdLogFilter.test.ts` are shared verbatim with `bitcoin-core-startos` and the Knots repos** — edit all the trees together. `npm test` runs the suite; the Makefile's `TS_CHECK` and CI (`.github/workflows/check.yml`) run `npx tsc --noEmit` and `npm test`, so `make` and CI gate on it. The drop list is keyed to the pinned i2pd image's exact message wording; read UPDATING.md's i2pd section before bumping that image.
- **Keep host ids, ports and action ids identical to `bitcoin-core-startos`.** Dependents build against Core's `utils` and drive `autoconfig` by id, then run against whichever flavor is installed.
- **`fullConfigSpec` has three hand-maintained halves and no exhaustiveness check.** A new setting must be added to `shape`, `fileToForm`, and `formToFile` in `startos/fileModels/bitcoin.conf.ts` — TypeScript will not tell you one is missing. Then select it in one of the four config actions' `filter({…})`; a field no action selects is unreachable from the UI.
- **Use `walletVisibility` for every Wallet-group action.** An unconfirmed RPC capability never enables an action.
- **Keep `bitcoin.conf` on its own verbatim writer, never `FileHelper.ini`** — the `ini` writer quotes any value containing `=` or starting with `[` and escapes `;` and `#`, and bitcoind keeps the quotes and backslashes. Give a new text field `confValuePattern`: the writer omits a value holding `#` or a line break.
- **`setInterfaces` must not drop RPC and peer along with the conf.** Only the ZMQ binding and the I2P export read `bitcoin.conf`; an early return on a null read de-exports every interface, and every dependent that watches this host sees them all vanish at once. A torn write is a real way to read null (Start9Labs/start-technologies#3668).
- **Never export an interface on the `zmq`, `rpc-local`, or `peer-local` hosts, or on the peer host's onion-relay port.** Exporting one puts the binding on the LAN by default, and none of them may reach it (unauthenticated REST and ZeroMQ, whitelisted p2p); dependents resolve them with `getBridgeAddress`, which needs no interface.
- **Leave a switch away only to Bitcoin Core of the same major.** `migrations.other` carries a `down` on `^32` alone; an older line or Knots 29.3 cannot take 32.x data.
