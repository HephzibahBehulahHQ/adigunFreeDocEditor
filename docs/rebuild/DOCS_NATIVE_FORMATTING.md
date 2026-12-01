# Docs native-formatting fidelity — bounded increment

This increment improves the application's own supported native HTML/JSON format. It is not a DOC/DOCX converter and does not claim general Office-file or arbitrary HTML/CSS compatibility.

## Changes

- Migrate the first preview's legacy FONT face/size/colour tags into structured span styles, retaining nested text/marks and honouring inline CSS precedence. Standard absolute/relative HTML size values retain their keyword intent with the normal HTML base size of 3; no BASEFONT document compatibility is claimed.
- Preserve supported paragraph/heading family, point/pixel size, colour, line height and simple legacy DIV/ALIGN paragraph information through the schema. Page-break DIVs are not converted into paragraphs.
- Font fields reflect the selection, including mixed values and imported custom families/sizes. Empty mixed fields do not silently substitute Calibri or a single point size.
- Grow/Shrink changes each selected text run separately, retaining its family/colour and differing sizes. Imported sizes outside the configured size list do not move in the opposite direction when a bound is reached.
- Existing highlight backgrounds are cleared when a new highlight is applied. The actual document body default is 11 pt, consistent with the requested ribbon default.
- Native-formatting code is identified in release metadata and the actual compiled font-control component. Production delivery verification checks both Docs-core and native-formatting markers.

## Evidence

Seven model tests and 23 editor tests pass. New cases cover legacy tags, CSS precedence, paragraph inheritance/alignment, keyword sizing, mixed selections, run-preserving font steps, bounds, custom font fields, and replacement highlight behaviour. The compiled-UI workflow imports a legacy native document, checks mixed/custom font fields and colour values, uses the actual Grow Font button, saves, and reopens the migrated content in a separate app instance.

DOM tests use no-layout fallbacks for CSS font keywords; they do not prove physical glyph/font availability, pixel geometry or exact typography in a user's browser. Real computed styles are used by the browser UI where available. Visual comparison remains unverified. Full style-gallery/dropdown details, remaining Docs tools and Office-file formats stay open in the global goal.
