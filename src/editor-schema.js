import { Extension, Mark, Node, getSchema, mergeAttributes } from "@tiptap/core";
import { TableKit } from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";
import ListItem from "@tiptap/extension-list-item";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import OrderedList from "@tiptap/extension-ordered-list";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import StarterKit from "@tiptap/starter-kit";

const modelFormat = "adigun-document";
const paragraphTypes = ["paragraph", "heading", "listItem", "tableCell", "tableHeader"];
const blockTypes = new Set(["paragraph", "heading", "bulletList", "orderedList", "listItem", "taskList", "taskItem", "blockquote", "codeBlock", "horizontalRule", "table", "tableRow", "tableCell", "tableHeader"]);
const inlineTypes = new Set(["text", "image", "hardBreak", "footnote", "equation"]);

function parseOrderedListOrdinal(value) {
  if (typeof value === "number") return Number.isInteger(value) && value >= -2147483648 && value <= 2147483647 ? value : null;
  if (typeof value !== "string") return null;
  const source = value.trim();
  if (!/^-?\d+$/.test(source)) return null;
  const ordinal = Number(source);
  return Number.isInteger(ordinal) && ordinal >= -2147483648 && ordinal <= 2147483647 ? ordinal : null;
}

const ModelTextStyle = TextStyle.extend({
  addAttributes() {
    const attribute = (dataName, styleName) => ({
      default: null,
      parseHTML: (element) => element.getAttribute(dataName) || element.style?.getPropertyValue(styleName) || null,
      renderHTML: (attrs) => attrs[dataName === "data-font-family" ? "fontFamily" : dataName === "data-text-color" ? "textColor" : "highlightColor"]
        ? { [dataName]: attrs[dataName === "data-font-family" ? "fontFamily" : dataName === "data-text-color" ? "textColor" : "highlightColor"] }
        : {},
    });
    return {
      ...this.parent?.(),
      fontFamily: attribute("data-font-family", "font-family"),
      fontSize: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-font-size") || (["11pt", "14pt", "18pt", "24pt"].includes(element.style?.fontSize) ? element.style.fontSize : null),
        renderHTML: (attrs) => ["11pt", "14pt", "18pt", "24pt"].includes(String(attrs.fontSize)) ? { "data-font-size": String(attrs.fontSize) } : {},
      },
      textColor: attribute("data-text-color", "color"),
      highlightColor: attribute("data-highlight-color", "background-color"),
    };
  },
  renderHTML({ HTMLAttributes }) {
    const styles = [
      HTMLAttributes["data-font-family"] && `font-family:${HTMLAttributes["data-font-family"]}`,
      HTMLAttributes["data-font-size"] && `font-size:${HTMLAttributes["data-font-size"]}`,
      HTMLAttributes["data-text-color"] && `color:${HTMLAttributes["data-text-color"]}`,
      HTMLAttributes["data-highlight-color"] && `background-color:${HTMLAttributes["data-highlight-color"]}`,
    ].filter(Boolean).join(";");
    const attrs = {
      "data-font-family": HTMLAttributes["data-font-family"] || null,
      "data-font-size": HTMLAttributes["data-font-size"] || null,
      "data-text-color": HTMLAttributes["data-text-color"] || null,
      "data-highlight-color": HTMLAttributes["data-highlight-color"] || null,
      style: styles || null,
    };
    return ["span", mergeAttributes(HTMLAttributes, attrs), 0];
  },
});

