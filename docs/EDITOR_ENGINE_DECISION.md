# Editor engine decision

Docs uses Tiptap and ProseMirror for live editing. The browser loads a local bundle built from pinned packages. The independent versioned document model controls storage, sanitization and file export. Preserve migrations from older saved HTML.

Pagination displays approximate paper sheets without making the visual layout the file format. Comments remain anchored metadata, and supported tracked text revisions carry author and time through the model. Verify editor transactions, legacy saved documents and supported DOCX round trips when changing the schema, layout or review behavior.
