# PDF command status

Every catalog placement is listed separately; menu visibility is not full functionality. AI work is paused. Highlight supports genuine selected-text geometry plus a distinct area-drag fallback; Underline/StrikeOut use selected text. Sticky-note placement/readback/text editing/removal are connected. Existing area annotation modification/deletion and full WPS visual parity remain open. No signed-form preservation guarantee.

Evidence: unit tests, actual-browser annotation workflow, independent pypdf reader (see JSON). Production delivery is coordinated separately by root.

|Tab|Group|Command / submenu path|Status|Scope / gap|
|---|---|---|---|---|
|Home|Hand & Select|Hand Tool|working|Connected local workflow; bounded declared subset only.|
|Home|Hand & Select|Select Text|working|Real PDF.js pointer selection and native copy at zoom/all right-angle rotations; per-document session mode. No OCR/content editing;30000 text runs/page.|
|Home|Hand & Select|Screenshot|working|Connected local workflow; bounded declared subset only.|
|Home|View & Zoom|Zoom Out|working|Connected local workflow; bounded declared subset only.|
|Home|View & Zoom|Zoom Percentage|working|Connected local workflow; bounded declared subset only.|
|Home|View & Zoom|Zoom In|working|Connected local workflow; bounded declared subset only.|
|Home|View & Zoom|Actual Size|working|Connected local workflow; bounded declared subset only.|
|Home|View & Zoom|Fit Width|working|Connected local workflow; bounded declared subset only.|
|Home|View & Zoom|Fit Page|working|Connected local workflow; bounded declared subset only.|
|Home|View & Zoom|Single Page|partial|Existing single-page renderer; no alternative layout switch.|
|Home|View & Zoom|Continuous Scroll|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Home|View & Zoom|Two-Page View|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Home|Rotate|Rotate Left|working|Connected local workflow; bounded declared subset only.|
|Home|Rotate|Rotate Right|working|Connected local workflow; bounded declared subset only.|
|Home|Quick Annotate & Convert|Highlight|working|Standard selected-text geometry,100regions/operation, all4 highlight colors/swatches; Highlight retains explicit area-drag fallback; existing markup editing unavailable.|
|Home|Quick Annotate & Convert|Highlight → Yellow|working|Standard selected-text geometry,100regions/operation, all4 highlight colors/swatches; Highlight retains explicit area-drag fallback; existing markup editing unavailable.|
|Home|Quick Annotate & Convert|Highlight → Green|working|Standard selected-text geometry,100regions/operation, all4 highlight colors/swatches; Highlight retains explicit area-drag fallback; existing markup editing unavailable.|
|Home|Quick Annotate & Convert|Highlight → Pink|working|Standard selected-text geometry,100regions/operation, all4 highlight colors/swatches; Highlight retains explicit area-drag fallback; existing markup editing unavailable.|
|Home|Quick Annotate & Convert|Highlight → Blue|working|Standard selected-text geometry,100regions/operation, all4 highlight colors/swatches; Highlight retains explicit area-drag fallback; existing markup editing unavailable.|
|Home|Quick Annotate & Convert|Underline|working|Standard selected-text geometry,100regions/operation, all4 highlight colors/swatches; Highlight retains explicit area-drag fallback; existing markup editing unavailable.|
|Home|Quick Annotate & Convert|Add Text|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Home|Quick Annotate & Convert|Add Comment|partial|Standard PDF Text sticky notes: placement, bounded Unicode comments, readback/edit/remove, binary undo/redo and native/PDF/laptop save; movement unavailable. Existing rich RC removed on plain edit; removal is not secure erasure.|
|Home|Quick Annotate & Convert|PDF to Word|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Home|Quick Annotate & Convert|PDF to Excel|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Home|Quick Annotate & Convert|PDF to PPT|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Home|Source PDF|Open PDF|working|Connected local workflow; bounded declared subset only.|
|Home|Source PDF|Download Original PDF|working|Connected local workflow; bounded declared subset only.|
|Comment|Text Markup|Highlight|working|Standard selected-text geometry,100regions/operation, all4 highlight colors/swatches; Highlight retains explicit area-drag fallback; existing markup editing unavailable.|
|Comment|Text Markup|Highlight → Yellow|working|Standard selected-text geometry,100regions/operation, all4 highlight colors/swatches; Highlight retains explicit area-drag fallback; existing markup editing unavailable.|
|Comment|Text Markup|Highlight → Green|working|Standard selected-text geometry,100regions/operation, all4 highlight colors/swatches; Highlight retains explicit area-drag fallback; existing markup editing unavailable.|
|Comment|Text Markup|Highlight → Pink|working|Standard selected-text geometry,100regions/operation, all4 highlight colors/swatches; Highlight retains explicit area-drag fallback; existing markup editing unavailable.|
|Comment|Text Markup|Highlight → Blue|working|Standard selected-text geometry,100regions/operation, all4 highlight colors/swatches; Highlight retains explicit area-drag fallback; existing markup editing unavailable.|
|Comment|Text Markup|Underline|working|Standard selected-text geometry,100regions/operation, all4 highlight colors/swatches; Highlight retains explicit area-drag fallback; existing markup editing unavailable.|
|Comment|Text Markup|Strikethrough|working|Standard selected-text geometry,100regions/operation, all4 highlight colors/swatches; Highlight retains explicit area-drag fallback; existing markup editing unavailable.|
|Comment|Text Markup|Squiggly|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Comment|Notes & Drawing|Sticky Note|partial|Standard PDF Text sticky notes: placement, bounded Unicode comments, readback/edit/remove, binary undo/redo and native/PDF/laptop save; movement unavailable. Existing rich RC removed on plain edit; removal is not secure erasure.|
|Comment|Notes & Drawing|Freehand Draw (Ink)|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Comment|Notes & Drawing|Eraser|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Comment|Drawing & Stamps|Shapes|partial|Menu opens; child capabilities remain individually listed.|
|Comment|Drawing & Stamps|Shapes → Line|unavailable|Source-backed visible choice/settings; persistent processing remains unavailable.|
|Comment|Drawing & Stamps|Shapes → Arrow|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Comment|Drawing & Stamps|Shapes → Rectangle|partial|Standard vector Square annotation; drawing only, existing annotation movement/editing unavailable.|
|Comment|Drawing & Stamps|Shapes → Oval|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Comment|Drawing & Stamps|Shapes → Polygon|unavailable|Source-backed visible choice/settings; persistent processing remains unavailable.|
|Comment|Drawing & Stamps|Shapes → Cloud|unavailable|Source-backed visible choice/settings; persistent processing remains unavailable.|
|Comment|Drawing & Stamps|Shapes → Customize Shape|unavailable|Source-backed visible choice/settings; persistent processing remains unavailable.|
|Comment|Drawing & Stamps|Stamp|partial|Menu opens; child capabilities remain individually listed.|
|Comment|Drawing & Stamps|Stamp → Approved|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Comment|Drawing & Stamps|Stamp → Confidential|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Comment|Drawing & Stamps|Stamp → Draft|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Edit|Content|Edit Text & Images|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Edit|Content|Add Text|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Edit|Content|Add Image|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Edit|Content|Link|partial|Documented submenu and settings visible; PDF hyperlink creation/removal unavailable.|
|Edit|Content|Link → Add/Edit Link|unavailable|Source-backed visible choice/settings; persistent processing remains unavailable.|
|Edit|Content|Link → Remove All Links|unavailable|Source-backed visible choice/settings; persistent processing remains unavailable.|
|Edit|Content|Stamp|partial|Documented presets/custom-stamp route visible; persistent stamp processing unavailable. Preset list limited to visible authoritative screenshot.|
|Edit|Content|Stamp → Add Custom Stamp|unavailable|Source-backed visible stamp choice/settings; persistent stamp processing remains unavailable.|
|Edit|Content|Stamp → Witness|unavailable|Source-backed visible stamp choice/settings; persistent stamp processing remains unavailable.|
|Edit|Content|Stamp → Sign Here|unavailable|Source-backed visible stamp choice/settings; persistent stamp processing remains unavailable.|
|Edit|Content|Stamp → Initial Here|unavailable|Source-backed visible stamp choice/settings; persistent stamp processing remains unavailable.|
|Edit|Content|Stamp → Check Mark|unavailable|Source-backed visible stamp choice/settings; persistent stamp processing remains unavailable.|
|Edit|Content|Stamp → Cross Mark|unavailable|Source-backed visible stamp choice/settings; persistent stamp processing remains unavailable.|
|Edit|Content|Stamp → Approved|unavailable|Source-backed visible stamp choice/settings; persistent stamp processing remains unavailable.|
|Edit|Content|Stamp → Not Approved|unavailable|Source-backed visible stamp choice/settings; persistent stamp processing remains unavailable.|
|Edit|Content|Stamp → Void|unavailable|Source-backed visible stamp choice/settings; persistent stamp processing remains unavailable.|
|Edit|Page Design|Crop Page|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Edit|Page Design|Watermark|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Edit|Page Design|Header & Footer|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Edit|Page Design|Background|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Page|Organize Pages|Insert Pages|partial|Menu opens; child capabilities remain individually listed.|
|Page|Organize Pages|Insert Pages → Insert Blank Page After Current|working|Connected local workflow; bounded declared subset only.|
|Page|Organize Pages|Insert Pages → Insert Pages from PDF|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Page|Organize Pages|Delete Pages|partial|Current page only, not multi-page selection.|
|Page|Organize Pages|Extract Pages|working|Connected local workflow; bounded declared subset only.|
|Page|Organize Pages|Split PDF|working|Connected local workflow; bounded declared subset only.|
|Page|Organize Pages|Merge PDF|working|Connected local workflow; bounded declared subset only.|
|Page|Page Settings|Rotate Pages|partial|Menu opens; child capabilities remain individually listed.|
|Page|Page Settings|Rotate Pages → Rotate Current Page Left|working|Connected local workflow; bounded declared subset only.|
|Page|Page Settings|Rotate Pages → Rotate Current Page Right|working|Connected local workflow; bounded declared subset only.|
|Page|Page Settings|Page Number|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Protect|Security|Encrypt with Password|partial|Source-backed password/permission draft settings visible; Apply disabled. No encryption or security enforcement; drafts cleared on close.|
|Protect|Security|Signature|partial|Menu opens; child capabilities remain individually listed.|
|Protect|Security|Signature → Draw Signature|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Protect|Security|Signature → Type Signature|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Protect|Security|Redact|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Convert|Convert to Office|PDF to Word|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Convert|Convert to Office|PDF to Excel|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Convert|Convert to Office|PDF to PPT|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Convert|Convert to Image|PDF to Image|partial|Menu opens; child capabilities remain individually listed.|
|Convert|Convert to Image|PDF to Image → Current Page to PNG|working|Connected local workflow; bounded declared subset only.|
|Convert|Convert to Image|PDF to Image → Current Page to JPG|working|Connected local workflow; bounded declared subset only.|
|Convert|Convert to Image|PDF to Image → All Pages to Images|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Tools|PDF Files|Open PDF|working|Connected local workflow; bounded declared subset only.|
|Tools|PDF Files|Download Original PDF|working|Connected local workflow; bounded declared subset only.|
|Tools|Page Tools|Merge PDF|working|Connected local workflow; bounded declared subset only.|
|Tools|Page Tools|Split PDF|working|Connected local workflow; bounded declared subset only.|
|Tools|Page Tools|Extract Pages|working|Connected local workflow; bounded declared subset only.|
|Tools|Navigation|Thumbnails|working|Connected local workflow; bounded declared subset only.|
|Tools|Navigation|First Page|working|Connected local workflow; bounded declared subset only.|
|Tools|Navigation|Previous Page|working|Connected local workflow; bounded declared subset only.|
|Tools|Navigation|Next Page|working|Connected local workflow; bounded declared subset only.|
|Tools|Navigation|Last Page|working|Connected local workflow; bounded declared subset only.|
|Fill & Sign||Edit Form|partial|Source-backed contextual Form Editing activation and Exit; no persistent form insertion or property engine.|
|Fill & Sign|Fill|Add Text|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Fill & Sign|Fill|Check Mark|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Fill & Sign|Fill|Cross Mark|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Fill & Sign|Fill|Date|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Fill & Sign|Sign|Initials|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Fill & Sign|Sign|Signature|partial|Menu opens; child capabilities remain individually listed.|
|Fill & Sign|Sign|Signature → Draw Signature|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Fill & Sign|Sign|Signature → Type Signature|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Premium|Export & Recognition|PDF to Image|partial|Menu opens; child capabilities remain individually listed.|
|Premium|Export & Recognition|PDF to Image → Current Page to PNG|working|Connected local workflow; bounded declared subset only.|
|Premium|Export & Recognition|PDF to Image → Current Page to JPG|working|Connected local workflow; bounded declared subset only.|
|Premium|Export & Recognition|Image to Text|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Premium|Export & Recognition|Screenshot and OCR|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Premium|Export & Recognition|Output Conversion|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Premium|Adigun AI Tools|AI Proofreading|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Premium|Adigun AI Tools|Parallel Translate|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Premium|Adigun AI Tools|Summarize PDF|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Adigun AI|Read with Adigun AI|Summarize PDF|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Adigun AI|Read with Adigun AI|Extract Key Points|unavailable|Required processing or interaction engine not implemented; AI paused.|
|Adigun AI|Read with Adigun AI|Translate Page|unavailable|Required processing or interaction engine not implemented; AI paused.|