const ModelAttributes = Extension.create({
  name: "adigunModelAttributes",
  addGlobalAttributes() {
    const paragraphAttributes = {
      indentLevel: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-indent-level"),
        renderHTML: (attrs) => {
          const level = Number(attrs.indentLevel);
          return Number.isInteger(level) && level >= 1 && level <= 4
            ? { "data-indent-level": String(level), style: `margin-left:${level * 36}pt` }
            : {};
        },
      },
      lineSpacing: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-line-spacing"),
        renderHTML: (attrs) => ["1", "1.15", "1.5", "2"].includes(String(attrs.lineSpacing))
          ? { "data-line-spacing": String(attrs.lineSpacing), style: `line-height:${attrs.lineSpacing}` }
          : {},
      },
      paragraphSpacing: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-paragraph-spacing"),
        renderHTML: (attrs) => ["0", "6", "12"].includes(String(attrs.paragraphSpacing))
          ? { "data-paragraph-spacing": String(attrs.paragraphSpacing), style: `margin-bottom:${attrs.paragraphSpacing}pt` }
          : {},
      },
    };
    return [
      { types: paragraphTypes, attributes: paragraphAttributes },
      {
        types: ["paragraph"],
        attributes: {
          caption: {
            default: false,
            keepOnSplit: false,
            parseHTML: element => element.getAttribute("data-caption") === "true",
            renderHTML: attrs => attrs.caption ? { "data-caption": "true" } : {},
          },
        },
      },
      {
        types: ["taskList", "taskItem"],
        attributes: {
          pageFlowId: {
            default: null,
            keepOnSplit: false,
            parseHTML: (element) => element.getAttribute("data-page-flow-id"),
            renderHTML: ({ pageFlowId }) => pageFlowId ? { "data-page-flow-id": pageFlowId } : {},
          },
        },
      },
      {
        types: ["paragraph", "heading"],
        attributes: Object.fromEntries([
          ["revisionId", "data-revision-id"],
          ["revisionAuthor", "data-revision-author"],
          ["revisionCreatedAt", "data-revision-created-at"],
        ].map(([name, attribute]) => [name, {
          default: null,
          keepOnSplit: false,
          parseHTML: (element) => element.getAttribute(attribute),
          renderHTML: (attrs) => attrs[name] ? { [attribute]: String(attrs[name]) } : {},
        }])),
      },
      {
        types: ["tableRow"],
        attributes: {
          section: {
            default: "tbody",
            parseHTML: (element) => element.getAttribute("data-adigun-section") || element.parentElement?.tagName.toLowerCase() || "tbody",
            renderHTML: (attrs) => attrs.section && attrs.section !== "tbody" ? { "data-adigun-section": attrs.section } : {},
          },
        },
      },
      {
        types: ["table"],
        attributes: {
          pageHeaderCopy: {
            default: false,
            parseHTML: (element) => element.getAttribute("data-adigun-page-header-copy") === "true" || element.querySelector("thead[data-page-header-copy='true']") !== null,
            renderHTML: (attrs) => attrs.pageHeaderCopy ? { "data-adigun-page-header-copy": "true" } : {},
          },
        },
      },
      {
        types: ["horizontalRule"],
        attributes: {
          pageBreak: {
            default: false,
            parseHTML: (element) => element.getAttribute("data-page-break") === "true",
            renderHTML: (attrs) => attrs.pageBreak ? { "data-page-break": "true" } : {},
          },
          sectionBreak: {
            default: false,
            parseHTML: (element) => element.getAttribute("data-section-break") === "nextPage",
            renderHTML: (attrs) => attrs.sectionBreak ? { "data-section-break": "nextPage" } : {},
          },
          sectionLayout: {
            default: null,
            parseHTML: (element) => element.getAttribute("data-section-layout"),
            renderHTML: (attrs) => attrs.sectionLayout ? { "data-section-layout": attrs.sectionLayout } : {},
          },
        },
      },
    ];
  },
});

function revisionMark(name, tag) {
  return Mark.create({
    name,
    priority: 1000,
    inclusive: false,
    addAttributes() {
      return {
        revisionId: {
          default: null,
          parseHTML: (element) => element.getAttribute("data-revision-id"),
          renderHTML: (attrs) => attrs.revisionId ? { "data-revision-id": attrs.revisionId } : {},
        },
        revisionAuthor: {
          default: null,
          parseHTML: (element) => element.getAttribute("data-revision-author"),
          renderHTML: (attrs) => attrs.revisionAuthor ? { "data-revision-author": attrs.revisionAuthor } : {},
        },
        revisionCreatedAt: {
          default: null,
          parseHTML: (element) => element.getAttribute("data-revision-created-at"),
          renderHTML: (attrs) => attrs.revisionCreatedAt ? { "data-revision-created-at": String(attrs.revisionCreatedAt) } : {},
        },
      };
    },
    parseHTML: () => [{ tag }],
    renderHTML: ({ HTMLAttributes }) => [tag, mergeAttributes(HTMLAttributes), 0],
  });
}

