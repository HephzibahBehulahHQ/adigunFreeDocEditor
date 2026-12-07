# Classic compatibility account policy

The compatibility routes `/?classic` (public Overview, then its Studio), `sheets.html`, `slides.html`, `pdf.html` and `ai.html` use the same independent AdigunFreeDocEditor account service and product-scoped cookies as the rebuilt Studio. No account namespace, provider, signing key or project storage changes.

Opening the public Overview does not consume guest time. Entering a classic Studio, including a direct editor URL, requests the existing fixed server guest lease automatically. Only a finite positive lifetime bounded by the server's absolute deadline and reduced by request time unlocks editing. Active expiry uses monotonic performance time; a changed wall clock, stale signed-in response, reload, another tab or reentry cannot extend the original signed lease. On failure a fresh page stays locked; an already verified active lease continues only until its original deadline.

The native workspace, sibling editing controls and editing dialogs become inert at expiry. The account dialog, public Overview, official footer and public-help BOT retain their existing policy. Native projects, unsaved document content and worksheet state stay mounted. Registration remains separate from verified password-and-email-code sign-in. Account changes in another tab cause server revalidation; broadcast messages never carry authentication authority.

The staging script fingerprints the SDK module and stylesheet URLs from their exact bytes. The existing required workflow and sole publisher test the actual staged classic HTML through the real product Worker, with provider email/RPC delivery confined to an isolated loopback fixture. The test clock and fixture keys do not enter the public asset bundle. Existing complete Office and independent format checks remain required.

This policy does not add administrator revocation of individual cookie sessions or claim real mailbox delivery was exercised by synthetic provider tests. Public product-help Q&A keeps its existing consent and rate-limit policy; AI work is unchanged.
