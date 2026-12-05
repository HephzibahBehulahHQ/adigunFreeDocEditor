/** Owner screenshot inventory. Catalog presence is not an implementation/support claim. */
import type {OfficeRibbonGroup,OfficeRibbonItem} from './OfficeRibbon';
export type DocsRibbonItem = OfficeRibbonItem & { evidence?: "screenshot" | "specification" | "existing-control"; referenceGap?:string };
export const docsRibbonTabs = ["Home", "Insert", "Page Layout", "References", "Review", "View", "Tools", "Premium", "Adigun AI"] as const;
export type DocsRibbonTab = typeof docsRibbonTabs[number];
export const docsRibbonCatalog: Record<DocsRibbonTab, OfficeRibbonGroup[]> = {
  "Home": [
    {
      "id": "docs.home.clipboard",
      "label": "Clipboard",
      "items": [
        {
          "id": "docs.home.format-painter",
          "label": "Format Painter",
          "icon": "Paintbrush",
          "size": "large"
        },
        {
          "id": "docs.home.paste",
          "label": "Paste",
          "icon": "ClipboardPaste",
          "size": "large",
          "kind": "split",
          "control": "paste",
          "children": [
            {
              "id": "docs.home.paste.keep-source",
              "label": "Keep Source",
              "icon": "FileText"
            },
            {
              "id": "docs.home.paste.merge-formatting",
              "label": "Merge Formatting",
              "icon": "FileText"
            },
            {
              "id": "docs.home.paste.keep-text-only",
              "label": "Keep Text Only",
              "icon": "FileText"
            }
          ]
        },
        {
          "id": "docs.home.cut",
          "label": "Cut",
          "icon": "Scissors",
          "size": "large"
        },
        {
          "id": "docs.home.copy",
          "label": "Copy",
          "icon": "Copy",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.home.font",
      "label": "Font",
      "items": [
        {
          "id": "docs.home.font-family",
          "label": "Font Family",
          "icon": "Type",
          "size": "small",
          "kind": "split",
          "control": "font-family",
          "children": [
            {
              "id": "docs.home.font-family.calibri",
              "label": "Calibri",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-family.arial",
              "label": "Arial",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-family.times-new-roman",
              "label": "Times New Roman",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-family.inter",
              "label": "Inter",
              "icon": "FileText"
            }
          ]
        },
        {
          "id": "docs.home.font-size",
          "label": "Font Size",
          "icon": "Type",
          "size": "small",
          "kind": "split",
          "control": "font-size",
          "children": [
            {
              "id": "docs.home.font-size.8",
              "label": "8",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-size.9",
              "label": "9",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-size.10",
              "label": "10",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-size.11",
              "label": "11",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-size.12",
              "label": "12",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-size.14",
              "label": "14",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-size.16",
              "label": "16",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-size.18",
              "label": "18",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-size.20",
              "label": "20",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-size.24",
              "label": "24",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-size.28",
              "label": "28",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-size.36",
              "label": "36",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-size.48",
              "label": "48",
              "icon": "FileText"
            },
            {
              "id": "docs.home.font-size.72",
              "label": "72",
              "icon": "FileText"
            }
          ]
        },
        {
          "id": "docs.home.grow-font",
          "label": "Grow Font",
          "icon": "FileText",
          "size": "small"
        },
        {
          "id": "docs.home.shrink-font",
          "label": "Shrink Font",
          "icon": "FileText",
          "size": "small"
        },
        {
          "id": "docs.home.change-case",
          "label": "Change Case",
          "icon": "FileText",
          "size": "small",
          "kind": "split",
          "control": "change-case",
          "children": [
            {
              "id": "docs.home.change-case.sentence-case",
              "label": "Sentence case",
              "icon": "FileText"
            },
            {
              "id": "docs.home.change-case.lowercase",
              "label": "lowercase",
              "icon": "FileText"
            },
            {
              "id": "docs.home.change-case.uppercase",
              "label": "UPPERCASE",
              "icon": "FileText"
            },
            {
              "id": "docs.home.change-case.capitalize-each-word",
              "label": "Capitalize Each Word",
              "icon": "FileText"
            },
            {
              "id": "docs.home.change-case.toggle-case",
              "label": "tOGGLE cASE",
              "icon": "FileText"
            }
          ]
        },
        {
          "id": "docs.home.clear-formatting",
          "label": "Clear Formatting",
          "icon": "FileText",
          "size": "small"
        },
        {
          "id": "docs.home.bold",
          "label": "Bold",
          "icon": "Bold",
          "size": "small"
        },
        {
          "id": "docs.home.italic",
          "label": "Italic",
          "icon": "Italic",
          "size": "small"
        },
        {
          "id": "docs.home.underline",
          "label": "Underline",
          "icon": "Underline",
          "size": "small",
          "kind": "split"
        },
        {
          "id": "docs.home.strikethrough",
          "label": "Strikethrough",
          "icon": "FileText",
          "size": "small",
          "kind": "split"
        },
        {
          "id": "docs.home.subscript",
          "label": "Subscript",
          "icon": "Subscript",
          "size": "small"
        },
        {
          "id": "docs.home.superscript",
          "label": "Superscript",
          "icon": "Superscript",
          "size": "small",
          "kind": "split"
        },
        {
          "id": "docs.home.text-effects-unverified-tooltip",
          "label": "Text Effects (unverified tooltip)",
          "icon": "FileText",
          "size": "small",
          "kind": "split"
        },
        {
          "id": "docs.home.text-highlight-color",
          "label": "Text Highlight Color",
          "icon": "FileText",
          "size": "small",
          "kind": "split",
          "control": "highlight-color"
        },
        {
          "id": "docs.home.font-color",
          "label": "Font Color",
          "icon": "FileText",
          "size": "small",
          "kind": "split",
          "control": "font-color"
        },
        {
          "id": "docs.home.text-border-icon-unverified-tooltip",
          "label": "Text border icon (unverified tooltip)",
          "icon": "FileText",
          "size": "small"
        }
      ]
    },
    {
      "id": "docs.home.paragraph",
      "label": "Paragraph",
      "items": [
        {
          "id": "docs.home.bullets",
          "label": "Bullets",
          "icon": "FileText",
          "size": "small",
          "kind": "split"
        },
        {
          "id": "docs.home.numbering",
          "label": "Numbering",
          "icon": "FileText",
          "size": "small",
          "kind": "split"
        },
        {
          "id": "docs.home.multilevel-list",
          "label": "Multilevel List",
          "icon": "ListTree",
          "size": "small"
        },
        {
          "id": "docs.home.decrease-indent",
          "label": "Decrease Indent",
          "icon": "FileText",
          "size": "small"
        },
        {
          "id": "docs.home.increase-indent",
          "label": "Increase Indent",
          "icon": "FileText",
          "size": "small"
        },
        {
          "id": "docs.home.character-spacing-icon-unverified-tooltip",
          "label": "Character spacing icon (unverified tooltip)",
          "icon": "FileText",
          "size": "small",
          "kind": "split"
        },
        {
          "id": "docs.home.horizontal-arrows-icon-unverified-tooltip",
          "label": "Horizontal arrows icon (unverified tooltip)",
          "icon": "FileText",
          "size": "small",
          "kind": "split"
        },
        {
          "id": "docs.home.sort-icon-unverified-tooltip",
          "label": "Sort icon (unverified tooltip)",
          "icon": "FileText",
          "size": "small",
          "kind": "split"
        },
        {
          "id": "docs.home.ruler-icon-unverified-tooltip",
          "label": "Ruler icon (unverified tooltip)",
          "icon": "FileText",
          "size": "small"
        },
        {
          "id": "docs.home.align-left",
          "label": "Align Left",
          "icon": "AlignLeft",
          "size": "small"
        },
        {
          "id": "docs.home.center",
          "label": "Center",
          "icon": "AlignCenter",
          "size": "small"
        },
        {
          "id": "docs.home.align-right",
          "label": "Align Right",
          "icon": "AlignRight",
          "size": "small"
        },
        {
          "id": "docs.home.justify",
          "label": "Justify",
          "icon": "AlignJustify",
          "size": "small"
        },
        {
          "id": "docs.home.distributed-alignment",
          "label": "Distributed Alignment",
          "icon": "FileText",
          "size": "small"
        },
        {
          "id": "docs.home.line-paragraph-spacing",
          "label": "Line & Paragraph Spacing",
          "icon": "FileText",
          "size": "small",
          "kind": "split",
          "control": "paragraph-spacing",
          "children": [
            {
              "id": "docs.home.line-paragraph-spacing.1",
              "label": "1",
              "icon": "FileText"
            },
            {
              "id": "docs.home.line-paragraph-spacing.1-15",
              "label": "1.15",
              "icon": "FileText"
            },
            {
              "id": "docs.home.line-paragraph-spacing.1-5",
              "label": "1.5",
              "icon": "FileText"
            },
            {
              "id": "docs.home.line-paragraph-spacing.2",
              "label": "2",
              "icon": "FileText"
            },
            {
              "id": "docs.home.line-paragraph-spacing.2-5",
              "label": "2.5",
              "icon": "FileText"
            },
            {
              "id": "docs.home.line-paragraph-spacing.3",
              "label": "3",
              "icon": "FileText"
            },
            {
              "id": "docs.home.line-paragraph-spacing.custom-multiple",
              "label": "Custom multiple",
              "icon": "FileText"
            },
            {
              "id": "docs.home.line-paragraph-spacing.before-pt",
              "label": "Before (pt)",
              "icon": "FileText"
            },
            {
              "id": "docs.home.line-paragraph-spacing.after-pt",
              "label": "After (pt)",
              "icon": "FileText"
            },
            {
              "id": "docs.home.line-paragraph-spacing.apply-spacing",
              "label": "Apply spacing",
              "icon": "FileText"
            },
            {
              "id": "docs.home.line-paragraph-spacing.use-style-defaults",
              "label": "Use style defaults",
              "icon": "FileText"
            }
          ]
        },
        {
          "id": "docs.home.shading",
          "label": "Shading",
          "icon": "FileText",
          "size": "small",
          "kind": "split",
          "control": "shading"
        },
        {
          "id": "docs.home.borders",
          "label": "Borders",
          "icon": "FileText",
          "size": "small",
          "kind": "split",
          "control": "borders"
        }
      ]
    },
    {
      "id": "docs.home.styles",
      "label": "Styles",
      "items": [
        {
          "id": "docs.home.normal",
          "label": "Normal",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.home.heading-1",
          "label": "Heading 1",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.home.styles-gallery",
          "label": "Styles Gallery",
          "icon": "FileText",
          "size": "large",
          "kind": "split",
          "control": "styles",
          "children": [
            {
              "id": "docs.home.styles-gallery.normal",
              "label": "Normal",
              "icon": "FileText"
            },
            {
              "id": "docs.home.styles-gallery.no-spacing",
              "label": "No Spacing",
              "icon": "FileText"
            },
            {
              "id": "docs.home.styles-gallery.heading-1",
              "label": "Heading 1",
              "icon": "FileText"
            },
            {
              "id": "docs.home.styles-gallery.heading-2",
              "label": "Heading 2",
              "icon": "FileText"
            },
            {
              "id": "docs.home.styles-gallery.heading-3",
              "label": "Heading 3",
              "icon": "FileText"
            },
            {
              "id": "docs.home.styles-gallery.title",
              "label": "Title",
              "icon": "FileText"
            },
            {
              "id": "docs.home.styles-gallery.subtitle",
              "label": "Subtitle",
              "icon": "FileText"
            }
          ]
        }
      ]
    },
    {
      "id": "docs.home.editing",
      "label": "Editing",
      "items": [
        {
          "id": "docs.home.find-and-replace",
          "label": "Find and Replace",
          "icon": "FileText",
          "size": "large",
          "kind": "split",
          "children": [
            {
              "id": "docs.home.find-and-replace.find",
              "label": "Find",
              "icon": "FileText"
            },
            {
              "id": "docs.home.find-and-replace.replace",
              "label": "Replace",
              "icon": "FileText"
            }
          ]
        },
        {
          "id": "docs.home.ai-spell-check",
          "label": "AI Spell Check",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.home.parallel-translate",
          "label": "Parallel Translate",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.home.select",
          "label": "Select",
          "icon": "FileText",
          "size": "large",
          "kind": "split",
          "control": "select",
          "children": [
            {
              "id": "docs.home.select.select-all",
              "label": "Select All",
              "icon": "FileText"
            },
            {
              "id": "docs.home.select.select-current-paragraph",
              "label": "Select Current Paragraph",
              "icon": "FileText"
            },
            {
              "id": "docs.home.select.select-current-table",
              "label": "Select Current Table",
              "icon": "FileText"
            },
            {
              "id": "docs.home.select.clear-selection",
              "label": "Clear Selection",
              "icon": "FileText"
            }
          ]
        },
        {
          "id": "docs.home.select-translate",
          "label": "Select & Translate",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.home.ai-formatting",
      "label": "AI formatting",
      "items": [
        {
          "id": "docs.home.ai-formatting",
          "label": "AI Formatting",
          "icon": "Sparkles",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.home.document-formatting-icon-unverified-tooltip",
          "label": "Document formatting icon (unverified tooltip)",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.home.overlapping-pages-icon-unverified-tooltip",
          "label": "Overlapping pages icon (unverified tooltip)",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        }
      ]
    }
  ],
  "Insert": [
    {
      "id": "docs.insert.pages",
      "label": "Pages",
      "items": [
        {
          "id": "docs.insert.blank-page",
          "label": "Blank Page",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.insert.cover-page",
          "label": "Cover Page",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.insert.breaks",
          "label": "Breaks",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.insert.page-number",
          "label": "Page Number",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.insert.header-footer",
          "label": "Header & Footer",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.insert.tables",
      "label": "Tables",
      "items": [
        {
          "id": "docs.insert.table",
          "label": "Table",
          "icon": "Table",
          "size": "large",
          "kind": "split",
          "children": [
            {
              "id": "docs.insert.table.table-grid-1-10-columns-1-8-rows",
              "label": "Table grid (1\u201310 columns \u00d7 1\u20138 rows)",
              "icon": "FileText"
            }
          ]
        }
      ]
    },
    {
      "id": "docs.insert.illustrations",
      "label": "Illustrations",
      "items": [
        {
          "id": "docs.insert.pictures",
          "label": "Pictures",
          "icon": "Image",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.insert.document",
          "label": "Document",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.insert.screenshot",
          "label": "Screenshot",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.insert.shapes",
          "label": "Shapes",
          "icon": "Shapes",
          "size": "large",
          "kind": "split",
          "children": [
            {
              "id": "docs.insert.shapes.lines",
              "label": "Lines",
              "icon": "FileText"
            },
            {
              "id": "docs.insert.shapes.rectangles",
              "label": "Rectangles",
              "icon": "FileText"
            },
            {
              "id": "docs.insert.shapes.arrows",
              "label": "Arrows",
              "icon": "FileText"
            },
            {
              "id": "docs.insert.shapes.callouts",
              "label": "Callouts",
              "icon": "FileText"
            }
          ]
        },
        {
          "id": "docs.insert.icons",
          "label": "Icons",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.insert.text-and-charts",
      "label": "Text and charts",
      "items": [
        {
          "id": "docs.insert.text-box",
          "label": "Text Box",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.insert.wordart",
          "label": "WordArt",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.insert.chart",
          "label": "Chart",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.insert.adigun-art",
          "label": "Adigun Art",
          "icon": "Shapes",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.insert.symbols",
      "label": "Symbols",
      "items": [
        {
          "id": "docs.insert.symbol",
          "label": "Symbol",
          "icon": "Omega",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.insert.equation",
          "label": "Equation",
          "icon": "Sigma",
          "size": "large",
          "kind": "split"
        }
      ]
    },
    {
      "id": "docs.insert.comments",
      "label": "Comments",
      "items": [
        {
          "id": "docs.insert.comment",
          "label": "Comment",
          "icon": "MessageSquare",
          "size": "large"
        },
        {
          "id": "docs.insert.envelopes",
          "label": "Envelopes",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.insert.links",
      "label": "Links",
      "items": [
        {
          "id": "docs.insert.link",
          "label": "Link",
          "icon": "Link",
          "size": "large"
        },
        {
          "id": "docs.insert.bookmark",
          "label": "Bookmark",
          "icon": "Bookmark",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.insert.document-parts",
      "label": "Document parts",
      "items": [
        {
          "id": "docs.insert.quick-parts",
          "label": "Quick Parts",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.insert.attachments",
          "label": "Attachments",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.insert.drop-cap",
          "label": "Drop Cap",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        }
      ]
    },
    {
      "id": "docs.insert.resources",
      "label": "Resources",
      "items": [
        {
          "id": "docs.insert.resources",
          "label": "Resources",
          "icon": "FileText",
          "size": "large"
        }
      ]
    }
  ],
  "Page Layout": [
    {
      "id": "docs.page-layout.page-setup",
      "label": "Page setup",
      "items": [
        {
          "id": "docs.page-layout.margins",
          "label": "Margins",
          "icon": "FileText",
          "size": "large",
          "kind": "split",
          "control": "margins",
          "children": [
            {
              "id": "docs.page-layout.margins.normal",
              "label": "Normal",
              "icon": "FileText"
            },
            {
              "id": "docs.page-layout.margins.narrow",
              "label": "Narrow",
              "icon": "FileText"
            },
            {
              "id": "docs.page-layout.margins.moderate",
              "label": "Moderate",
              "icon": "FileText"
            },
            {
              "id": "docs.page-layout.margins.wide",
              "label": "Wide",
              "icon": "FileText"
            }
          ]
        },
        {
          "id": "docs.page-layout.top-margin",
          "label": "Top margin",
          "icon": "FileText",
          "size": "large",
          "control": "margin-top"
        },
        {
          "id": "docs.page-layout.bottom-margin",
          "label": "Bottom margin",
          "icon": "FileText",
          "size": "large",
          "control": "margin-bottom"
        },
        {
          "id": "docs.page-layout.left-margin",
          "label": "Left margin",
          "icon": "FileText",
          "size": "large",
          "control": "margin-left"
        },
        {
          "id": "docs.page-layout.right-margin",
          "label": "Right margin",
          "icon": "FileText",
          "size": "large",
          "control": "margin-right"
        },
        {
          "id": "docs.page-layout.orientation",
          "label": "Orientation",
          "icon": "FileText",
          "size": "large",
          "kind": "split",
          "control": "orientation",
          "children": [
            {
              "id": "docs.page-layout.orientation.portrait",
              "label": "Portrait",
              "icon": "FileText"
            },
            {
              "id": "docs.page-layout.orientation.landscape",
              "label": "Landscape",
              "icon": "FileText"
            }
          ]
        },
        {
          "id": "docs.page-layout.size",
          "label": "Size",
          "icon": "FileText",
          "size": "large",
          "kind": "split",
          "control": "paper-size",
          "children": [
            {
              "id": "docs.page-layout.size.a4",
              "label": "A4",
              "icon": "FileText"
            },
            {
              "id": "docs.page-layout.size.letter",
              "label": "Letter",
              "icon": "FileText"
            },
            {
              "id": "docs.page-layout.size.a3",
              "label": "A3",
              "icon": "FileText"
            }
          ]
        },
        {
          "id": "docs.page-layout.columns",
          "label": "Columns",
          "icon": "FileText",
          "size": "large",
          "kind": "split",
          "children": [
            {
              "id": "docs.page-layout.columns.one",
              "label": "One",
              "icon": "FileText"
            },
            {
              "id": "docs.page-layout.columns.two",
              "label": "Two",
              "icon": "FileText"
            },
            {
              "id": "docs.page-layout.columns.three",
              "label": "Three",
              "icon": "FileText"
            }
          ]
        },
        {
          "id": "docs.page-layout.text-direction",
          "label": "Text Direction",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        }
      ]
    },
    {
      "id": "docs.page-layout.page-background",
      "label": "Page background",
      "items": [
        {
          "id": "docs.page-layout.themes",
          "label": "Themes",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.page-layout.cover-page",
          "label": "Cover Page",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.page-layout.page-borders",
          "label": "Page Borders",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.page-layout.page-color",
          "label": "Page Color",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.page-layout.watermark",
          "label": "Watermark",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.page-layout.genko-setting",
          "label": "Genko Setting",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.page-layout.line-numbers",
          "label": "Line Numbers",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        }
      ]
    },
    {
      "id": "docs.page-layout.sections",
      "label": "Sections",
      "items": [
        {
          "id": "docs.page-layout.blank-page",
          "label": "Blank Page",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.page-layout.breaks",
          "label": "Breaks",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.page-layout.section-pane",
          "label": "Section Pane",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.page-layout.delete-section",
          "label": "Delete Section",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.page-layout.headers-and-footers",
      "label": "Headers and footers",
      "items": [
        {
          "id": "docs.page-layout.header-footer",
          "label": "Header & Footer",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.page-layout.page-number",
          "label": "Page Number",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        }
      ]
    }
  ],
  "References": [
    {
      "id": "docs.references.table-of-contents",
      "label": "Table of contents",
      "items": [
        {
          "id": "docs.references.table-of-contents",
          "label": "Table of Contents",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.references.add-text",
          "label": "Add Text",
          "icon": "ListPlus",
          "size": "small"
        },
        {
          "id": "docs.references.insert-ai-directory",
          "label": "Insert AI Directory",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.references.update-table",
          "label": "Update Table",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.references.table-of-contents-levels",
          "label": "Table of Contents Levels",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        }
      ]
    },
    {
      "id": "docs.references.footnotes",
      "label": "Footnotes",
      "items": [
        {
          "id": "docs.references.insert-footnote",
          "label": "Insert Footnote",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.references.previous-footnote",
          "label": "Previous Footnote",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.references.next-footnote",
          "label": "Next Footnote",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.references.insert-endnote",
          "label": "Insert Endnote",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.references.previous-endnote",
          "label": "Previous Endnote",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.references.next-endnote",
          "label": "Next Endnote",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.references.footnote-endnote-separator",
          "label": "Footnote/Endnote Separator",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        }
      ]
    },
    {
      "id": "docs.references.citations",
      "label": "Citations",
      "items": [
        {
          "id": "docs.references.citations",
          "label": "Citations",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.references.literature-library",
          "label": "Literature Library",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.references.captions",
      "label": "Captions",
      "items": [
        {
          "id": "docs.references.captions",
          "label": "Captions",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.references.insert-table-of-figures",
          "label": "Insert Table of Figures",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.references.cross-reference",
          "label": "Cross-reference",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.references.index",
      "label": "Index",
      "items": [
        {
          "id": "docs.references.mark-entry",
          "label": "Mark Entry",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.references.insert-index",
          "label": "Insert Index",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.references.update-index",
          "label": "Update Index",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.references.mail-merge",
      "label": "Mail merge",
      "items": [
        {
          "id": "docs.references.mail-merge",
          "label": "Mail Merge",
          "icon": "FileText",
          "size": "large"
        }
      ]
    }
  ],
  "Review": [
    {
      "id": "docs.review.proofing",
      "label": "Proofing",
      "items": [
        {
          "id": "docs.review.ai-read-aloud",
          "label": "AI Read Aloud",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.review.ai-spell-check",
          "label": "AI Spell Check",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.review.compare",
          "label": "Compare",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.review.word-count",
          "label": "Word Count",
          "icon": "WholeWord",
          "size": "large"
        },
        {
          "id": "docs.review.thesaurus",
          "label": "Thesaurus",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.review.comments",
      "label": "Comments",
      "items": [
        {
          "id": "docs.review.new-comment",
          "label": "New Comment",
          "icon": "MessageSquarePlus",
          "size": "large"
        },
        {
          "id": "docs.review.delete",
          "label": "Delete",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.review.previous-comment",
          "label": "Previous Comment",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.review.next-comment",
          "label": "Next Comment",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.review.tracking",
      "label": "Tracking",
      "items": [
        {
          "id": "docs.review.track-changes",
          "label": "Track Changes",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.review.final-showing-markup",
          "label": "Final Showing Markup",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.review.show-markup",
          "label": "Show Markup",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.review.review",
          "label": "Review",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        }
      ]
    },
    {
      "id": "docs.review.changes",
      "label": "Changes",
      "items": [
        {
          "id": "docs.review.accept",
          "label": "Accept",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.review.reject",
          "label": "Reject",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.review.previous-change",
          "label": "Previous Change",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.review.next-change",
          "label": "Next Change",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.review.draw",
      "label": "Draw",
      "items": [
        {
          "id": "docs.review.draw",
          "label": "Draw",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.review.translation",
      "label": "Translation",
      "items": [
        {
          "id": "docs.review.select-translate",
          "label": "Select & Translate",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.review.parallel-translate",
          "label": "Parallel Translate",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.review.protection",
      "label": "Protection",
      "items": [
        {
          "id": "docs.review.restrict-editing",
          "label": "Restrict Editing",
          "icon": "FileText",
          "size": "large"
        }
      ]
    }
  ],
  "View": [
    {
      "id": "docs.view.document-views",
      "label": "Document views",
      "items": [
        {
          "id": "docs.view.full-screen-mode",
          "label": "Full Screen Mode",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.view.read-mode",
          "label": "Read Mode",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.view.page-layout",
          "label": "Page Layout",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.view.outline",
          "label": "Outline",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.view.web-layout",
          "label": "Web Layout",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.view.navigation",
      "label": "Navigation",
      "items": [
        {
          "id": "docs.view.navigation-pane",
          "label": "Navigation Pane",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        }
      ]
    },
    {
      "id": "docs.view.show",
      "label": "Show",
      "items": [
        {
          "id": "docs.view.ruler",
          "label": "Ruler",
          "icon": "FileText",
          "size": "small",
          "kind": "check"
        },
        {
          "id": "docs.view.markers",
          "label": "Markers",
          "icon": "FileText",
          "size": "small",
          "kind": "check"
        },
        {
          "id": "docs.view.table-gridlines",
          "label": "Table Gridlines",
          "icon": "FileText",
          "size": "small",
          "kind": "check"
        },
        {
          "id": "docs.view.task-pane",
          "label": "Task Pane",
          "icon": "FileText",
          "size": "small",
          "kind": "check"
        },
        {
          "id": "docs.view.gridlines",
          "label": "Gridlines",
          "icon": "FileText",
          "size": "small",
          "kind": "check"
        }
      ]
    },
    {
      "id": "docs.view.zoom",
      "label": "Zoom",
      "items": [
        {
          "id": "docs.view.zoom",
          "label": "Zoom",
          "icon": "ZoomIn",
          "size": "large"
        },
        {
          "id": "docs.view.100",
          "label": "100%",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.view.page-width",
          "label": "Page Width",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.view.single-page",
          "label": "Single Page",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.view.multiple-pages",
          "label": "Multiple Pages",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.view.eye-protection",
      "label": "Eye protection",
      "items": [
        {
          "id": "docs.view.eye-protection-mode",
          "label": "Eye Protection Mode",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.view.window",
      "label": "Window",
      "items": [
        {
          "id": "docs.view.arrange-all",
          "label": "Arrange All",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.view.new-window",
          "label": "New Window",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.view.split-window",
          "label": "Split Window",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.view.view-side-by-side",
          "label": "View Side by Side",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.view.synchronous-scrolling",
          "label": "Synchronous Scrolling",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.view.reset-position",
          "label": "Reset Position",
          "icon": "FileText",
          "size": "large"
        }
      ]
    }
  ],
  "Tools": [
    {
      "id": "docs.tools.macros",
      "label": "Macros",
      "items": [
        {
          "id": "docs.tools.run-macro",
          "label": "Run Macro",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.tools.macro-security",
          "label": "Macro Security",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.tools.add-ins",
      "label": "Add-ins",
      "items": [
        {
          "id": "docs.tools.add-ins",
          "label": "Add-ins",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.tools.com-add-ins",
          "label": "COM Add-ins",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.tools.adigun-add-ins",
          "label": "Adigun Add-ins",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.tools.development-tools",
          "label": "Development Tools",
          "icon": "FileText",
          "size": "large"
        }
      ]
    }
  ],
  "Premium": [
    {
      "id": "docs.premium.conversion",
      "label": "Conversion",
      "items": [
        {
          "id": "docs.premium.export-to-image",
          "label": "Export to Image",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.premium.image-to-text",
          "label": "Image to Text",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.premium.export-to-pdf",
          "label": "Export to PDF",
          "icon": "FileDown",
          "size": "large"
        },
        {
          "id": "docs.premium.screenshot-and-ocr",
          "label": "Screenshot and OCR",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.premium.output-conversion",
          "label": "Output Conversion",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.premium.screen-recorder",
          "label": "Screen Recorder",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.premium.writing",
      "label": "Writing",
      "items": [
        {
          "id": "docs.premium.smart-create",
          "label": "Smart Create",
          "icon": "Sparkles",
          "size": "large"
        },
        {
          "id": "docs.premium.smart-edit",
          "label": "Smart Edit",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.premium.continue-writing",
          "label": "Continue Writing",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.premium.rewrite",
          "label": "Rewrite",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.premium.expand",
          "label": "Expand",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.premium.shorten",
          "label": "Shorten",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.premium.polish",
          "label": "Polish",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.premium.ai-formatting",
          "label": "AI Formatting",
          "icon": "Sparkles",
          "size": "large",
          "kind": "split"
        }
      ]
    },
    {
      "id": "docs.premium.proofing",
      "label": "Proofing",
      "items": [
        {
          "id": "docs.premium.ai-spell-check",
          "label": "AI Spell Check",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.premium.ai-proofing",
          "label": "AI Proofing",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.premium.refine",
          "label": "Refine",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.premium.assistant",
      "label": "Assistant",
      "items": [
        {
          "id": "docs.premium.academic-assistant",
          "label": "Academic Assistant",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.premium.parallel-translate",
          "label": "Parallel Translate",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.premium.ai-generate-slides",
          "label": "AI Generate Slides",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.premium.ai-contract-review",
          "label": "AI Contract Review",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.premium.more-tools",
      "label": "More tools",
      "items": [
        {
          "id": "docs.premium.tools",
          "label": "Tools",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        }
      ]
    }
  ],
  "Adigun AI": [
    {
      "id": "docs.adigun-ai.writing",
      "label": "Writing",
      "items": [
        {
          "id": "docs.adigun-ai.smart-create",
          "label": "Smart Create",
          "icon": "Sparkles",
          "size": "large"
        },
        {
          "id": "docs.adigun-ai.smart-edit",
          "label": "Smart Edit",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.adigun-ai.continue-writing",
          "label": "Continue Writing",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.adigun-ai.rewrite",
          "label": "Rewrite",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.adigun-ai.expand",
          "label": "Expand",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.adigun-ai.shorten",
          "label": "Shorten",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.adigun-ai.polish",
          "label": "Polish",
          "icon": "FileText",
          "size": "large",
          "kind": "split"
        },
        {
          "id": "docs.adigun-ai.co-writing",
          "label": "Co-Writing",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.adigun-ai.proofing",
      "label": "Proofing",
      "items": [
        {
          "id": "docs.adigun-ai.ai-spell-check",
          "label": "AI Spell Check",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.adigun-ai.ai-proofing",
          "label": "AI Proofing",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.adigun-ai.refine",
          "label": "Refine",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.adigun-ai.ai-formatting",
          "label": "AI Formatting",
          "icon": "Sparkles",
          "size": "large",
          "kind": "split"
        }
      ]
    },
    {
      "id": "docs.adigun-ai.document-assistant",
      "label": "Document assistant",
      "items": [
        {
          "id": "docs.adigun-ai.parallel-translate",
          "label": "Parallel Translate",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.adigun-ai.chat-doc",
          "label": "Chat Doc",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.adigun-ai.summarize",
          "label": "Summarize",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.adigun-ai.generation",
      "label": "Generation",
      "items": [
        {
          "id": "docs.adigun-ai.generate-slides-from-doc",
          "label": "Generate Slides from Doc",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.adigun-ai.generate-contract",
          "label": "Generate contract",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.adigun-ai.ai-contract-review",
          "label": "AI Contract Review",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.adigun-ai.academic",
      "label": "Academic",
      "items": [
        {
          "id": "docs.adigun-ai.academic-assistant",
          "label": "Academic Assistant",
          "icon": "FileText",
          "size": "large"
        }
      ]
    },
    {
      "id": "docs.adigun-ai.history-and-settings",
      "label": "History and settings",
      "items": [
        {
          "id": "docs.adigun-ai.chat-history",
          "label": "Chat History",
          "icon": "FileText",
          "size": "large"
        },
        {
          "id": "docs.adigun-ai.settings",
          "label": "Settings",
          "icon": "FileText",
          "size": "large"
        }
      ]
    }
  ]
};
export const docsRibbonCounts = Object.fromEntries(docsRibbonTabs.map(tab=>{const groups=docsRibbonCatalog[tab];return [tab,{groups:groups.length,visibleControls:groups.reduce((n,g)=>n+g.items.length,0),knownNestedItems:groups.reduce((n,g)=>n+g.items.reduce((m,item)=>m+(item.children?.length??0),0),0)}]})) as Record<DocsRibbonTab,{groups:number;visibleControls:number;knownNestedItems:number}>;
export function docsRibbonItems(tab:DocsRibbonTab){return docsRibbonCatalog[tab].flatMap(group=>group.items)}
export function docsRibbonCommand(id:string):OfficeRibbonItem|undefined { const visit=(items:readonly OfficeRibbonItem[]):OfficeRibbonItem|undefined=>{for(const item of items){if(item.id===id)return item;const found=item.children&&visit(item.children);if(found)return found;}return undefined;};for(const tab of docsRibbonTabs){const found=visit(docsRibbonItems(tab));if(found)return found;}return undefined;}
/** Original written-spec requirements not confidently identifiable in the cropped screenshots. */
export const docsAdditionalSpecificationItems:Record<string,readonly OfficeRibbonItem[]> = {
 Home:[{id:'docs.home.subscript',label:'Subscript',icon:'Subscript',size:'small'},{id:'docs.home.multilevel-list',label:'Multilevel List',icon:'ListTree',size:'small'}],
 References:[{id:'docs.references.add-text',label:'Add Text',icon:'ListPlus'}],
};
/** Unknown dropdown contents must be researched, never replaced with fabricated submenu claims. */
export const docsRibbonUnresolvedDropdowns=docsRibbonTabs.flatMap(tab=>docsRibbonItems(tab).filter(item=>item.kind==='split'&&!item.children?.length).map(item=>({tab,id:item.id,label:item.label,reason:'Dropdown affordance visible; internal choices not supplied in screenshots or original Docs specification.'})));
export const docsFileMenu:readonly OfficeRibbonItem[]=[
 {id:'docs.file.new',label:'New',children:['Docs','Sheets','Slides','PDF'].map(label=>({id:'docs.file.new.'+label.toLowerCase(),label}))},
 ...[['open','Open…'],['save','Save'],['save-as','Save As…'],['export-pdf','Export to PDF'],['export-picture','Export to Picture'],['print','Print'],['encryption','Document Encryption'],['options','Options'],['close-tab','Close Tab']].map(([id,label])=>({id:'docs.file.'+id,label})),
];