const TrackedInsertion = revisionMark("trackedInsertion", "ins");
const TrackedDeletion = revisionMark("trackedDeletion", "del");

const DocumentSheet = Node.create({
  name: "documentSheet",
  group: "block",
  content: "(paragraph|heading|bulletList|orderedList|taskList|blockquote|codeBlock|horizontalRule|table)+",
  defining: true,
  selectable: false,
  priority: 1000,
  addAttributes() {
    return {
      pageLabel: {
        default: null,
        parseHTML: (element) => element.getAttribute("aria-label"),
        renderHTML: (attrs) => attrs.pageLabel ? { "aria-label": attrs.pageLabel } : {},
      },
      pageHeader: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-page-header"),
        renderHTML: ({ pageHeader }) => pageHeader ? { "data-page-header": pageHeader } : {},
      },
      pageFooter: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-page-footer"),
        renderHTML: ({ pageFooter }) => pageFooter ? { "data-page-footer": pageFooter } : {},
      },
      pageNumber: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-page-number"),
        renderHTML: ({ pageNumber }) => pageNumber ? { "data-page-number": pageNumber, class: "page-numbered" } : {},
      },
      sectionPage: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-section-page"),
        renderHTML: ({ sectionPage }) => /^(a4|letter)-(portrait|landscape)$/.test(sectionPage)
          ? { "data-section-page": sectionPage } : {},
      },
      sectionGeometry: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-section-geometry"),
        renderHTML: ({ sectionGeometry }) => sectionGeometry ? { "data-section-geometry": sectionGeometry } : {},
      },
      sectionStyle: {
        default: null,
        parseHTML: (element) => element.getAttribute("style"),
        renderHTML: ({ sectionStyle }) => {
          const style = String(sectionStyle || "").split(";").filter((rule) =>
            /^\s*--(?:section-(?:height|print-height|padding|print-padding)|page-image-max-height):\s*(?:[\d.]+(?:px|mm)\s*)+$/.test(rule)).join(";");
          return style ? { style } : {};
        },
      },
    };
  },
  parseHTML: () => [{ tag: "div.document-sheet", priority: 1000 }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes({
    class: "document-sheet",
    "data-editor-page": "true",
    role: "group",
  }, HTMLAttributes), 0],
});

const ModelOrderedList = OrderedList.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      generatedToc: {
        default: false,
        parseHTML: (element) => element.getAttribute("data-generated-toc") === "true",
        renderHTML: (attrs) => attrs.generatedToc ? { "data-generated-toc": "true" } : {},
      },
      start: {
        default: 1,
        parseHTML: (element) => parseOrderedListOrdinal(element.getAttribute("start")) ?? 1,
        renderHTML: (attrs) => {
          const start = parseOrderedListOrdinal(attrs.start);
          return start !== null && start !== 1 ? { start: String(start) } : {};
        },
      },
    };
  },
});

const ModelListItem = ListItem.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      value: {
        default: null,
        parseHTML: (element) => element.parentElement?.tagName.toLowerCase() === "ol"
          ? parseOrderedListOrdinal(element.getAttribute("value"))
          : null,
        renderHTML: (attrs) => {
          const value = parseOrderedListOrdinal(attrs.value);
          return value !== null ? { value: String(value) } : {};
        },
      },
    };
  },
});

const Footnote = Node.create({
  name: "footnote",
  inline: true,
  group: "inline",
  atom: true,
  addAttributes() {
    return { text: { default: "", rendered: false }, kind: { default: "footnote", rendered: false } };
  },
  parseHTML() {
    return [{ tag: "span[data-footnote-text]", getAttrs: (element) => ({
      text: element.getAttribute("data-footnote-text").trim().slice(0, 2000),
      kind: element.dataset.footnoteKind === "endnote" ? "endnote" : "footnote",
    }) }];
  },
  renderHTML({ node }) {
    const endnote = node.attrs.kind === "endnote";
    return ["span", { "data-footnote-text": node.attrs.text, ...(endnote && { "data-footnote-kind": "endnote" }),
      title: node.attrs.text, "aria-label": endnote ? "Edit endnote" : "Edit footnote", role: "button", tabindex: "0" }];
  },
});

