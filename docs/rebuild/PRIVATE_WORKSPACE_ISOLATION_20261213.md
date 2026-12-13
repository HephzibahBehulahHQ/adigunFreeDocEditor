# Private workspace isolation — 13 December 2026

The former Recent list included hardcoded synthetic filenames. Remove those production records rather than exposing sample entries as personal files. Separately, the previous browser file bucket was not account scoped.

## Storage and lifecycle

- Fresh guest contexts begin empty across Home, Docs, Sheets, Slides, PDF and Tools.
- Guest identity is isolated per browser tab. Verified member identity is supplied by the account Worker; account keys remain in memory and the sealed server cookie, never browser persistent storage.
- Workspace payloads use AES-256-GCM with random IVs and scope-bound authenticated data. Wrong keys, malformed envelopes and tampering fail closed.
- Logout and owner changes destroy open editors, history, tools state and provider authorizations. Pending writes and provider callbacks cannot publish into another owner.
- Existing unscoped browser records remain untouched and are never automatically assigned to a guest or member.
- Legacy editor URLs enter the fresh workspace, preserving authentication without retaining the shared legacy editor entry.

## Evidence

Production build at 87ebd1c passed real loopback Worker account A/B browser acceptance: separate fresh contexts were empty; A imported and saved four native documents; independent Python authenticated decryption verified the ciphertext payload; B began empty and retained only B data; returning A recovered only A data. Logout cleared tabs, editors and Markdown tool state. A delayed save could not modify B ciphertext or acknowledge B edits. No account key or private filename/content was persisted in plaintext. Legacy sentinel storage was not read or changed. Browser page errors were empty.

The required CI gates include this unseeded acceptance and vault/account identity tests. Explicit synthetic fixtures exist only in tests. Production publication must additionally pass regression checks and live source/asset verification; this record is not a claim that the change is already deployed.
