# Security and privacy

Docs, Sheets and Slides save editable work in browser storage on the current device. Editor imports and exports run locally. DOCX imports use archive limits, an HTML allow-list and URL restrictions. PDF OCR runs in the browser. PDF redaction exports flattened pages, and the source file remains separate.

When configured, email-code sign-in sends the account email and verification data to the identity service through the production Worker. This account layer does not sync editor files. Adigun BOT submits user-entered chat text to the Worker after consent. AI Drafts sends the approved prompt to its configured relay. Editor contents are included only when supplied as part of a submitted prompt.

Store account, AI and deployment credentials in server or provider secret settings. Keep local environment files, key material and browser verification profiles out of Git. Private source repository visibility and public website access are separate settings.