const Equation = Node.create({
  name: "equation",
  inline: true,
  group: "inline",
  atom: true,
  addAttributes() {
    return { kind: { default: "text" }, first: { default: "" }, second: { default: "" } };
  },
  parseHTML() {
    return [{ tag: "span[data-equation-kind][data-equation-first]", getAttrs: (element) => ({
      kind: element.dataset.equationKind,
      first: element.dataset.equationFirst,
      second: element.dataset.equationSecond || "",
    }) }];
  },
  renderHTML({ node }) {
    const { kind, first, second } = node.attrs;
    const description = kind === "fraction" ? `${first} over ${second}`
      : kind === "power" ? `${first} to the power of ${second}` : first;
    return ["span", { "data-equation-kind": kind, "data-equation-first": first, "data-equation-second": second,
      "aria-label": `Edit equation: ${description}`, title: description, role: "button", tabindex: "0" }];
  },
});

export const editorExtensions = [
  DocumentSheet,
  StarterKit.configure({ link: false, orderedList: false, listItem: false, heading: { levels: [1, 2, 3, 4, 5, 6] } }),
  ModelOrderedList,
  ModelListItem,
  TaskList,
  TaskItem.configure({ HTMLAttributes: { "data-type": "taskItem" } }),
  Footnote,
  Equation,
  TableKit,
  Image.configure({ inline: true, allowBase64: true }),
  Link.configure({ openOnClick: false, autolink: false, linkOnPaste: false }),
  ModelTextStyle,
  TextAlign.configure({ types: paragraphTypes }),
  ModelAttributes,
  TrackedInsertion,
  TrackedDeletion,
];

export function createEditorSchema() {
  return getSchema(editorExtensions);
}

function mergeMark(marks, mark) {
  const index = marks.findIndex((item) => item.type === mark.type);
  if (index < 0) return [...marks, mark];
  const result = [...marks];
  result[index] = { ...result[index], attrs: { ...result[index].attrs, ...mark.attrs } };
  return result;
}

function modelAttrsToEditor(attrs = {}) {
  return {
    textAlign: attrs.align || null,
    indentLevel: attrs["data-indent-level"] || null,
    lineSpacing: attrs["data-line-spacing"] || null,
    paragraphSpacing: attrs["data-paragraph-spacing"] || null,
    caption: attrs["data-caption"] === "true",
    revisionId: attrs["data-revision-id"] || null,
    revisionAuthor: attrs["data-revision-author"] || null,
    revisionCreatedAt: attrs["data-revision-created-at"] || null,
    value: parseOrderedListOrdinal(attrs.value),
  };
}

function inlineMarkForTag(tag, attrs = {}) {
  if (["strong", "b"].includes(tag)) return { type: "bold" };
  if (["em", "i"].includes(tag)) return { type: "italic" };
  if (["u"].includes(tag)) return { type: "underline" };
  if (["s", "strike"].includes(tag)) return { type: "strike" };
  if (tag === "code") return { type: "code" };
  if (tag === "a") return { type: "link", attrs: { href: attrs.href || null } };
  if (tag === "ins") return { type: "trackedInsertion", attrs: {
    revisionId: attrs["data-revision-id"] || null,
    revisionAuthor: attrs["data-revision-author"] || null,
    revisionCreatedAt: attrs["data-revision-created-at"] || null,
  } };
  if (tag === "del") return { type: "trackedDeletion", attrs: {
    revisionId: attrs["data-revision-id"] || null,
    revisionAuthor: attrs["data-revision-author"] || null,
    revisionCreatedAt: attrs["data-revision-created-at"] || null,
  } };
  if (tag === "span") {
    const styleAttrs = {
      fontFamily: attrs["data-font-family"] || null,
      fontSize: attrs["data-font-size"] || null,
      textColor: attrs["data-text-color"] || null,
      highlightColor: attrs["data-highlight-color"] || null,
    };
    if (Object.values(styleAttrs).some(Boolean)) return { type: "textStyle", attrs: styleAttrs };
  }
  return null;
}

