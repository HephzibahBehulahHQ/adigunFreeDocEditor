# Security and privacy

## Workspace ownership

Fresh workspaces start empty. Feature-test samples are explicit synthetic fixtures, never production Recent entries. A Guest workspace is not automatically adopted by a member. Signing in as another owner replaces private UI/editor instances; stale operations must not mutate the new owner's workspace.

Browser persistence uses AES-GCM under `adigun-private-workspace-v1:<scope>`. An encrypted envelope contains version, scope, IV and ciphertext; authenticated additional data binds it to the scoped storage key. The private payload can include live files, saved baselines, dirty IDs and open/active document state.

Member storage scope/key arrive from successful authenticated account responses and remain in memory. They are not persisted in localStorage or sessionStorage. Guest identity uses sessionStorage key `adigun-private-guest-identity-v1` with its random scope/key, while the encrypted payload is in localStorage. Guest keys stored in the same browser session are not protection against malicious same-origin scripts or a compromised browser profile.

Legacy browser records are untouched, never read as a fallback and never automatically assigned to an account. Malformed or unauthenticated vault content must not populate a workspace. Browser storage can be cleared or fail; export important work explicitly. Encryption does not make browser storage a remote backup.

## Access and providers

Guest trial expiry keeps the same Guest owner in a read-only workspace. Member expiry locks private UI; same-member reauthentication can recover that member's encrypted files with fresh editor instances. Sign-out and owner transitions must invalidate held actions and asynchronous persistence callbacks.

Account, cloud and existing AI routes use server configuration. Provider credentials must remain server-side. Cloud file access requires real provider configuration and user permission; no connected-service claim follows from a visible control. Network requests include account operations and configured provider actions. Do not upload document content merely to inspect a local file.

## Input and release safeguards

Keep file/resource bounds, sanitization, URL checks, source provenance and unsupported-format refusals. Do not weaken privacy tests, fake successful account responses in native account acceptance tests, or expose public test hooks. No software can promise zero vulnerabilities; review dependencies and affected boundaries when changing code.

Report suspected vulnerabilities privately to the repository owner without publishing credentials, document content or exploit details in public issues. Publication must follow [release gates](DEPLOYMENT.md).
