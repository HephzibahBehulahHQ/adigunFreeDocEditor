# Website Google Drive files

This is the website's own integration, independent of ChatGPT connectors and the existing Adigun account backend. Existing passwords and account sessions are unchanged. No account token is reused for Google Drive.

The repository previously had no Google OAuth or Drive backend/configuration. A read-only check of the public `/api/cloud-config` endpoint returned HTTP 404 before this increment. New code cannot authorize a user's Google account until the website operator configures a real Google Cloud project.

## Required operator configuration

The Worker `/api/cloud-config` route exposes only these browser-public bindings:

- `GOOGLE_DRIVE_CLIENT_ID`: OAuth web-client ID. Add each actual website origin to its authorized JavaScript origins and configure the Google consent screen/test users or verification as Google requires.
- `GOOGLE_DRIVE_API_KEY`: browser-public Google Picker API key, restricted to the website's allowed HTTP referrers and the required Google APIs.
- `GOOGLE_DRIVE_APP_ID`: the Google Cloud project number used by Google Picker.

Enable the Drive API and Picker API for that existing Google project. No client secret belongs in the browser or this public configuration route. This increment does not create a paid service, change billing, bypass consent, or claim that production credentials already exist. Missing configuration produces an explicit unavailable state; missing picker fields leave the app-authorized list usable but disable the full chooser.

## Real permission and data paths

Google Identity Services requests only `https://www.googleapis.com/auth/drive.file`. The access token stays in module memory, is not persisted to browser storage, and is sent only to Google API requests. A separate Google consent window is required. Disconnect forgets the memory token and asks Google to revoke it.

The file list contains the latest 100 files created by or previously selected/shared with this app. Google Picker lets the user explicitly select another file and grant this app access. This is not a claim that `drive.file` lists the user's entire Drive. The chooser leaves native fullscreen so Google's external picker can remain visible.

Open retrieves authenticated metadata and real binary bytes; native Google Docs/Sheets/Slides are exported to DOCX/XLSX/PPTX. The returned browser `File` goes through the same root `openDocumentFile(File)` validators and editors as a laptop file. Binary downloads are streamed with a 32 MiB client bound; provider export limits and root format/subset limits still apply. Unsupported Google app types are refused.

Save accepts `{name,mimeType,bytes:Uint8Array}` and sends those actual bytes through the Drive multipart-upload API. It creates a new file in My Drive; no existing file is silently overwritten. Only an explicit Save button starts the upload. A completed Google API response with a valid file ID is required before showing confirmation. Native project payloads preserve the root's declared model; Office/PDF exports retain their existing supported subsets.

## Root component contract

`DriveFilesDialog` takes `mode: 'open' | 'save'`, optional `payload`, `onOpen(File)`, `onClose()`, and optional `onSaved(DriveFile)`. Root owns File-menu entry placement, current snapshot generation and editor handoff. Dialog cancellation aborts pending requests. Opening Google authorization and interacting with Picker require a real user gesture and Google's configured origin policy.

## Verification boundaries

`tests/cloud-config-worker.test.mjs` checks whitelist routing, no secret exposure, absent config, HEAD/method semantics and both Worker-first asset routes. `ui-rebuild/src/google-drive.test.ts` uses explicitly mocked HTTP responses to verify Drive API query/metadata/bounds/export/upload contracts; it does not prove a live Google OAuth consent or cloud upload. Real authenticated end-to-end testing remains blocked until operator configuration and a user Google consent are available. No fake login, cloud save or downloaded Office file is substituted.

## No Google project IDs: synced-folder alternative

The free Apache-2.0 `browser-fs-access` package is pinned at 0.39.0 (npm registry version/license verified). It opens the computer's actual file picker and saves through the File System Access API where supported, falling back to the browser's file-input/download mechanisms. This requires no Google client ID or app API key. An installed desktop Google Drive, OneDrive or Dropbox client may expose a synchronized folder in that picker; availability and subsequent synchronization depend on the user's computer/provider. This is not a direct website-to-Google account connection.

`openSyncedFolderFile(accept?:string[])` returns a real selected `File`, or `undefined` when the picker reports cancellation. Pass the file to the shared document-opening pipeline. `saveSyncedFolderFile({name,mimeType,bytes})` returns `{status:'written'}` only after a native filesystem write/close completes; `{status:'download-requested'}` means the legacy browser download was requested, with no confirmation of its location or completion; `{status:'cancelled'}` means the native picker reported cancellation. None confirms cloud synchronization. Native write failures propagate and must not clear document dirty state. Older browsers which do not report file-input cancellation cannot guarantee prompt cancellation notification.

`DriveFilesDialog` also accepts `onLocalOpen?` and `onLocalSave?` callbacks. Its synced-folder buttons are independent of Google configuration. Root owns these callbacks, snapshot generation, accepted-file validation and accurate result messages. The helper does not reuse an old filesystem handle or overwrite a file silently; the OS save picker determines the destination.

`tests/synced-folder-files.test.mjs` executes the real installed OSS package in isolated native/fallback capability contexts with explicitly mocked OS picker/write transport. It checks exact bytes, successful-write-only status, disk failure, cancellation, fallback status, real File handoff and unsafe-name refusal. This is not evidence that a particular computer has a sync client or that a cloud provider received a file.

## Free synced-folder alternative

The Apache-2.0 `browser-fs-access`0.39.0 package provides actual OS Open/Save dialogs, with a browser download fallback. File > Open from synced folder / Save to synced folder and the cloud dialog offer this independently of Google app identifiers. Installed Google Drive, OneDrive, Dropbox or other sync clients may expose their directories in the user's OS picker. A successful native write confirms the local file only; it does not prove a provider uploaded it. Downloads are reported as requests rather than confirmed disk writes. This is not a direct cloud-account connection. The package license is served at `/rebuild/licenses/browser-fs-access.LICENSE.txt`.

Research: Uppy Google Drive and its Picker still require the operator's Google app registration. Rclone's shared Google client ID is being retired during2026. Replacing the authorization SDK does not remove Google's authorization requirements. No borrowed app keys or paid hosted service are used.