function childrenToEditor(children = [], marks = []) {
  return children.flatMap((child) => modelNodeToEditor(child, marks));
}

function ensureEditorBlocks(nodes) {
  const result = [];
  let inline = [];
  const flushInline = () => {
    if (!inline.length) return;
    result.push({ type: "paragraph", attrs: modelAttrsToEditor(), content: inline });
    inline = [];
  };
  for (const node of nodes) {
    if (blockTypes.has(node.type)) {
      flushInline();
      result.push(node);
    } else if (inlineTypes.has(node.type)) inline.push(node);
  }
  flushInline();
  return result;
}

function modelPlainText(node) {
  if (node?.type === "text") return node.text || "";
  return (node?.children || []).map(modelPlainText).join("");
}

function modelNodeToEditor(node, marks = []) {
  if (node?.type === "text") return node.text ? [{ type: "text", text: node.text, ...(marks.length ? { marks } : {}) }] : [];
  if (node?.type !== "element") return [];
  const { tag, attrs = {}, children = [] } = node;
  if (tag === "span" && attrs["data-footnote-text"]) {
    return [{ type: "footnote", attrs: { text: attrs["data-footnote-text"], kind: attrs["data-footnote-kind"] } }];
  }
  if (tag === "span" && attrs["data-equation-first"]) {
    return [{ type: "equation", attrs: { kind: attrs["data-equation-kind"], first: attrs["data-equation-first"], second: attrs["data-equation-second"] } }];
  }
  const inlineMark = inlineMarkForTag(tag, attrs);
  if (inlineMark) return childrenToEditor(children, mergeMark(marks, inlineMark));

  if (tag === "img") return [{ type: "image", attrs: {
    src: attrs.src,
    alt: attrs.alt || null,
    width: attrs.width ? Number(attrs.width) : null,
    height: attrs.height ? Number(attrs.height) : null,
  }, ...(marks.length ? { marks } : {}) }];
  if (tag === "br") return [{ type: "hardBreak", ...(marks.length ? { marks } : {}) }];
  if (tag === "hr") return [{ type: "horizontalRule", attrs: {
    pageBreak: attrs["data-page-break"] === "true", sectionBreak: attrs["data-section-break"] === "nextPage",
    sectionLayout: attrs["data-section-layout"] || null,
  } }];
  if (tag === "p") return [{ type: "paragraph", attrs: modelAttrsToEditor(attrs), content: childrenToEditor(children, marks) }];
  if (/^h[1-6]$/.test(tag)) return [{ type: "heading", attrs: { ...modelAttrsToEditor(attrs), level: Number(tag.slice(1)) }, content: childrenToEditor(children, marks) }];
  if (tag === "ul") return [{ type: attrs["data-type"] === "taskList" ? "taskList" : "bulletList", content: ensureEditorBlocks(childrenToEditor(children, marks)) }];
  if (tag === "ol") return [{
    type: "orderedList",
    attrs: { start: parseOrderedListOrdinal(attrs.start) ?? 1, generatedToc: attrs["data-generated-toc"] === "true" },
    content: ensureEditorBlocks(childrenToEditor(children, marks)),
  }];
  if (tag === "li") {
    const task = attrs["data-type"] === "taskItem";
    return [{ type: task ? "taskItem" : "listItem", attrs: task ? { checked: attrs["data-checked"] === "true" } : modelAttrsToEditor(attrs), content: ensureEditorBlocks(childrenToEditor(children, marks)) }];
  }
  if (tag === "blockquote") return [{ type: "blockquote", content: ensureEditorBlocks(childrenToEditor(children, marks)) }];
  if (tag === "pre") return [{ type: "codeBlock", content: [{ type: "text", text: children.map(modelPlainText).join("") }] }];
  if (tag === "table") {
    const sections = children.filter((child) => child.type === "element" && ["thead", "tbody", "tfoot"].includes(child.tag));
    const rows = sections.length
      ? sections.flatMap((section) => section.children.filter((row) => row.type === "element" && row.tag === "tr").map((row) => modelNodeToEditor(row, marks).map((mapped) => ({ ...mapped, attrs: { ...mapped.attrs, section: section.tag } })).flat()).flat())
      : children.filter((child) => child.type === "element" && child.tag === "tr").flatMap((row) => modelNodeToEditor(row, marks).map((mapped) => ({ ...mapped, attrs: { ...mapped.attrs, section: "tbody" } })));
    const headerCopy = sections.some((section) => section.tag === "thead" && section.attrs?.["data-page-header-copy"] === "true");
    return [{ type: "table", attrs: { pageHeaderCopy: headerCopy }, content: rows }];
  }
  if (tag === "tr") return [{ type: "tableRow", attrs: { section: "tbody" }, content: childrenToEditor(children, marks) }];
  if (tag === "th" || tag === "td") return [{
    type: tag === "th" ? "tableHeader" : "tableCell",
    attrs: { ...modelAttrsToEditor(attrs), colspan: attrs.colspan ? Number(attrs.colspan) : 1, rowspan: attrs.rowspan ? Number(attrs.rowspan) : 1 },
    content: ensureEditorBlocks(childrenToEditor(children, marks)),
  }];
  return childrenToEditor(children, marks);
}

export function documentModelToEditorJSON(model) {
  if (model?.type !== modelFormat || !Array.isArray(model.content)) throw new TypeError("Expected a normalized Adigun document model.");
  const content = ensureEditorBlocks(childrenToEditor(model.content));
  return { type: "doc", content: content.length ? content : [{ type: "paragraph", attrs: modelAttrsToEditor(), content: [] }] };
}

function editorAttrsToModel(attrs = {}) {
  const result = {};
  if (attrs.textAlign) result.align = attrs.textAlign;
  if (attrs.indentLevel) result["data-indent-level"] = String(attrs.indentLevel);
  if (attrs.lineSpacing) result["data-line-spacing"] = String(attrs.lineSpacing);
  if (attrs.paragraphSpacing) result["data-paragraph-spacing"] = String(attrs.paragraphSpacing);
  if (attrs.caption) result["data-caption"] = "true";
  if (attrs.revisionId) {
    result["data-revision-id"] = attrs.revisionId;
    if (attrs.revisionAuthor) result["data-revision-author"] = attrs.revisionAuthor;
    if (attrs.revisionCreatedAt) result["data-revision-created-at"] = String(attrs.revisionCreatedAt);
  }
  const value = parseOrderedListOrdinal(attrs.value);
  if (value !== null) result.value = value;
  return result;
}

function markToModel(mark) {
  const attrs = mark.attrs || {};
  switch (mark.type) {
    case "bold": return { tag: "strong", attrs: {} };
    case "italic": return { tag: "em", attrs: {} };
    case "underline": return { tag: "u", attrs: {} };
    case "strike": return { tag: "s", attrs: {} };
    case "code": return { tag: "code", attrs: {} };
    case "link": return { tag: "a", attrs: attrs.href ? { href: attrs.href } : {} };
    case "textStyle": return { tag: "span", attrs: Object.fromEntries([
      ["data-font-family", attrs.fontFamily], ["data-font-size", attrs.fontSize], ["data-text-color", attrs.textColor], ["data-highlight-color", attrs.highlightColor],
    ].filter(([, value]) => value)) };
    case "trackedInsertion": return { tag: "ins", attrs: Object.fromEntries([
      ["data-revision-id", attrs.revisionId], ["data-revision-author", attrs.revisionAuthor], ["data-revision-created-at", attrs.revisionCreatedAt],
    ].filter(([, value]) => value)) };
    case "trackedDeletion": return { tag: "del", attrs: Object.fromEntries([
      ["data-revision-id", attrs.revisionId], ["data-revision-author", attrs.revisionAuthor], ["data-revision-created-at", attrs.revisionCreatedAt],
    ].filter(([, value]) => value)) };
    default: return null;
  }
}

function wrapTextMarks(node, marks = []) {
  let current = node;
  for (const mark of marks) {
    const mapped = markToModel(mark);
    if (mapped) current = { type: "element", ...mapped, children: [current] };
  }
  return current;
}

function editorNodeToModel(node) {
  if (node.type === "documentSheet") return node.content.flatMap(editorNodeToModel);
  if (node.type === "text") return wrapTextMarks({ type: "text", text: node.text }, node.marks);
  if (node.type === "image") return { type: "element", tag: "img", attrs: Object.fromEntries([
    ["src", node.attrs.src], ["alt", node.attrs.alt], ["width", node.attrs.width], ["height", node.attrs.height],
  ].filter(([, value]) => value !== null && value !== undefined && value !== "")), children: [] };
  if (node.type === "hardBreak") return { type: "element", tag: "br", attrs: {}, children: [] };
  if (node.type === "footnote") return { type: "element", tag: "span", attrs: {
    "data-footnote-text": node.attrs.text, ...(node.attrs.kind === "endnote" && { "data-footnote-kind": "endnote" }),
  }, children: [] };
  if (node.type === "equation") return { type: "element", tag: "span", attrs: {
    "data-equation-kind": node.attrs.kind, "data-equation-first": node.attrs.first, "data-equation-second": node.attrs.second,
  }, children: [] };
  if (node.type === "horizontalRule") return { type: "element", tag: "hr", attrs: {
    ...(node.attrs.pageBreak && { "data-page-break": "true" }),
    ...(node.attrs.sectionBreak && { "data-section-break": "nextPage" }),
    ...(node.attrs.sectionLayout && { "data-section-layout": node.attrs.sectionLayout }),
  }, children: [] };

  const children = (node.content || []).map(editorNodeToModel);
  const attrs = editorAttrsToModel(node.attrs);
  switch (node.type) {
    case "paragraph": return { type: "element", tag: "p", attrs, children };
    case "heading": return { type: "element", tag: `h${node.attrs.level}`, attrs, children };
    case "bulletList": return { type: "element", tag: "ul", attrs: {}, children };
    case "orderedList": {
      const start = parseOrderedListOrdinal(node.attrs.start);
      const listAttrs = start !== null && start !== 1 ? { start: String(start) } : {};
      if (node.attrs.generatedToc) listAttrs["data-generated-toc"] = "true";
      return { type: "element", tag: "ol", attrs: listAttrs, children };
    }
    case "listItem": return { type: "element", tag: "li", attrs, children };
    case "taskList": return { type: "element", tag: "ul", attrs: { "data-type": "taskList" }, children };
    case "taskItem": return { type: "element", tag: "li", attrs: { "data-type": "taskItem", "data-checked": String(Boolean(node.attrs.checked)) }, children };
    case "blockquote": return { type: "element", tag: "blockquote", attrs: {}, children };
    case "codeBlock": return { type: "element", tag: "pre", attrs: {}, children: [{ type: "text", text: (node.content || []).map((child) => child.text || "").join("") }] };
    case "table": {
      const groups = [];
      for (const row of node.content || []) {
        const section = ["thead", "tbody", "tfoot"].includes(row.attrs.section) ? row.attrs.section : "tbody";
        let group = groups[groups.length - 1];
        if (!group || group.tag !== section) { group = { tag: section, rows: [] }; groups.push(group); }
        group.rows.push(editorNodeToModel(row));
      }
      const sectionNodes = groups.map((group) => ({
        type: "element", tag: group.tag,
        attrs: group.tag === "thead" && node.attrs.pageHeaderCopy ? { "data-page-header-copy": "true" } : {},
        children: group.rows,
      }));
      return { type: "element", tag: "table", attrs: {}, children: sectionNodes };
    }
    case "tableRow": return { type: "element", tag: "tr", attrs: {}, children };
    case "tableCell": case "tableHeader": {
      const cellAttrs = { ...attrs };
      if (node.attrs.colspan > 1) cellAttrs.colspan = String(node.attrs.colspan);
      if (node.attrs.rowspan > 1) cellAttrs.rowspan = String(node.attrs.rowspan);
      return { type: "element", tag: node.type === "tableHeader" ? "th" : "td", attrs: cellAttrs, children };
    }
    default: throw new TypeError(`Unsupported editor node: ${node.type}`);
  }
}

export function editorJSONToDocumentModel(editorDocument) {
  const content = (editorDocument?.content || []).flatMap(editorNodeToModel);
  return { type: modelFormat, version: 1, content };
}

