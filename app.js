(() => {
  const $ = (selector) => document.querySelector(selector);
  const editorContainer = $("#document");
  let editor = editorContainer;
  const titleInput = $("#document-title");
  const saveState = $("#save-state");
  const toast = $("#toast");
  const ribbon = $("#ribbon-tools");
  const appShell = $(".app-shell");
  const assistant = $("#adigun-window");
  const assistantResizeHandle = $("#assistant-dock-resize");
  const documentTabStrip = $("#open-document-tabs");
  const documentTabList = $("#open-document-tab-list");
  const filePicker = $("#file-picker");
  const conversionFilePicker = $("#conversion-file-picker");
  const acceptedFileTypes = filePicker.accept;
  const imagePicker = $("#image-picker");
  const documentModel = window.AdigunDocumentModel;
  const DB_NAME = "adigunFreeDocEditor";
  const OPEN_DOCUMENT_SESSION_KEY = "adigun-open-document-session";
  let liveEditor;
  let editorResizeObserver;
  let database;
  let storageAvailability;
  let activeId = crypto.randomUUID();
  let lastSavedFor = activeId;
  let lastSavedAt = null;
  let activeTab = "home";
  let activeDocumentKind = "none";
  let activeWorkspaceMode = "landing";
  let openDocumentTabs = [];
  let assistantDockWidth = 310;
  try {
    const savedAssistantWidth = Number(localStorage.getItem("adigun-assistant-dock-width"));
    if (Number.isFinite(savedAssistantWidth) && savedAssistantWidth >= 260 && savedAssistantWidth <= 480) assistantDockWidth = savedAssistantWidth;
  } catch { /* Keep the default width when local preferences are unavailable. */ }
  let saveTimer;
  let editorPaginationTimer;
  let preparingDocumentPrint = false;
  let printingDocument = false;
  let toastTimer;
  let zoom = 100;
  let showIndentRuler = false;
  let formatPainter;
  let pdfUrl;
  let activePdfFile;
  let pageOrientation = "portrait";
  let paperSize = "a4";
  let pageCanvasDimensions = "";
  let pageMargins = "normal";
  let pageCustomMarginsMm = { top: 25.4, right: 25.4, bottom: 25.4, left: 25.4 };
  let pageNumbersEnabled = false;
  let pageHeaderText = "";
  let pageFooterText = "";
  let conversionSourceFile;
  let conversionOutputBlob;
  let conversionOutputName = "";
  let translationSourceText = "";
  let translationProvider = { endpoint: "", apiKey: "", languages: [], keyRequired: false };
  let translationOutputBlob;
  let translationOutputName = "";
  let tableInsertionRange;
  let imageInsertionRange;
  let activeImage;
  let imagePropertiesTarget;
  let reviewComments = [];
  let trackChangesEnabled = false;
  let reviewFilter = "all";
  let reviewSearch = "";
  let pendingReviewAnchor;
  let reviewHighlightTimer;
  let findMatches = [];
  let findMatchTotal = 0;
  let currentFindIndex = -1;
  let replacingAllMatches = false;
  let paragraphRulerBlocks = [];
  let paragraphRulerRange = null;
  const FIND_MATCH_LIMIT = 5000;
  let autosave = localStorage.getItem("adigun-autosave") !== "false";
  let theme = localStorage.getItem("adigun-theme") === "dark" ? "dark" : "light";
  const spellcheckLanguageOptions = new Map([["en-US", "English"], ["de-DE", "Deutsch"], ["fr-FR", "Français"], ["es-ES", "Español"]]);
  let spellcheckLanguage = localStorage.getItem("adigun-spellcheck-language") || "en-US";

  function destroyLiveEditor() {
    if (!liveEditor) return;
    const content = editor.innerHTML;
    const inlineStyle = editor.style.cssText;
    liveEditor?.destroy();
    liveEditor = undefined;
    editorContainer.replaceChildren();
    editorContainer.className = "document-page";
    editorContainer.style.cssText = inlineStyle;
    editorContainer.contentEditable = String(activeWorkspaceMode === "document");
    editorContainer.setAttribute("role", "textbox");
    editorContainer.setAttribute("aria-label", "Document content");
    editorContainer.setAttribute("aria-multiline", "true");
    editorContainer.setAttribute("spellcheck", "true");
    editorContainer.innerHTML = content;
    editor = editorContainer;
    editorResizeObserver?.observe(editor);
  }

  function setDocumentContent(html) {
    const content = html || "<p><br></p>";
    if (liveEditor) {
      liveEditor.commands.setContent(content, { emitUpdate: false });
      updateHistoryAvailability();
      return;
    }
    editor.innerHTML = content;
    const createLiveEditor = window.AdigunEditorRuntime?.createLiveEditor;
    if (editor.contentEditable === "true" && typeof createLiveEditor === "function") {
      liveEditor = createLiveEditor.call(window.AdigunEditorRuntime, {
        element: editorContainer,
        onUpdate: () => {
          updateHistoryAvailability();
          if (trackChangesEnabled || !$("#review-comments").hidden) renderTrackedChanges();
          countWords();
          saveDocument();
        },
      });
      editor = liveEditor.view.dom;
      editor.style.cssText = editorContainer.style.cssText;
      editorContainer.style.cssText = "";
      editorContainer.className = "document-host";
      editorContainer.removeAttribute("role");
      editorContainer.removeAttribute("aria-label");
      editorContainer.removeAttribute("aria-multiline");
      editorContainer.removeAttribute("spellcheck");
      editor.classList.add("document-page");
      editor.setAttribute("role", "textbox");
      editor.setAttribute("aria-label", "Document content");
      editor.setAttribute("aria-multiline", "true");
      editor.setAttribute("spellcheck", "true");
      editorResizeObserver?.observe(editor);
      updateHistoryAvailability();
    }
  }
  const defaultPageLayout = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem("adigun-page-defaults") || "{}");
      return {
        paper: saved.paper === "letter" ? "letter" : "a4",
        orientation: saved.orientation === "landscape" ? "landscape" : "portrait",
        margins: ["narrow", "wide"].includes(saved.margins) ? saved.margins : "normal",
      };
    } catch {
      return { paper: "a4", orientation: "portrait", margins: "normal" };
    }
  })();
  document.documentElement.dataset.theme = theme;

  const supportedFontFamilies = ["Arial", "Calibri", "Cambria", "Courier New", "Georgia", "Tahoma", "Times New Roman", "Verdana"];

  function supportedFontFamily(value) {
    const name = String(value || "").split(",")[0].trim().replace(/^["\']|["\']$/g, "");
    return supportedFontFamilies.find((family) => family.toLowerCase() === name.toLowerCase()) || "";
  }

  const textColorOptions = [["#000000", "Black"], ["#404040", "Dark gray"], ["#C00000", "Red"], ["#ED7D31", "Orange"], ["#FFC000", "Gold"], ["#548235", "Green"], ["#4472C4", "Blue"], ["#7030A0", "Purple"], ["#00B0F0", "Cyan"], ["#FFFFFF", "White"]];
  const highlightColorOptions = [["#FFFF00", "Yellow"], ["#00FF00", "Bright green"], ["#00FFFF", "Cyan"], ["#FF00FF", "Magenta"], ["#0000FF", "Blue"], ["#FF0000", "Red"], ["#000080", "Dark blue"], ["#008080", "Dark cyan"], ["#008000", "Dark green"], ["#800080", "Dark magenta"], ["#800000", "Dark red"], ["#808000", "Dark yellow"], ["#808080", "Dark gray"], ["#C0C0C0", "Light gray"], ["#000000", "Black"], ["#FFFFFF", "White"]];
  const supportedColors = new Set([...textColorOptions, ...highlightColorOptions].map(([color]) => color));

  function supportedColor(value) {
    const source = String(value || "").trim();
    let match = source.match(/^#([\da-f]{3}|[\da-f]{6})$/i);
    if (match && match[1].length === 3) return supportedColor("#" + [...match[1]].map((digit) => digit + digit).join(""));
    if (!match) {
      match = source.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0|1|0?\.\d+))?\s*\)$/i);
      if (!match || match.slice(1, 4).some((channel) => Number(channel) > 255) || match[4] && Number(match[4]) < 1) return "";
      return supportedColor("#" + match.slice(1, 4).map((channel) => Number(channel).toString(16).padStart(2, "0")).join(""));
    }
    const color = source.toUpperCase();
    return supportedColors.has(color) ? color : "";
  }

  const toolsets = {
    format: [
      [{ label: "Bold", action: "bold", icon: "Bold", pressed: true }, { label: "Italic", action: "italic", icon: "Italic", pressed: true }, { label: "Underline", action: "underline", icon: "Underline", pressed: true }, { label: "Clear character formatting", action: "removeFormat", icon: "Clear formatting" }],
      [{ label: "Align left", action: "justifyLeft", icon: "Align left", pressed: true }, { label: "Center", action: "justifyCenter", icon: "Center", pressed: true }, { label: "Align right", action: "justifyRight", icon: "Align right", pressed: true }, { label: "Justify", action: "justifyFull", icon: "Justify", pressed: true }],
    ],
    file: [
      [{ label: "New document", action: "file-new", icon: "New document" }, { label: "Open a file", action: "file-open", icon: "Open a file" }, { label: "Save now", action: "file-save", icon: "Save now" }, { label: "Make a copy", action: "file-copy", icon: "Make a copy" }],
      [{ label: "Download Word", action: "file-docx", icon: "Download Word" }, { label: "Download HTML", action: "file-html", icon: "Download HTML" }],
      [{ label: "Print or save as PDF", action: "file-print", icon: "Print / PDF" }],
    ],
    home: [
      [{ label: "Font family", select: "font", options: [["", "Font"], ...supportedFontFamilies.map((family) => [family, family])] }, { label: "Text style", select: "block", options: [["p", "Normal"], ["h1", "Heading 1"], ["h2", "Heading 2"], ["h3", "Heading 3"], ["h4", "Heading 4"], ["h5", "Heading 5"], ["h6", "Heading 6"]] }, { label: "Font size", select: "size", options: [["11pt", "11"], ["14pt", "14"], ["18pt", "18"], ["24pt", "24"]] }],
      [{ label: "Text color", select: "text-color", options: [["", "Text color"], ...textColorOptions] }, { label: "Highlight color", select: "highlight-color", options: [["", "Highlight"], ...highlightColorOptions] }],
      [{ label: "Line spacing", select: "line-spacing", options: [["", "Line spacing"], ["1", "Single"], ["1.15", "1.15 lines"], ["1.5", "1.5 lines"], ["2", "Double"]] }, { label: "Paragraph spacing after", select: "paragraph-spacing", options: [["", "After paragraph"], ["0", "0 pt after"], ["6", "6 pt after"], ["12", "12 pt after"]] }],
      [{ label: "Bold", action: "bold", icon: "B", pressed: true }, { label: "Italic", action: "italic", icon: "I", pressed: true }, { label: "Underline", action: "underline", icon: "U", pressed: true }, { label: "Strikethrough", action: "strikeThrough", icon: "S̶ Strike", pressed: true }, { label: "Clear character formatting", action: "removeFormat", icon: "T× Clear" }],
      [{ label: "Bulleted list", action: "insertUnorderedList", icon: "• List", pressed: true }, { label: "Numbered list", action: "insertOrderedList", icon: "1. List", pressed: true }, { label: "Checklist", action: "taskList", icon: "☑ Checklist", pressed: true }],
      [{ label: "Decrease indent", action: "outdent", icon: "⇤ Outdent" }, { label: "Increase indent", action: "indent", icon: "⇥ Indent" }],
      [{ label: "Align left", action: "justifyLeft", icon: "☰", pressed: true }, { label: "Center", action: "justifyCenter", icon: "≡", pressed: true }, { label: "Align right", action: "justifyRight", icon: "☷", pressed: true }, { label: "Justify", action: "justifyFull", icon: "▤", pressed: true }],
    ],
    insert: [
      [
        { label: "Insert equation", action: "equation", icon: "∑ Equation" },
        { label: "Insert symbol", action: "symbol", icon: "Ω Symbol" },
      ],
      [{ label: "Add link", action: "link", icon: "↗ Link" }, { label: "Remove link", action: "unlink", icon: "↗̸" }],
      [{ label: "Insert today's date", action: "date", icon: "▦ Date" }, { label: "Insert divider", action: "divider", icon: "― Divider" }, { label: "Insert page break", action: "page-break", icon: "↧ Page break", title: "Insert page break (Ctrl+Enter or Command+Enter)", shortcut: "Control+Enter Meta+Enter" }, { label: "Insert table (first row is a header)", action: "table", icon: "▦ Table" }, { label: "Insert image from this device", action: "image", icon: "▧ Image" }, { label: "Edit selected image description and size", action: "image-properties", icon: "▧ Image properties" }],
      [{ label: "Insert row above", action: "table-row-above", icon: "▤ Row ↑" }, { label: "Insert row below", action: "table-row-below", icon: "▤ Row ↓" }, { label: "Insert column left", action: "table-column-left", icon: "▥ Col ←" }, { label: "Insert column right", action: "table-column-right", icon: "▥ Col →" }, { label: "Delete row", action: "table-row-delete", icon: "⌫ Row" }, { label: "Delete column", action: "table-column-delete", icon: "⌫ Col" }, { label: "Delete table", action: "table-delete", icon: "⌫ Table" }, { label: "Merge adjacent cells", action: "table-merge", icon: "▦ Merge" }, { label: "Merge cells vertically", action: "table-merge-vertical", icon: "▤ Merge ↓" }, { label: "Split merged cell", action: "table-split", icon: "▦ Split" }],
    ],
    layout: [
      [{ label: "Insert next-page section break", action: "section-break", icon: "↧ Section break" }],
      [{ label: "Current section setup", action: "section-setup", icon: "▯ Section setup" }],
      [{ label: "Page size", select: "paper", options: [["a4", "A4"], ["letter", "US Letter"]] }, { label: "Margins", select: "margins", options: [["normal", "Normal"], ["narrow", "Narrow"], ["wide", "Wide"], ["custom", "Custom"]] }, { label: "Custom margins", action: "custom-margins", icon: "↔ Custom margins" }, { label: "Orientation", action: "orientation", icon: "▯ Portrait" }, { label: "Header & footer", action: "page-header-footer", icon: "↕ Header / footer" }, { label: "Page numbers", action: "page-numbers", icon: "＃ Pages" }],
    ],
    references: [
      [{ label: "Document outline", action: "outline", icon: "☷ Outline" }, { label: "Quick overview", action: "quick-overview", icon: "✧ Quick overview" }],
      [{ label: "Insert or refresh table of contents", action: "contents", icon: "Table of contents" }],
      [{ label: "Insert footnote", action: "footnote", icon: "Footnote" }, { label: "Insert endnote", action: "endnote", icon: "Endnote" }],
      [{ label: "Insert caption", action: "caption", icon: "Caption" }],
    ],
    review: [
      [{ label: "Track changes", action: "track-changes", icon: "▤ Track changes" }, { label: "Add comment", action: "add-comment", icon: "▧ Comment" }, { label: "Review comments", action: "show-comments", icon: "☷ Comments" }],
      [{ label: "Spellcheck", action: "spellcheck", icon: "✓ Spellcheck", pressed: true }, { label: "Word count", action: "wordcount", icon: "# Word count" }],
    ],
    view: [
      [{ label: "Reading view", action: "reading-view", icon: "Reading view" }],
      [{ label: "Zoom out", action: "zoom-out", icon: "−" }, { label: "Zoom in", action: "zoom-in", icon: "+" }, { label: "Fit to width", action: "zoom-fit", icon: "↔ Fit width" }, { label: "Reset zoom", action: "zoom-reset", icon: "100%" }],
      [{ label: "Indent ruler", action: "indent-ruler", icon: "Indent ruler" }, { label: "Find and replace", action: "find", icon: "⌕ Find & replace" }, { label: "Toggle Adigun", action: "assistant", icon: "✧ Adigun" }],
    ],
  };

  function setStorageAvailability(available) {
    storageAvailability = available;
    const status = $("#local-storage-status");
    const label = $("#local-storage-label");
    const message = available ? "Saved on this device" : "Local saving unavailable";
    label.textContent = message;
    status.classList.toggle("checking", false);
    status.classList.toggle("available", available);
    status.classList.toggle("unavailable", !available);
    status.setAttribute("aria-label", message);
    if (activeWorkspaceMode === "landing") {
      $("#file-kind").textContent = available
        ? "Private by default · saved in this browser"
        : "Local saving unavailable · export documents to keep changes";
    }
  }

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("This browser does not support local document storage."));
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore("documents", { keyPath: "id" });
      request.onsuccess = () => { database = request.result; resolve(database); };
      request.onerror = () => reject(request.error || new Error("Local storage could not be opened."));
    });
  }

  function notify(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2600);
  }

  function formatSavedTime(timestamp, locale) {
    if (timestamp === undefined || timestamp === null || timestamp === "") return "";
    const date = new Date(Number(timestamp));
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: false });
  }

  function setSaveStatus(label, saving = false, savedAt) {
    if (lastSavedFor !== activeId) { lastSavedFor = activeId; lastSavedAt = null; }
    if (savedAt !== undefined && savedAt !== null) lastSavedAt = Number.isFinite(Number(savedAt)) ? Number(savedAt) : null;
    const saveLabel = $("#save-label");
    const saveTime = $("#save-time");
    saveLabel.textContent = label;
    const timeLabel = formatSavedTime(lastSavedAt);
    saveTime.hidden = !timeLabel;
    saveTime.textContent = timeLabel;
    if (timeLabel) {
      const date = new Date(lastSavedAt);
      saveTime.dateTime = date.toISOString();
      saveTime.setAttribute("aria-label", "Last saved " + date.toLocaleString());
      saveState.title = label === "Saved" ? "Last saved " + date.toLocaleString() : label + " · Last saved " + date.toLocaleString();
    } else {
      saveTime.removeAttribute("datetime");
      saveTime.removeAttribute("aria-label");
      saveState.title = label;
    }
    saveState.dataset.saveStatus = saving ? "saving" : label === "Saved" ? "saved" : label === "Autosave off" ? "paused" : "error";
  }

  function setTheme(value) {
    theme = value === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("adigun-theme", theme);
    const themeColor = $("meta[name=theme-color]");
    if (themeColor) themeColor.content = theme === "dark" ? "#0e1623" : "#0b1220";
  }

  function setSpellcheckLanguage(value) {
    spellcheckLanguage = spellcheckLanguageOptions.has(value) ? value : "en-US";
    editor.lang = spellcheckLanguage;
    localStorage.setItem("adigun-spellcheck-language", spellcheckLanguage);
    const select = $("#spellcheck-language");
    if (select) select.value = spellcheckLanguage;
    const indicator = $("#spellcheck-language-indicator");
    const label = spellcheckLanguageOptions.get(spellcheckLanguage);
    if (indicator) {
      indicator.textContent = label;
      indicator.setAttribute("aria-label", `Spellcheck language: ${label}. Open settings.`);
      indicator.title = `Spellcheck language: ${label}`;
    }
  }

  setTheme(theme);
  setSpellcheckLanguage(spellcheckLanguage);

  function title() {
    return titleInput.value.trim() || "Untitled document";
  }

  function formatDocumentTimestamp(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Saved on this device";
    return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  }

  function wordTotal(text) {
    return (text.match(/[\p{L}\p{N}]+(?:['’_-][\p{L}\p{N}]+)*/gu) || []).length;
  }

  function countWords() {
    const isEditableDocument = activeWorkspaceMode === "document";
    const plainText = isEditableDocument ? editor.innerText.trim() : "";
    applyPaperCanvasMinimumHeight();
    scheduleEditorPagination();
    const words = wordTotal(plainText);
    $("#word-count").textContent = `${words} ${words === 1 ? "word" : "words"}`;
    const characterCount = isEditableDocument ? plainText.length : null;
    $("#character-count").textContent = characterCount === null
      ? "— characters"
      : `${characterCount.toLocaleString()} ${characterCount === 1 ? "character" : "characters"}`;
    const pageCount = Math.max(1, editor.querySelectorAll(".document-sheet").length);
    $("#page-count").textContent = `${pageCount} ${pageCount === 1 ? "page" : "pages"}`;
    scheduleCurrentPageNavigation();
    $("#insight-words").textContent = isEditableDocument ? words.toLocaleString() : "—";
    $("#insight-characters").textContent = isEditableDocument ? plainText.length.toLocaleString() : "—";
    $("#insight-reading").textContent = isEditableDocument ? (words < 180 ? "<1 min" : `${Math.ceil(words / 180)} min`) : "—";
 
    renderOutline();
    const notes = isEditableDocument ? [...editor.querySelectorAll("[data-footnote-text]")] : [];
    for (const kind of ["footnote", "endnote"]) {
      const section = $(`#print-${kind}s`);
      const entries = notes.filter((marker) => (marker.dataset.footnoteKind || "footnote") === kind);
      section.hidden = !entries.length;
      section.querySelector("ol").replaceChildren(...entries.map((marker) => {
        const note = document.createElement("li");
        note.textContent = marker.dataset.footnoteText;
        return note;
      }));
    }
  }

  function editorOutlineHeadings() {
    const seenFlows = new Set();
    return [...editor.querySelectorAll("h1, h2, h3, h4, h5, h6")].filter((heading) => {
      const flowId = heading.getAttribute("data-page-flow-id");
      if (!flowId) return true;
      if (seenFlows.has(flowId)) return false;
      seenFlows.add(flowId);
      return true;
    });
  }
  function outlineHeadingText(heading) {
    const flowId = heading.getAttribute("data-page-flow-id");
    if (!flowId) return heading.innerText.trim() || "Untitled heading";
    return [...editor.querySelectorAll(`${heading.tagName.toLowerCase()}[data-page-flow-id="${flowId}"]`)]
      .map((fragment) => fragment.innerText)
      .join("")
      .trim() || "Untitled heading";
  }
  function renderOutline() {
    const panel = $("#document-outline");
    const list = $("#outline-list");
    if (!panel || !list || !panel.classList.contains("visible")) return;
    const headings = editorOutlineHeadings();
    const query = $("#outline-search").value.trim().toLocaleLowerCase();
    const visibleHeadings = headings.map((heading, index) => ({ heading, index, text: outlineHeadingText(heading) })).filter(({ text }) => text.toLocaleLowerCase().includes(query));
    $("#outline-count").textContent = `${headings.length} ${headings.length === 1 ? "heading" : "headings"}`;
    list.replaceChildren();
    for (const { heading, index, text } of visibleHeadings) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "outline-item outline-" + heading.tagName.toLowerCase();
      button.dataset.outlineIndex = String(index);
      button.setAttribute("aria-label", `Heading ${heading.tagName.slice(1)}: ${text}`);
      button.textContent = text;
      list.append(button);
    }
    const empty = $("#outline-empty");
    empty.hidden = visibleHeadings.length > 0;
    empty.textContent = headings.length && query ? "No headings match this filter." : "Add a heading from the Home ribbon to build an outline.";
    renderOutlineTextResults();
  }

  function renderOutlineTextResults() {
    const query = $("#outline-text-search").value.trim();
    const list = $("#outline-text-results");
    const count = $("#outline-text-count");
    list.replaceChildren();
    const { matches, total } = findTextMatches(query, false, { joinPageFragments: true });
    count.textContent = !query ? "" : total > 30 ? `Showing 30 of ${total} matches.` :
      `${total} ${total === 1 ? "match" : "matches"}.`;
    if (!matches.length) return;
    const text = editorText();
    for (const [index, { start, end }] of matches.slice(0, 30).entries()) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "break-navigation-item";
      const snippet = text.slice(start, Math.min(end, start + 60)) + text.slice(end, end + 25);
      button.textContent = `${index + 1}. ${snippet.trim()}`;
      button.addEventListener("click", () => {
        const range = rangeAtTextOffsets(start, end);
        if (!range) return;
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        range.endContainer.parentElement?.scrollIntoView({ block: "center" });
      });
      list.append(button);
    }
  }

  function renderPageNavigation() {
    const list = $("#break-navigation-list");
    if (!list) return;
    const sheets = [...editor.querySelectorAll(".document-sheet")];
    $("#break-navigation-count").textContent = `${sheets.length} ${sheets.length === 1 ? "page" : "pages"}`;
    const jump = $("#document-page-jump");
    jump.hidden = sheets.length === 0;
    jump.elements.page.max = sheets.length;
    $("#break-navigation-empty").hidden = sheets.length > 0;
    list.replaceChildren();
    if (!$("#document-outline").classList.contains("visible") || !$("#outline-pages").open) {
      updateCurrentPageNavigation();
      return;
    }
    sheets.forEach((sheet, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "break-navigation-item page-thumbnail-item";
      button.dataset.pageIndex = String(index);
      button.setAttribute("aria-label", `Go to page ${index + 1}`);

      const preview = document.createElement("span");
      preview.className = "page-thumbnail-preview";
      preview.setAttribute("aria-hidden", "true");
      const replica = sheet.cloneNode(true);
      replica.classList.add("document-page", "page-thumbnail-sheet");
      replica.removeAttribute("data-editor-page");
      replica.removeAttribute("role");
      replica.removeAttribute("aria-label");
      replica.setAttribute("contenteditable", "false");
      replica.setAttribute("aria-hidden", "true");
      replica.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
      replica.querySelectorAll("img").forEach((image) => {
        const placeholder = document.createElement("span");
        placeholder.className = "page-thumbnail-image";
        placeholder.setAttribute("aria-hidden", "true");
        placeholder.style.width = `${image.offsetWidth || 80}px`;
        placeholder.style.height = `${image.offsetHeight || 56}px`;
        image.replaceWith(placeholder);
      });
      const rect = sheet.getBoundingClientRect();
      const width = rect.width || 720;
      const height = rect.height || 960;
      const scale = Math.min(68 / width, 92 / height);
      replica.style.width = `${width}px`;
      replica.style.minHeight = `${height}px`;
      replica.style.maxWidth = "none";
      replica.style.margin = "0";
      replica.style.padding = getComputedStyle(sheet).padding;
      replica.style.transform = `scale(${scale})`;
      replica.style.transformOrigin = "top left";
      replica.style.pointerEvents = "none";
      preview.append(replica);

      const label = document.createElement("span");
      label.className = "page-thumbnail-label";
      label.textContent = `Page ${index + 1}`;
      button.append(preview, label);
      list.append(button);
    });
    updateCurrentPageNavigation();
  }
  function updateCurrentPageNavigation() {
    const sheets = [...editor.querySelectorAll(".document-sheet")];
    const output = $("#current-page-indicator");
    output.hidden = activeWorkspaceMode !== "document";
    if (output.hidden) return;
    const viewportCenter = window.innerHeight / 2;
    let currentIndex = 0;
    let closestDistance = Infinity;
    sheets.forEach((sheet, index) => {
      const rect = sheet.getBoundingClientRect();
      const distance = Math.max(rect.top - viewportCenter, viewportCenter - rect.bottom, 0);
      if (distance < closestDistance) { closestDistance = distance; currentIndex = index; }
    });
    output.textContent = `Page ${currentIndex + 1} of ${Math.max(1, sheets.length)}`;
    $("#break-navigation-list").querySelectorAll("[data-page-index]").forEach((button, index) => {
      if (index === currentIndex) {
        button.classList.add("active");
        button.setAttribute("aria-current", "page");
      } else {
        button.classList.remove("active");
        button.removeAttribute("aria-current");
      }
    });
  }
  let pageNavigationFrame = 0;
  function scheduleCurrentPageNavigation() {
    if (pageNavigationFrame) return;
    pageNavigationFrame = window.requestAnimationFrame(() => {
      pageNavigationFrame = 0;
      updateCurrentPageNavigation();
    });
  }
  window.addEventListener("scroll", scheduleCurrentPageNavigation, { passive: true });
  $(".workspace").addEventListener("scroll", scheduleCurrentPageNavigation, { passive: true });
  window.addEventListener("resize", scheduleCurrentPageNavigation);
  function scheduleEditorPagination() {
    clearTimeout(editorPaginationTimer);
    editorPaginationTimer = undefined;
    if (printingDocument) return;
    editorPaginationTimer = setTimeout(() => {
      editorPaginationTimer = undefined;
      paginateEditor();
    }, 120);
  }

  function canPrintDocument() {
    return activeWorkspaceMode === "document" && !$("#editor-card").classList.contains("landing");
  }

  async function printDocument() {
    if (preparingDocumentPrint || printingDocument || !canPrintDocument()) return;
    preparingDocumentPrint = true;
    const documentId = activeId;
    const documentEditor = editor;
    const nextFrame = () => new Promise((resolve) => window.requestAnimationFrame(resolve));
    const stillActive = () => activeId === documentId && editor === documentEditor && canPrintDocument();
    try {
      const images = [...editor.querySelectorAll("img")].filter((image) => typeof image.decode === "function");
      await Promise.allSettled([document.fonts?.ready, ...images.map((image) => image.decode())]);
      // Mixed sections can reflow after their geometry is applied. Measure the new layout before printing.
      for (let pass = 0; pass < 4; pass++) {
        await nextFrame();
        if (!stillActive()) return;
        clearTimeout(editorPaginationTimer);
        editorPaginationTimer = undefined;
        applyPaperCanvasMinimumHeight();
        paginateEditor();
        await nextFrame();
        if (!editorPaginationTimer) break;
      }
      if (!stillActive()) return;
      clearTimeout(editorPaginationTimer);
      editorPaginationTimer = undefined;
      window.print();
    } catch {
      notify("Could not prepare the document for printing.");
    } finally {
      preparingDocumentPrint = false;
    }
  }

  window.addEventListener("beforeprint", () => {
    if (!canPrintDocument()) return;
    if (editorPaginationTimer && !window.matchMedia("print").matches) paginateEditor();
    printingDocument = true;
    clearTimeout(editorPaginationTimer);
    editorPaginationTimer = undefined;
  });
  window.addEventListener("afterprint", () => {
    if (!printingDocument) return;
    printingDocument = false;
    if (canPrintDocument()) scheduleEditorPagination();
  });
  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
        !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "p" ||
        !canPrintDocument() || document.querySelector("dialog[open]")) return;
    event.preventDefault();
    void printDocument();
  });
  function mergePageFlowFragments(nodes) {
    const mergeNestedListFragments = (parent) => {
      if (!parent?.children) return;
      for (const child of [...parent.children]) mergeNestedListFragments(child);
      let previousList = null;
      for (const child of [...parent.children]) {
        if (!/^(UL|OL)$/.test(child.tagName)) { previousList = null; continue; }
        const flowId = child.getAttribute("data-page-flow-id") || "";
        if (flowId && flowId === previousList?.getAttribute("data-page-flow-id") && child.tagName === previousList.tagName) {
          while (child.firstChild) previousList.append(child.firstChild);
          child.remove();
        } else previousList = child;
      }
    };
    const mergeNestedTableFragments = (parent) => {
      if (!parent?.children) return;
      for (const child of [...parent.children]) mergeNestedTableFragments(child);
      let previousTable = null;
      for (const child of [...parent.children]) {
        if (child.tagName !== "TABLE") { previousTable = null; continue; }
        const flowId = child.getAttribute("data-page-flow-id") || "";
        if (!flowId || flowId !== previousTable?.getAttribute("data-page-flow-id")) { previousTable = child; continue; }
        for (const section of [...child.children]) {
          if (section.tagName === "COLGROUP" || section.tagName === "THEAD" && section.getAttribute("data-page-header-copy") === "true") { section.remove(); continue; }
          if (section.tagName === "TBODY" && previousTable.querySelector("tbody")) {
            const previousBody = previousTable.querySelector("tbody");
            while (section.firstChild) previousBody.append(section.firstChild);
            section.remove();
          } else previousTable.append(section);
        }
        child.remove();
        mergeTableRowFragments(previousTable);
      }
    };
    const mergeTableRowFragments = (table) => {
      if (!table || table.tagName !== "TABLE") return;
      for (const section of [...table.children].filter((child) => child.tagName === "TBODY")) {
        let previousRow = null;
        for (const row of [...section.children]) {
          if (row.tagName !== "TR") continue;
          const flowId = row.getAttribute("data-page-flow-id") || "";
          if (flowId && flowId === previousRow?.getAttribute("data-page-flow-id") && row.children.length === previousRow.children.length) {
            [...row.children].forEach((cell, index) => {
              while (cell.firstChild) previousRow.children[index].append(cell.firstChild);
            });
            row.remove();
          } else previousRow = row;
        }
        mergeNestedListFragments(section);
        mergeNestedTableFragments(section);
        section.querySelectorAll("[data-page-flow-id]").forEach((node) => node.removeAttribute("data-page-flow-id"));
      }
    };
    const mergeListItemFragments = (list) => {
      if (!list || !/^(UL|OL)$/.test(list.tagName)) return;
      let previousItem = null;
      for (const item of [...list.children]) {
        if (item.tagName !== "LI") continue;
        mergeListItemFragments(item.querySelector("ul, ol"));
        const flowId = item.getAttribute("data-page-flow-id") || "";
        if (flowId && flowId === previousItem?.getAttribute("data-page-flow-id")) {
          while (item.firstChild) previousItem.append(item.firstChild);
          item.remove();
          previousItem.removeAttribute("data-page-flow-id");
          previousItem.removeAttribute("data-page-flow-continuation");
        } else previousItem = item;
      }
    };
    const merged = [];
    let previousFlowId = "";
    let previousNode = null;
    for (const node of nodes) {
      const flowId = node.nodeType === Node.ELEMENT_NODE && /^(P|H[1-6]|UL|OL|TABLE)$/.test(node.tagName) ? node.getAttribute("data-page-flow-id") || "" : "";
      if (flowId && flowId === previousFlowId) {
        if (/^(UL|OL)$/.test(node.tagName)) mergeListItemFragments(previousNode);
        while (node.firstChild) {
          const child = node.firstChild;
          if (node.tagName === "TABLE" && (child.tagName === "COLGROUP" || child.tagName === "THEAD" && child.getAttribute("data-page-header-copy") === "true")) child.remove();
          else if (node.tagName === "TABLE" && child.tagName === "TBODY" && previousNode.querySelector("tbody")) {
            const body = previousNode.querySelector("tbody");
            while (child.firstChild) body.append(child.firstChild);
            child.remove();
          } else previousNode.append(child);
        }
        if (/^(UL|OL)$/.test(node.tagName)) mergeListItemFragments(previousNode);
        if (node.tagName === "TABLE") { mergeTableRowFragments(previousNode); mergeNestedListFragments(previousNode); mergeNestedTableFragments(previousNode); }
        if (/^(P|H[1-6])$/.test(node.tagName) && node.dataset.revisionId) {
          for (const key of ["revisionId", "revisionAuthor", "revisionCreatedAt"]) previousNode.dataset[key] = node.dataset[key];
        }
        node.remove();
        continue;
      }
      merged.push(node);
      previousNode = node;
      previousFlowId = flowId;
    }
    for (const node of merged) {
      node.removeAttribute?.("data-page-flow-id");
      if (/^(UL|OL)$/.test(node.tagName)) mergeListItemFragments(node);
      if (node.tagName === "TABLE") { mergeTableRowFragments(node); mergeNestedListFragments(node); mergeNestedTableFragments(node); }
    }
    return merged;
  }
  function paragraphTextNodes(paragraph) {
    const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (!node.parentElement?.closest('li[data-type="taskItem"] > label')) nodes.push(node);
    }
    return nodes;
  }
  function paragraphRange(paragraph, textNodes, start, end) {
    const pointAt = (offset, useNextAtBoundary) => {
      let total = 0;
      for (let index = 0; index < textNodes.length; index++) {
        const node = textNodes[index];
        const next = total + node.nodeValue.length;
        if (offset < next || offset === next && (!useNextAtBoundary || index === textNodes.length - 1)) return { node, offset: offset - total };
        total = next;
      }
      const last = textNodes[textNodes.length - 1];
      return last ? { node: last, offset: last.nodeValue.length } : null;
    };
    const first = pointAt(start, true);
    const last = pointAt(end, false);
    if (!first || !last) return null;
    const range = document.createRange();
    range.setStart(first.node, first.offset);
    range.setEnd(last.node, last.offset);
    return range;
  }
  function splitLongTextBlock(block, capacity, replaceBlock = true) {
    if (!/^(P|H[1-6]|LI|TD|TH)$/.test(block.tagName) || block.querySelector("img, ul, ol, table")) return [block];
    const textNodes = paragraphTextNodes(block);
    const text = textNodes.map((node) => node.nodeValue).join("");
    if (!text.trim()) return [block];
    const style = getComputedStyle(block);
    const verticalOverhead = ["marginTop", "marginBottom", "paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"]
      .reduce((sum, property) => sum + (parseFloat(style[property]) || 0), 0);
    const contentCapacity = Math.max(1, capacity - verticalOverhead);
    const wordEnds = [...text.matchAll(/\S+\s*/gu)].map((match) => match.index + match[0].length);
    if (!wordEnds.length || wordEnds[wordEnds.length - 1] !== text.length) wordEnds.push(text.length);
    const codePointEnds = [];
    let codePointOffset = 0;
    for (const character of text) { codePointOffset += character.length; codePointEnds.push(codePointOffset); }
    const chunks = [];
    let start = 0;
    while (start < text.length) {
      const fits = (end) => {
        const range = paragraphRange(block, textNodes, start, end);
        if (!range) return false;
        const rect = range.getBoundingClientRect();
        return rect.height > 0 && rect.height <= contentCapacity + 1;
      };
      const largestFit = (boundaries) => {
        let low = 0;
        let high = boundaries.length - 1;
        while (low <= high) {
          const middle = (low + high) >> 1;
          if (boundaries[middle] <= start) low = middle + 1;
          else high = middle - 1;
        }
        high = boundaries.length - 1;
        let best = -1;
        while (low <= high) {
          const middle = (low + high) >> 1;
          if (fits(boundaries[middle])) { best = boundaries[middle]; low = middle + 1; }
          else high = middle - 1;
        }
        return best;
      };
      let end = largestFit(wordEnds);
      if (end < 0) end = largestFit(codePointEnds);
      if (end < 0) return [block];
      const range = paragraphRange(block, textNodes, start, end);
      const fragment = block.cloneNode(false);
      fragment.append(range.cloneContents());
      chunks.push(fragment);
      start = end;
    }
    if (chunks.length < 2) return [block];
    const flowId = crypto.randomUUID();
    for (const [index, chunk] of chunks.entries()) {
      chunk.setAttribute("data-page-flow-id", flowId);
      if (index < chunks.length - 1 && chunk.getAttribute("data-revision-id")) {
        for (const attribute of ["data-revision-id", "data-revision-author", "data-revision-created-at"]) chunk.removeAttribute(attribute);
      }
      if (block.tagName === "LI" && index) {
        chunk.setAttribute("data-page-flow-continuation", "true");
        const list = block.parentElement;
        if (list?.tagName === "OL") {
          let ordinal = parseOrderedListOrdinal(list.getAttribute("start")) ?? 1;
          for (const item of list.children) {
            if (item.tagName !== "LI") continue;
            const value = parseOrderedListOrdinal(item.getAttribute("value"));
            if (value !== null) ordinal = value;
            if (item === block) break;
            if (item.getAttribute("data-page-flow-continuation") !== "true") ordinal++;
          }
          chunk.setAttribute("value", String(ordinal));
        }
      }
    }
    if (replaceBlock) block.replaceWith(...chunks);
    return chunks;
  }
  function splitListBetweenItems(list, capacity) {
    if (!/^(UL|OL)$/.test(list.tagName)) return [list];
    let items = [...list.children].filter((child) => child.tagName === "LI");
    if (!items.length) return [list];
    const style = getComputedStyle(list);
    const overhead = ["marginTop", "marginBottom", "paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"]
      .reduce((sum, property) => sum + (parseFloat(style[property]) || 0), 0);
    const itemCapacity = Math.max(1, capacity - overhead);
    for (const item of items) {
      const itemStyle = getComputedStyle(item);
      const height = item.getBoundingClientRect().height + parseFloat(itemStyle.marginTop || 0) + parseFloat(itemStyle.marginBottom || 0);
      if (height > itemCapacity) splitLongTextBlock(item, itemCapacity);
    }
    items = [...list.children].filter((child) => child.tagName === "LI");
    const groups = [];
    let group = [];
    let used = 0;
    for (const item of items) {
      const itemStyle = getComputedStyle(item);
      const height = item.getBoundingClientRect().height + parseFloat(itemStyle.marginTop || 0) + parseFloat(itemStyle.marginBottom || 0);
      if (group.length && used + height > itemCapacity) { groups.push(group); group = []; used = 0; }
      group.push(item);
      used += height;
    }
    if (group.length) groups.push(group);
    if (groups.length < 2) return [list];
    const listStart = Number(list.getAttribute("start")) || 1;
    let precedingItems = 0;
    const fragments = groups.map((groupItems) => {
      const fragment = list.cloneNode(false);
      if (list.tagName === "OL" && precedingItems) fragment.setAttribute("start", String(listStart + precedingItems));
      groupItems.forEach((item) => fragment.append(item));
      precedingItems += groupItems.filter((item) => item.getAttribute?.("data-page-flow-continuation") !== "true").length;
      return fragment;
    });
    const flowId = crypto.randomUUID();
    for (const fragment of fragments) fragment.setAttribute("data-page-flow-id", flowId);
    list.replaceWith(...fragments);
    return fragments;
  }
  function splitTableRowBetweenContent(row, capacity) {
    if (row.tagName !== "TR") return [row];
    const cells = [...row.children];
    if (cells.length < 1 || cells.some((cell) => !["TD", "TH"].includes(cell.tagName) || Number(cell.getAttribute("rowspan")) > 1)) return [row];
    const cellFragments = cells.map((cell) => {
      const meaningful = [...(cell.childNodes || cell.children || [])].filter((child) => child.nodeType !== Node.TEXT_NODE || child.nodeValue.trim());
      if (meaningful.length === 1 && meaningful[0].nodeType === Node.ELEMENT_NODE && meaningful[0].tagName === "TABLE") {
        const tables = splitTableBetweenRows(meaningful[0], capacity);
        if (tables.length > 1) return tables.map((table) => {
          const fragment = cell.cloneNode(false);
          fragment.append(table);
          return fragment;
        });
      }
      if (meaningful.length === 1 && meaningful[0].nodeType === Node.ELEMENT_NODE && /^(UL|OL)$/.test(meaningful[0].tagName)) {
        const lists = splitListBetweenItems(meaningful[0], capacity);
        if (lists.length > 1) return lists.map((list) => {
          const fragment = cell.cloneNode(false);
          fragment.append(list);
          return fragment;
        });
      }
      return splitLongTextBlock(cell, capacity, false);
    });
    const fragmentCount = Math.max(...cellFragments.map((fragments) => fragments.length));
    if (fragmentCount < 2) return [row];
    const flowId = crypto.randomUUID();
    return Array.from({ length: fragmentCount }, (_, index) => {
      const fragment = row.cloneNode(false);
      fragment.setAttribute("data-page-flow-id", flowId);
      cells.forEach((cell, cellIndex) => {
        const parts = cellFragments[cellIndex];
        const cellFragment = parts.length > 1 ? parts[index] || cell.cloneNode(false) : index ? cell.cloneNode(false) : cell.cloneNode(true);
        fragment.append(cellFragment);
      });
      return fragment;
    });
  }
  function groupTableRowsBySpans(bodies) {
    const groups = [];
    for (const section of bodies) {
      const rows = [...section.children].filter((row) => row.tagName === "TR");
      let group = [];
      let spanEnd = -1;
      rows.forEach((row, index) => {
        group.push({ section, row, height: row.getBoundingClientRect().height });
        for (const cell of row.children) {
          const span = Number(cell.getAttribute("rowspan")) || 1;
          if (span > 1) spanEnd = Math.max(spanEnd, index + span - 1);
        }
        if (index >= spanEnd) { groups.push(group); group = []; spanEnd = -1; }
      });
      if (group.length) groups.push(group);
    }
    return groups;
  }
  function splitTableBetweenRows(table, capacity) {
    if (table.tagName !== "TABLE") return [table];
    const sections = [...table.children];
    if (sections.some((section) => !["THEAD", "TBODY"].includes(section.tagName)) || sections.filter((section) => section.tagName === "THEAD").length > 1) return [table];
    const headers = sections.filter((section) => section.tagName === "THEAD");
    const bodies = sections.filter((section) => section.tagName === "TBODY");
    let entries = bodies.flatMap((section) => [...section.children].filter((row) => row.tagName === "TR").map((row) => ({ section, row, height: row.getBoundingClientRect().height })));
    if (!entries.length) return [table];
    const headerHeight = headers.flatMap((section) => [...section.children]).reduce((sum, row) => sum + row.getBoundingClientRect().height, 0);
    const rowHeight = entries.reduce((sum, entry) => sum + entry.height, headerHeight);
    const tableStyle = getComputedStyle(table);
    const tableHeight = table.getBoundingClientRect().height;
    const margins = parseFloat(tableStyle.marginTop || 0) + parseFloat(tableStyle.marginBottom || 0);
    const tableOverhead = Math.max(0, tableHeight - rowHeight) + margins;
    const bodyCapacity = capacity - tableOverhead - headerHeight;
    if (bodyCapacity < 1) return [table];
    table.style?.setProperty("--table-image-max-height", `${Math.max(1, bodyCapacity - 24)}px`);
    entries = bodies.flatMap((section) => [...section.children].filter((row) => row.tagName === "TR").map((row) => ({ section, row, height: row.getBoundingClientRect().height })));
    for (const entry of entries) {
      if (entry.height <= bodyCapacity) continue;
      const rowFragments = splitTableRowBetweenContent(entry.row, bodyCapacity);
      if (rowFragments.length > 1) entry.row.replaceWith(...rowFragments);
    }
    entries = bodies.flatMap((section) => [...section.children].filter((row) => row.tagName === "TR").map((row) => ({ section, row, height: row.getBoundingClientRect().height })));
    const rowGroups = groupTableRowsBySpans(bodies);
    const groups = [];
    let pageGroups = [];
    let used = 0;
    for (const rowGroup of rowGroups) {
      const groupHeight = rowGroup.reduce((sum, entry) => sum + entry.height, 0);
      if (pageGroups.length && used + groupHeight > bodyCapacity) { groups.push(pageGroups.flat()); pageGroups = []; used = 0; }
      pageGroups.push(rowGroup);
      used += groupHeight;
    }
    if (pageGroups.length) groups.push(pageGroups.flat());
    if (groups.length < 2) return [table];
    const fragments = groups.map((groupEntries, index) => {
      const fragment = table.cloneNode(false);
      for (const section of sections) {
        if (section.tagName === "THEAD") {
          const header = section.cloneNode(true);
          if (index) header.setAttribute("data-page-header-copy", "true");
          fragment.append(header);
          continue;
        }
        const rows = groupEntries.filter((entry) => entry.section === section).map((entry) => entry.row);
        if (!rows.length) continue;
        const body = section.cloneNode(false);
        rows.forEach((row) => body.append(row));
        fragment.append(body);
      }
      return fragment;
    });
    const flowId = crypto.randomUUID();
    for (const fragment of fragments) fragment.setAttribute("data-page-flow-id", flowId);
    table.replaceWith(...fragments);
    return fragments;
  }
  function sectionCanvasGeometry(layout) {
    const [short, long] = layout.paper === "letter" ? [215.9, 279.4] : [210, 297];
    const [width, height] = layout.orientation === "landscape" ? [long, short] : [short, long];
    const factor = editor.clientWidth / width;
    const margins = layout.customMarginsMm;
    return { height: height * factor, millimeters: height,
      padding: Object.fromEntries(Object.entries(margins).map(([side, value]) => [side, value * factor])) };
  }

  function decorateSectionPage(sheet, layout) {
    const key = layout ? JSON.stringify(layout) + ":" + editor.clientWidth : "";
    if ((sheet.dataset.sectionGeometry || "") === key) return false;
    if (!layout) {
      delete sheet.dataset.sectionGeometry;
      delete sheet.dataset.sectionPage;
      for (const property of ["--section-height", "--section-print-height", "--section-padding", "--section-print-padding", "--page-image-max-height"]) sheet.style.removeProperty(property);
      return true;
    }
    const geometry = sectionCanvasGeometry(layout);
    sheet.dataset.sectionGeometry = key;
    sheet.dataset.sectionPage = layout.paper + "-" + layout.orientation;
    sheet.style.setProperty("--section-height", `${geometry.height}px`);
    sheet.style.setProperty("--section-print-height", `${geometry.millimeters - 0.5}mm`);
    sheet.style.setProperty("--section-padding", Object.values(geometry.padding).map((value) => `${value}px`).join(" "));
    sheet.style.setProperty("--section-print-padding", Object.values(layout.customMarginsMm).map((value) => `${value}mm`).join(" "));
    sheet.style.setProperty("--page-image-max-height", `${Math.max(32, geometry.height - geometry.padding.top - geometry.padding.bottom - 32)}px`);
    return true;
  }

  let lastChecklistPagination;
  function paginateEditor() {
    if (!canPrintDocument()) return;
    if (editor.querySelector('ul[data-type="taskList"]')) {
      const geometry = getComputedStyle(editor);
      const fingerprint = JSON.stringify([
        editor.clientWidth, geometry.getPropertyValue("--paper-min-height"), zoom,
        $("#editor-card").className, documentModel.fromDOM(editor),
      ]);
      if (!preparingDocumentPrint && lastChecklistPagination?.editor === editor &&
          lastChecklistPagination.fingerprint === fingerprint && editor.querySelector('ul[data-type="taskList"][data-page-flow-id]')) return;
      lastChecklistPagination = { editor, fingerprint };
    } else lastChecklistPagination = undefined;
    const savedSelection = captureEditorSelection();
    const existing = [...editor.children];
    const nodes = mergePageFlowFragments(existing.flatMap((child) => child.classList?.contains("document-sheet") ? [...child.childNodes] : [child]));
    const minHeight = parseFloat(getComputedStyle(editor).getPropertyValue("--paper-min-height")) || editor.clientHeight || 900;
    const probe = existing.find((child) => child.classList?.contains("document-sheet"));
    const style = probe ? getComputedStyle(probe) : getComputedStyle(editor);
    let capacity = Math.max(120, minHeight - parseFloat(style.paddingTop || 0) - parseFloat(style.paddingBottom || 0));
    let sectionLayout = null;
    const imageMaxHeight = Math.max(96, capacity - 32);
    existing.filter((child) => child.classList?.contains("document-sheet") && !child.dataset.sectionPage).forEach((sheet) => sheet.style.setProperty("--page-image-max-height", `${imageMaxHeight}px`));
    const pages = [];
    let page = [];
    let used = 0;
    const flush = () => { if (page.length) pages.push({ items: page, layout: sectionLayout }); page = []; used = 0; };
    for (const node of nodes) {
      const isBreak = node.nodeType === Node.ELEMENT_NODE && node.matches('hr[data-page-break="true"]');
      if (isBreak) {
        if (!page.length) page = [];
        page.push(node);
        flush();
        const requested = documentModel.readSectionLayout(node.getAttribute("data-section-layout"));
        if (requested) {
          sectionLayout = { ...currentPageFurniture(), ...sectionLayout, ...requested };
          const geometry = sectionCanvasGeometry(sectionLayout);
          capacity = Math.max(32, geometry.height - geometry.padding.top - geometry.padding.bottom);
        }
        continue;
      }
      const rectHeight = node.nodeType === Node.ELEMENT_NODE ? node.getBoundingClientRect().height : 0;
      const nodeStyle = node.nodeType === Node.ELEMENT_NODE ? getComputedStyle(node) : null;
      const blockHeight = rectHeight + (nodeStyle ? parseFloat(nodeStyle.marginTop || 0) + parseFloat(nodeStyle.marginBottom || 0) : 0);
      if (blockHeight > capacity && (/^(P|H[1-6])$/.test(node.tagName || "") || /^(UL|OL|TABLE)$/.test(node.tagName || ""))) {
        if (page.length) flush();
        const fragments = /^(UL|OL)$/.test(node.tagName || "") ? splitListBetweenItems(node, capacity) : node.tagName === "TABLE" ? splitTableBetweenRows(node, capacity) : splitLongTextBlock(node, capacity);
        if (fragments.length > 1) {
          fragments.forEach((fragment, index) => {
            const fragmentStyle = getComputedStyle(fragment);
            const fragmentHeight = fragment.getBoundingClientRect().height + parseFloat(fragmentStyle.marginTop || 0) + parseFloat(fragmentStyle.marginBottom || 0);
            if (page.length && used + fragmentHeight > capacity) flush();
            page.push(fragment);
            used += fragmentHeight;
            if (index < fragments.length - 1) flush();
          });
          continue;
        }
      }
      if (page.length && used + blockHeight > capacity) flush();
      page.push(node);
      used += blockHeight;
    }
    flush();
    if (!pages.length) pages.push({ items: [], layout: null });
    const oldSheets = existing.filter((child) => child.classList?.contains("document-sheet"));
    updatePageNumberLabels(oldSheets, pages.length, pages);
    const unchanged = oldSheets.length === pages.length && pages.every(({ items }, index) =>
      items.length === oldSheets[index].childNodes.length && items.every((node, childIndex) => node === oldSheets[index].childNodes[childIndex]));
    if (unchanged) {
      let geometryChanged = false;
      if (liveEditor) {
        const { doc, tr } = liveEditor.state;
        doc.forEach((node, offset, index) => {
          if (node.type.name !== "documentSheet") return;
          const template = document.createElement("div");
          decorateSectionPage(template, pages[index]?.layout);
          const sectionGeometry = template.dataset.sectionGeometry || null;
          if (node.attrs.sectionGeometry === sectionGeometry) return;
          tr.setNodeMarkup(offset, undefined, { ...node.attrs, sectionGeometry,
            sectionPage: template.dataset.sectionPage || null, sectionStyle: template.getAttribute("style") });
        });
        if (tr.docChanged) {
          tr.setMeta("addToHistory", false).setMeta("preventUpdate", true);
          liveEditor.view.dispatch(tr);
          geometryChanged = true;
        }
      } else oldSheets.forEach((sheet, index) => { if (decorateSectionPage(sheet, pages[index].layout)) geometryChanged = true; });
      if (geometryChanged) scheduleEditorPagination();
      renderPageNavigation();
      return;
    }
    $("#editor-card").classList.add("paper-layout");
    const fragment = document.createDocumentFragment();
    pages.forEach(({ items, layout }, index) => {
      const sheet = document.createElement("div");
      sheet.className = "document-sheet";
      sheet.dataset.editorPage = "true";
      sheet.style.setProperty("--page-image-max-height", `${imageMaxHeight}px`);
      sheet.setAttribute("role", "group");
      sheet.setAttribute("aria-label", `Page ${index + 1}`);
      decorateSectionPage(sheet, layout);
      items.forEach((node) => sheet.append(node));
      fragment.append(sheet);
    });
    updatePageNumberLabels([...fragment.children], pages.length, pages);
    editor.replaceChildren(fragment);
    if (pages.some(({ layout }) => layout)) scheduleEditorPagination();
    restoreEditorSelection(savedSelection);
    renderPageNavigation();
    renderOutline();
    $("#page-count").textContent = `${pages.length} ${pages.length === 1 ? "page" : "pages"}`;
  }
  function captureEditorSelection() {
    const selection = window.getSelection();
    const isInsideEditor = (node) => node === editor || Boolean(node && editor.contains(node));
    if (!selection?.rangeCount || !isInsideEditor(selection.anchorNode) || !isInsideEditor(selection.focusNode)) return null;
    return {
      anchorNode: selection.anchorNode,
      anchorOffset: selection.anchorOffset,
      focusNode: selection.focusNode,
      focusOffset: selection.focusOffset,
      anchorTextOffset: editorOffset(selection.anchorNode, selection.anchorOffset),
      focusTextOffset: editorOffset(selection.focusNode, selection.focusOffset),
      focused: document.activeElement === editor || Boolean(document.activeElement && editor.contains(document.activeElement)),
    };
  }

  function restoreEditorSelection(savedSelection) {
    if (!savedSelection) return false;
    const isInsideEditor = (node) => node === editor || Boolean(node && editor.contains(node));
    if (savedSelection.focused) editor.focus({ preventScroll: true });
    const selection = window.getSelection();
    if (!selection) return false;
    if (savedSelection.anchorTextOffset >= 0 && savedSelection.focusTextOffset >= 0) {
      const start = Math.min(savedSelection.anchorTextOffset, savedSelection.focusTextOffset);
      const end = Math.max(savedSelection.anchorTextOffset, savedSelection.focusTextOffset);
      const range = rangeAtTextOffsets(start, end);
      if (range && typeof selection.setBaseAndExtent === "function") {
        const backward = savedSelection.anchorTextOffset > savedSelection.focusTextOffset;
        selection.setBaseAndExtent(
          backward ? range.endContainer : range.startContainer,
          backward ? range.endOffset : range.startOffset,
          backward ? range.startContainer : range.endContainer,
          backward ? range.startOffset : range.endOffset
        );
        return true;
      }
      if (range) { selection.removeAllRanges(); selection.addRange(range); return true; }
    }
    if (!isInsideEditor(savedSelection.anchorNode) || !isInsideEditor(savedSelection.focusNode)) return false;
    try {
      selection.setBaseAndExtent(savedSelection.anchorNode, savedSelection.anchorOffset, savedSelection.focusNode, savedSelection.focusOffset);
      return true;
    } catch { return false; }
  }

  function normalizeReviewComments(value) {
    if (!Array.isArray(value)) return [];
    return value.filter((item) => item && typeof item.quote === "string" && typeof item.body === "string")
      .slice(0, 500)
      .map((item) => ({
        id: typeof item.id === "string" ? item.id : crypto.randomUUID(),
        start: Number.isInteger(item.start) && item.start >= 0 ? item.start : 0,
        quote: item.quote.slice(0, 4000),
        before: typeof item.before === "string" ? item.before.slice(-32) : "",
        after: typeof item.after === "string" ? item.after.slice(0, 32) : "",
        body: item.body.slice(0, 2000),
        author: typeof item.author === "string" && item.author.trim() ? item.author.trim().slice(0, 80) : "You",
        createdAt: Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
        resolved: Boolean(item.resolved),
      }))
      .filter((item) => item.quote.trim() && item.body.trim());
  }

  function editorText() {
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    let text = "";
    let node;
    while ((node = walker.nextNode())) text += node.nodeValue;
    return text;
  }

  function editorOffset(node, offset) {
    if (!node || (node !== editor && !editor.contains(node))) return -1;
    const range = document.createRange();
    range.selectNodeContents(editor);
    range.setEnd(node, offset);
    return range.toString().length;
  }

  function rangeAtTextOffsets(start, end) {
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    let total = 0;
    let startPoint;
    let endPoint;
    let node;
    while ((node = walker.nextNode())) {
      const next = total + node.nodeValue.length;
      if (!startPoint && start < next) startPoint = { node, offset: Math.max(0, start - total) };
      if (end <= next) { endPoint = { node, offset: Math.max(0, end - total) }; break; }
      total = next;
    }
    if (!startPoint || !endPoint) return null;
    const range = document.createRange();
    range.setStart(startPoint.node, Math.min(startPoint.offset, startPoint.node.nodeValue.length));
    range.setEnd(endPoint.node, Math.min(endPoint.offset, endPoint.node.nodeValue.length));
    return range;
  }

  function findTextMatches(query, matchCase, { joinPageFragments = false } = {}) {
    if (!query) return { matches: [], total: 0 };
    const escaped = [...query].map((character) => "\\^$.*+?()[]{}|".includes(character) ? "\\" + character : character).join("");
    const matcher = new RegExp(escaped, matchCase ? "g" : "gi");
    const matches = [];
    let total = 0;
    let offset = 0;
    let text = "";
    let block;
    function collectMatches() {
      matcher.lastIndex = 0;
      for (const result of text.matchAll(matcher)) {
        total++;
        const start = offset + result.index;
        if (matches.length < FIND_MATCH_LIMIT) matches.push({ start, end: start + result[0].length });
      }
      offset += text.length;
      text = "";
    }
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const nextBlock = node.parentElement?.closest("p,h1,h2,h3,h4,h5,h6,pre") ?? node.parentElement;
      if (block !== nextBlock) {
        const flow = joinPageFragments && nextBlock?.getAttribute("data-page-flow-id");
        if (!flow || flow !== block?.getAttribute("data-page-flow-id")) collectMatches();
      }
      block = nextBlock;
      text += node.nodeValue;
    }
    collectMatches();
    return { matches, total };
  }

  function clearFindHighlights() {
    if (typeof CSS !== "undefined" && CSS.highlights) {
      CSS.highlights.delete("adigun-find");
      CSS.highlights.delete("adigun-find-current");
    }
  }

  function updateFindHighlights() {
    if (typeof CSS === "undefined" || !CSS.highlights || typeof Highlight === "undefined") return;
    const ranges = findMatches.map((match) => rangeAtTextOffsets(match.start, match.end)).filter(Boolean);
    const current = currentFindIndex >= 0 ? rangeAtTextOffsets(findMatches[currentFindIndex].start, findMatches[currentFindIndex].end) : null;
    if (ranges.length) CSS.highlights.set("adigun-find", new Highlight(...ranges));
    else CSS.highlights.delete("adigun-find");
    if (current) CSS.highlights.set("adigun-find-current", new Highlight(current));
    else CSS.highlights.delete("adigun-find-current");
  }

  function updateFindStatus() {
    const status = $("#find-count");
    if (!status) return;
    const query = $("#find-query").value;
    if (!query) status.textContent = "Enter text to find.";
    else if (!findMatchTotal) status.textContent = "No matches.";
    else {
      const totalLabel = findMatchTotal > FIND_MATCH_LIMIT ? `${FIND_MATCH_LIMIT.toLocaleString()}+ matches` : `${findMatchTotal} match${findMatchTotal === 1 ? "" : "es"}`;
      const position = currentFindIndex >= 0 ? `Match ${currentFindIndex + 1} of ${totalLabel}.` : totalLabel;
      status.textContent = findMatchTotal > FIND_MATCH_LIMIT ? `${position} Narrow the search to replace all.` : position;
    }
    const hasMatches = findMatches.length > 0;
    $("#find-previous").disabled = !hasMatches;
    $("#find-next").disabled = !hasMatches;
    $("#replace-current").disabled = !hasMatches;
    $("#replace-all").disabled = !hasMatches || findMatchTotal > FIND_MATCH_LIMIT;
  }

  function refreshFindMatches(reset = false) {
    const result = findTextMatches($("#find-query").value, $("#find-match-case").checked);
    findMatches = result.matches;
    findMatchTotal = result.total;
    if (reset) currentFindIndex = findMatches.length ? 0 : -1;
    else if (findMatches.length) currentFindIndex = Math.min(Math.max(currentFindIndex, 0), findMatches.length - 1);
    else currentFindIndex = -1;
    updateFindHighlights();
    updateFindStatus();
  }

  function showFindMatch(index) {
    const match = findMatches[index];
    const range = match && rangeAtTextOffsets(match.start, match.end);
    if (!range) return;
    const rect = range.getBoundingClientRect();
    if (rect.width || rect.height) window.scrollBy({ top: rect.top - 140, behavior: "smooth" });
    updateFindHighlights();
    updateFindStatus();
  }

  function navigateFindMatch(direction) {
    if (!findMatches.length) { refreshFindMatches(true); return; }
    currentFindIndex = (currentFindIndex + direction + findMatches.length) % findMatches.length;
    showFindMatch(currentFindIndex);
  }

  function openFindDialog(focusReplacement = false) {
    if (activePdfFile || $("#editor-card").classList.contains("landing") || editor.hidden) {
      notify("Open an editable document to use Find and replace.");
      return;
    }
    const selection = window.getSelection();
    if (selection?.toString() && editor.contains(selection.anchorNode)) $("#find-query").value = selection.toString().slice(0, 2000);
    const dialog = $("#find-dialog");
    const reading = appShell.classList.contains("reading-document");
    dialog.toggleAttribute("data-find-only", reading);
    $("#find-title").textContent = reading ? "Find in document" : "Find and replace";
    $("#close-find").setAttribute("aria-label", reading ? "Close Find" : "Close Find and replace");
    if (!dialog.open) dialog.showModal();
    refreshFindMatches(true);
    if (findMatches.length) showFindMatch(0);
    const input = $(focusReplacement && !reading ? "#replace-query" : "#find-query");
    input.focus();
    input.select();
  }

  function replaceFindMatch(match, replacement, reopenDialog = true) {
    if (appShell.classList.contains("reading-document")) return false;
    const dialog = $("#find-dialog");
    const shouldReopen = dialog.open && reopenDialog;
    if (dialog.open) dialog.close();
    const range = rangeAtTextOffsets(match.start, match.end);
    if (!range) { if (shouldReopen) dialog.showModal(); return false; }
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    editor.focus({ preventScroll: true });
    const before = editorText();
    const expected = before.slice(0, match.start) + replacement + before.slice(match.end);
    document.execCommand("insertText", false, replacement);
    if (editorText() !== expected) {
      if (shouldReopen) dialog.showModal();
      return false;
    }
    countWords();
    saveDocument();
    if (shouldReopen) dialog.showModal();
    return true;
  }

  function resolveReviewCommentStart(comment, text) {
    const quote = comment.quote;
    if (!quote) return -1;
    let start = comment.start;
    if (text.slice(start, start + quote.length) !== quote) {
      const matches = [];
      let cursor = text.indexOf(quote);
      while (cursor !== -1) { matches.push(cursor); cursor = text.indexOf(quote, cursor + 1); }
      if (matches.length === 1) start = matches[0];
      else if (matches.length > 1) {
        const score = (index) => {
          const before = text.slice(Math.max(0, index - comment.before.length), index);
          const after = text.slice(index + quote.length, index + quote.length + comment.after.length);
          let beforeMatch = 0;
          while (beforeMatch < before.length && before[before.length - 1 - beforeMatch] === comment.before[comment.before.length - 1 - beforeMatch]) beforeMatch++;
          let afterMatch = 0;
          while (afterMatch < after.length && after[afterMatch] === comment.after[afterMatch]) afterMatch++;
          return beforeMatch + afterMatch;
        };
        const ranked = matches.map((index) => ({ index, score: score(index) })).sort((a, b) => b.score - a.score);
        if (ranked[0].score === 0 || ranked[0].score === ranked[1].score) return -1;
        start = ranked[0].index;
      } else return -1;
    }
    return start >= 0 && start + quote.length <= text.length ? start : -1;
  }

  function reviewCommentRange(comment, text = editorText()) {
    const start = resolveReviewCommentStart(comment, text);
    return start < 0 ? null : rangeAtTextOffsets(start, start + comment.quote.length);
  }

  function updateReviewHighlights() {
    if (typeof CSS === "undefined" || !CSS.highlights || typeof Highlight === "undefined") return;
    const text = editorText();
    const ranges = reviewComments.filter((comment) => !comment.resolved).map((comment) => reviewCommentRange(comment, text)).filter(Boolean);
    if (ranges.length) CSS.highlights.set("adigun-review-comments", new Highlight(...ranges));
    else CSS.highlights.delete("adigun-review-comments");
  }

  function renderReviewComments() {
    const list = $("#review-comment-list");
    if (!list) return;
    list.replaceChildren();
    const openCount = reviewComments.filter((comment) => !comment.resolved).length;
    $("#review-comment-count").textContent = `${reviewComments.length} comments · ${openCount} open`;
    const query = reviewSearch.trim().toLocaleLowerCase();
    const sorted = [...reviewComments]
      .filter((comment) => reviewFilter === "all" || (reviewFilter === "resolved") === comment.resolved)
      .filter((comment) => !query || `${comment.quote} ${comment.body} ${comment.author}`.toLocaleLowerCase().includes(query))
      .sort((a, b) => b.createdAt - a.createdAt);
    for (const comment of sorted) {
      const card = document.createElement("article");
      card.className = "review-comment";
      const heading = document.createElement("div");
      heading.className = "review-comment-meta";
      const author = document.createElement("strong");
      author.textContent = comment.author;
      const time = document.createElement("time");
      const date = new Date(comment.createdAt);
      time.textContent = Number.isNaN(date.getTime()) ? "Saved locally" : date.toLocaleDateString();
      heading.append(author, time);
      const quote = document.createElement("p");
      quote.className = "review-comment-quote";
      quote.textContent = `“${comment.quote}”`;
      const body = document.createElement("p");
      body.className = "review-comment-body";
      body.textContent = comment.body;
      const actions = document.createElement("div");
      actions.className = "review-comment-actions";
      const go = document.createElement("button");
      go.type = "button";
      go.className = "review-comment-link";
      go.dataset.commentGo = comment.id;
      go.textContent = "Go to text";
      const resolve = document.createElement("button");
      resolve.type = "button";
      resolve.className = "review-comment-resolve";
      resolve.dataset.commentResolve = comment.id;
      resolve.textContent = comment.resolved ? "Reopen" : "Resolve";
      actions.append(go, resolve);
      card.append(heading, quote, body, actions);
      if (comment.resolved) card.classList.add("resolved");
      list.append(card);
    }
    const empty = $("#review-comments-empty");
    empty.hidden = sorted.length > 0;
    empty.textContent = reviewComments.length
      ? "No comments match these filters."
      : "Select text and use Review → Add comment to start a discussion.";
    updateReviewHighlights();
    renderTrackedChanges();
  }

  function showReviewPanel(open = true) {
    const panel = $("#review-comments");
    if (!panel) return;
    if (open && window.matchMedia("(max-width: 1050px)").matches) toggleAssistant(false);
    panel.hidden = !open;
    $("#editor-layout").classList.toggle("has-review", open);
    if (open) {
      showOutlinePanel(false);
      renderReviewComments();
    }
  }

  function showOutlinePanel(open) {
    const panel = $("#document-outline");
    if (!panel) return;
    $("#editor-layout").classList.toggle("has-outline", open);
    panel.classList.toggle("visible", open);
    panel.classList.toggle("mobile-open", open);
    if (open) {
      showReviewPanel(false);
      if (window.matchMedia("(max-width: 1050px)").matches) toggleAssistant(false);
      renderOutline();
    }
    renderPageNavigation();
    $("#toggle-outline").setAttribute("aria-expanded", String(open));
  }

  const revisionSelector = "ins[data-revision-id], del[data-revision-id], p[data-revision-id], :is(h1,h2,h3,h4,h5,h6)[data-revision-id]";
  function trackedRevisionNodes(root = editor) {
    return [...root.querySelectorAll(revisionSelector)];
  }

  function trackedRevisionGroups(root = editor) {
    const groups = new Map();
    for (const node of trackedRevisionNodes(root)) {
      const id = node.dataset.revisionId;
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(node);
    }
    return groups;
  }

  function isTrackedParagraph(node) {
    return /^(P|H[1-6])$/.test(node?.tagName || "");
  }

  function goToTrackedRevision(id) {
    const revision = trackedRevisionNodes().find((item) => item.dataset.revisionId === id);
    if (!revision) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    revision.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
    revision.classList.add("review-location-highlight");
    window.setTimeout(() => revision.classList.remove("review-location-highlight"), 1800);
  }

  function renderTrackedChanges() {
    const list = $("#tracked-revision-list");
    if (!list) return;
    const revisions = [...trackedRevisionGroups().values()];
    $("#tracked-revision-count").textContent = `${revisions.length} pending ${revisions.length === 1 ? "change" : "changes"}`;
    list.replaceChildren();
    for (const nodes of revisions) {
      const revision = nodes[0];
      const card = document.createElement("article");
      card.className = "tracked-revision";
      const meta = document.createElement("div");
      meta.className = "tracked-revision-meta";
      const label = document.createElement("strong");
      label.textContent = revision.tagName.toLowerCase() === "ins" ? "Inserted text" : "Deleted text";
      const author = document.createElement("span");
      author.textContent = revision.dataset.revisionAuthor || "You";
      meta.append(label, author);
      const quote = document.createElement("p");
      quote.className = "tracked-revision-quote";
      const preview = nodes.map((node) => isTrackedParagraph(node) ? "\n" : node.textContent).join("").trim();
      quote.textContent = preview || (nodes.some(isTrackedParagraph) ? "(paragraph break)" : "(empty text)");
      const actions = document.createElement("div");
      actions.className = "tracked-revision-actions";
      const go = document.createElement("button");
      go.type = "button";
      go.dataset.revisionGo = revision.dataset.revisionId;
      go.textContent = "Go to text";
      actions.append(go);
      for (const [action, text] of [["accept", "Accept"], ["reject", "Reject"]]) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.revisionAction = action;
        button.dataset.revisionId = revision.dataset.revisionId;
        button.textContent = text;
        actions.append(button);
      }
      card.append(meta, quote, actions);
      list.append(card);
    }
    $("#tracked-revisions-empty").hidden = revisions.length > 0;
    for (const action of ["accept-all", "reject-all"]) {
      const button = document.querySelector(`[data-revision-action="${action}"]`);
      if (button) button.disabled = revisions.length === 0;
    }
  }

  function settleTrackedRevision(revision, accept) {
    if (!revision?.parentNode) return;
    if (isTrackedParagraph(revision)) {
      const next = revision.nextElementSibling;
      for (const key of ["revisionId", "revisionAuthor", "revisionCreatedAt"]) delete revision.dataset[key];
      if (accept && isTrackedParagraph(next)) {
        revision.append(...next.childNodes);
        if (next.dataset.revisionId) Object.assign(revision.dataset, next.dataset);
        next.remove();
      }
    } else if (revision.tagName.toLowerCase() === "ins") {
      if (accept) revision.replaceWith(...revision.childNodes);
      else revision.remove();
    } else if (revision.tagName.toLowerCase() === "del") {
      if (accept) revision.remove();
      else revision.replaceWith(...revision.childNodes);
    }
  }

  function settleTrackedRevisions(ids, accept) {
    const groups = trackedRevisionGroups();
    const selected = ids.flatMap((id) => groups.get(id) || []);
    if (!selected.some(isTrackedParagraph)) {
      selected.forEach((node) => settleTrackedRevision(node, accept));
      return;
    }
    // Work on logical paragraphs so a visual sheet boundary cannot prevent a join.
    const root = document.createElement("div");
    root.innerHTML = documentModel.toHTML(documentModel.fromDOM(editor));
    const idSet = new Set(ids);
    const nodes = trackedRevisionNodes(root).filter((node) => idSet.has(node.dataset.revisionId));
    nodes.filter((node) => !isTrackedParagraph(node)).forEach((node) => settleTrackedRevision(node, accept));
    // Join from the end so each marked break retains its original successor.
    nodes.filter(isTrackedParagraph).reverse().forEach((node) => settleTrackedRevision(node, accept));
    setDocumentContent(root.innerHTML);
    scheduleEditorPagination();
  }

  function resolveTrackedRevision(id, action) {
    settleTrackedRevisions([id], action === "accept");
    renderTrackedChanges();
    renderReviewComments();
    saveDocument();
    countWords();
  }

  function resolveAllTrackedRevisions(accept) {
    const revisions = [...trackedRevisionGroups().keys()];
    settleTrackedRevisions(revisions, accept);
    renderTrackedChanges();
    renderReviewComments();
    saveDocument();
    countWords();
    notify(`${accept ? "Accepted" : "Rejected"} ${revisions.length} pending ${revisions.length === 1 ? "change" : "changes"}.`);
  }

  function createTrackedRevision(tag, content, metadata = {}) {
    const revision = document.createElement(tag);
    revision.dataset.revisionId = metadata.revisionId || crypto.randomUUID();
    revision.dataset.revisionAuthor = metadata.revisionAuthor || "You";
    revision.dataset.revisionCreatedAt = metadata.revisionCreatedAt || String(Date.now());
    if (typeof content === "string") revision.textContent = content;
    else revision.append(content);
    return revision;
  }

  function trackAcrossParagraphs(root, range, startBlock, endBlock) {
    const blocks = [...root.children].flatMap((child) =>
      child.matches(".document-sheet") ? [...child.children] : [child]);
    const start = blocks.indexOf(startBlock);
    const end = blocks.indexOf(endBlock);
    if (start < 0 || end <= start) return false;
    const selected = blocks.slice(start, end + 1);
    if (!selected.every(isTrackedParagraph) || selected.some((block) => block.matches(revisionSelector))) return false;
    if (range.cloneContents().querySelector("img")) return false;
    const { startContainer, startOffset, endContainer, endOffset } = range;
    const metadata = { revisionId: crypto.randomUUID(), revisionAuthor: "You", revisionCreatedAt: String(Date.now()) };
    for (let index = selected.length - 1; index >= 0; index--) {
      const block = selected[index];
      const next = selected[index + 1];
      const part = document.createRange();
      part.selectNodeContents(block);
      if (block === startBlock) part.setStart(startContainer, startOffset);
      if (block === endBlock) part.setEnd(endContainer, endOffset);
      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      const segments = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!part.intersectsNode(node)) continue;
        if (node.nodeType === Node.TEXT_NODE) {
          const from = part.startContainer === node ? part.startOffset : 0;
          const to = part.endContainer === node ? part.endOffset : node.length;
          if (from < to) segments.push({ node, from, to });
        } else if (node.tagName === "BR" && !node.classList.contains("ProseMirror-trailingBreak") && !node.classList.contains("ProseMirror-gapcursor")) {
          segments.push({ node });
        }
      }
      let firstDeletion;
      for (const { node, from, to } of segments) {
        let selectedNode = node;
        if (node.nodeType === Node.TEXT_NODE) {
          if (to < node.length) node.splitText(to);
          if (from > 0) selectedNode = node.splitText(from);
        }
        const deletion = createTrackedRevision("del", document.createDocumentFragment(), metadata);
        selectedNode.replaceWith(deletion);
        deletion.append(selectedNode);
        firstDeletion ||= deletion;
      }
      // Consecutive visual fragments of one paragraph have no logical break.
      if (next && (!block.dataset.pageFlowId || block.dataset.pageFlowId !== next.dataset.pageFlowId)) {
        Object.assign(block.dataset, metadata);
      }
      if (block === startBlock) {
        if (firstDeletion) {
          range.setStartBefore(firstDeletion);
          range.collapse(true);
        } else {
          range.selectNodeContents(block);
          range.collapse(false);
        }
      }
    }
    return true;
  }

  function handleTrackedBeforeInput(event, type = event.inputType) {
    if (!trackChangesEnabled || editor.contentEditable !== "true" || !event.cancelable || event.isComposing) return;
    const isBackwardDelete = type === "deleteContentBackward";
    const isForwardDelete = type === "deleteContentForward";
    const isInsert = type === "insertText" || type === "insertFromPaste";
    if (!isBackwardDelete && !isForwardDelete && !isInsert) return;
    const value = isInsert ? (type === "insertFromPaste" ? event.dataTransfer?.getData("text/plain") || event.data || "" : event.data || "") : "";
    if (isInsert && (!value || /[\r\n]/.test(value))) return;
    const selection = window.getSelection();
    if (!selection?.rangeCount || !editor.contains(selection.anchorNode) || !editor.contains(selection.focusNode)) return;
    let range = selection.getRangeAt(0).cloneRange();
    const startNode = range.startContainer.nodeType === Node.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement;
    const existingRevision = startNode?.closest("ins[data-revision-id], del[data-revision-id]");
    if (existingRevision) {
      if (existingRevision.tagName.toLowerCase() === "del" && isInsert && range.collapsed) {
        range.setStartAfter(existingRevision);
        range.collapse(true);
      } else return;
    }
    if (range.cloneContents().querySelector?.(revisionSelector)) return;
    const blockSelector = "p,h1,h2,h3,h4,h5,h6,li,td,th,blockquote,pre";
    if (range.collapsed && !isInsert) {
      const textNode = range.startContainer;
      if (textNode.nodeType !== Node.TEXT_NODE) return;
      if (isBackwardDelete && range.startOffset > 0) range.setStart(textNode, range.startOffset - 1);
      else if (isForwardDelete && range.startOffset < textNode.nodeValue.length) range.setEnd(textNode, range.startOffset + 1);
      else return;
    }
    const startElement = range.startContainer.nodeType === Node.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement;
    const endElement = range.endContainer.nodeType === Node.ELEMENT_NODE ? range.endContainer : range.endContainer.parentElement;
    const startBlock = startElement?.closest(blockSelector);
    const endBlock = endElement?.closest(blockSelector);
    if (!startBlock || !endBlock || range.toString().length > 4000) return;
    const crossesParagraphs = startBlock !== endBlock;
    let draft;
    let caretOffset;
    if (crossesParagraphs) {
      caretOffset = editorOffset(range.startContainer, range.startOffset);
      draft = editor.cloneNode(true);
      const locateInDraft = (node) => {
        if (node === editor) return draft;
        return locateInDraft(node.parentNode).childNodes[[...node.parentNode.childNodes].indexOf(node)];
      };
      const draftRange = document.createRange();
      draftRange.setStart(locateInDraft(range.startContainer), range.startOffset);
      draftRange.setEnd(locateInDraft(range.endContainer), range.endOffset);
      if (!trackAcrossParagraphs(draft, draftRange, locateInDraft(startBlock), locateInDraft(endBlock))) return;
      range = draftRange;
    }
    event.preventDefault();
    if (!range.collapsed) {
      const deleted = range.extractContents();
      if (deleted.textContent) {
        const deletion = createTrackedRevision("del", deleted);
        range.insertNode(deletion);
        range.setStartAfter(deletion);
        range.collapse(true);
      }
    }
    if (isInsert) {
      const previousNode = range.startContainer.nodeType === Node.ELEMENT_NODE ? range.startContainer.childNodes[range.startOffset - 1] : null;
      if (previousNode?.tagName?.toLowerCase() === "ins" && previousNode.dataset.revisionAuthor === "You") {
        previousNode.append(document.createTextNode(value));
        range.setStartAfter(previousNode);
      } else {
        const insertion = createTrackedRevision("ins", value);
        range.insertNode(insertion);
        range.setStartAfter(insertion);
      }
      range.collapse(true);
    }
    if (draft) {
      setDocumentContent(documentModel.toHTML(documentModel.fromDOM(draft)));
      const offset = caretOffset + (isInsert ? value.length : 0);
      restoreEditorSelection({ anchorTextOffset: offset, focusTextOffset: offset });
    } else {
      selection.removeAllRanges();
      selection.addRange(range);
    }
    renderTrackedChanges();
    countWords();
    saveDocument();
    return true;
  }

  function openCommentDialog() {
    const selection = window.getSelection();
    if (editor.contentEditable !== "true" || !selection?.rangeCount || selection.isCollapsed || !editor.contains(selection.anchorNode) || !editor.contains(selection.focusNode)) {
      notify("Select text in the document before adding a comment.");
      return;
    }
    const range = selection.getRangeAt(0);
    const start = editorOffset(range.startContainer, range.startOffset);
    const end = editorOffset(range.endContainer, range.endOffset);
    const text = editorText();
    const quote = text.slice(start, end);
    if (start < 0 || end <= start || !quote.trim()) {
      notify("Select text in the document before adding a comment.");
      return;
    }
    if (quote.length > 4000) { notify("Select 4,000 characters or fewer to anchor a comment."); return; }
    pendingReviewAnchor = {
      start,
      quote,
      before: text.slice(Math.max(0, start - 32), start),
      after: text.slice(end, end + 32),
    };
    $("#comment-quote").textContent = `“${quote}”`;
    $("#comment-text").value = "";
    $("#comment-dialog").showModal();
    $("#comment-text").focus();
  }

  function goToReviewComment(id) {
    const comment = reviewComments.find((item) => item.id === id);
    const range = comment && reviewCommentRange(comment);
    if (!range) { notify("The commented text could not be found in this document."); return; }
    editor.focus({ preventScroll: true });
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    const element = range.startContainer.parentElement;
    element?.scrollIntoView({ block: "center", behavior: "auto" });
  }

  function captureDocumentRecord(id, documentTitle) {
    return {
      id,
      title: documentTitle,
      content: documentModel.fromDOM(editor),
      contentFormat: documentModel.format,
      reviewComments: reviewComments.map((comment) => ({ ...comment })),
      trackChanges: trackChangesEnabled,
      layout: { paper: paperSize, orientation: pageOrientation, margins: pageMargins, customMarginsMm: pageCustomMarginsMm, pageNumbers: pageNumbersEnabled, header: pageHeaderText, footer: pageFooterText },
      kind: "document",
    };
  }

  function makeDocumentCopy() {
    if (activeDocumentKind !== "document" || activeWorkspaceMode !== "document") return;
    if (!database) { notify("Local storage is unavailable."); return; }
    const copyTitle = title().slice(0, 90) + " (copy)";
    try {
      const copy = captureDocumentRecord(crypto.randomUUID(), copyTitle);
      const transaction = database.transaction("documents", "readwrite");
      transaction.oncomplete = () => notify(`Saved “${copyTitle}” in My documents.`);
      transaction.onabort = () => notify("Could not save a copy on this device.");
      transaction.objectStore("documents").add({ ...copy, updatedAt: Date.now() });
    } catch {
      notify("Could not save a copy on this device.");
    }
  }

  function saveDocument(force = false, immediate = false) {
    if (activeDocumentKind !== "document" || activeWorkspaceMode !== "document") return false;
    clearTimeout(saveTimer);
    const tabRevision = markActiveDocumentTabDirty();
    if (!autosave && !force) { setSaveStatus("Autosave off"); return false; }
    if (!database) { setSaveStatus("Local save unavailable"); return false; }
    setSaveStatus("Saving…", true);
    const documentId = activeId;
    const documentTitle = title();
    const openTab = openDocumentTabs.find((item) => item.id === documentId);
    if (openTab && openTab.title !== documentTitle) { openTab.title = documentTitle; renderOpenDocumentTabs(); }
    const record = captureDocumentRecord(documentId, documentTitle);
    const persist = () => new Promise((resolve) => {
      const updatedAt = Date.now();
      const isCurrentSave = () => activeId === documentId && openTab?.revision === tabRevision;
      let failed = false;
      const fail = () => {
        if (failed) return;
        failed = true;
        if (isCurrentSave()) {
          setSaveStatus("Save failed");
          notify("Could not save this document on your device.");
        }
        resolve(false);
      };
      let tx;
      try {
        tx = database.transaction("documents", "readwrite");
        tx.objectStore("documents").put({ ...record, updatedAt });
      } catch { fail(); return; }
      tx.oncomplete = () => {
        const savedTab = openDocumentTabs.find((item) => item.id === documentId);
        if (savedTab && savedTab.revision === tabRevision) { savedTab.dirty = false; renderOpenDocumentTabs(); }
        if (isCurrentSave()) { setSaveStatus("Saved", false, updatedAt); countWords(); }
        resolve(true);
      };
      tx.onerror = fail;
      tx.onabort = fail;
    });
    if (immediate) { saveTimer = undefined; return persist(); }
    saveTimer = setTimeout(persist, 280);
    return undefined;
  }

  function setTitle(value) {
    titleInput.value = value || "Untitled document";
    $("#stage-title").textContent = title();
    const tab = activeDocumentKind === "none" ? undefined : openDocumentTabs.find((item) => item.id === activeId);
    if (tab && tab.title !== title()) { tab.title = title(); renderOpenDocumentTabs(); }
  }

  function markActiveDocumentTabDirty() {
    const tab = openDocumentTabs.find((item) => item.id === activeId);
    if (!tab) return undefined;
    tab.revision = (tab.revision || 0) + 1;
    tab.dirty = true;
    renderOpenDocumentTabs();
    return tab.revision;
  }

  function warnBeforeLeavingWithUnsavedChanges(event) {
    event.preventDefault();
    event.returnValue = true;
  }

  function renderOpenDocumentTabs() {
    if (openDocumentTabs.some(tab => tab.dirty)) window.addEventListener("beforeunload", warnBeforeLeavingWithUnsavedChanges);
    else window.removeEventListener("beforeunload", warnBeforeLeavingWithUnsavedChanges);
    documentTabList.replaceChildren();
    const visible = openDocumentTabs.length > 0 && activeDocumentKind !== "none" && activeWorkspaceMode !== "landing" && activeWorkspaceMode !== "list";
    documentTabStrip.hidden = !visible;
    for (const item of openDocumentTabs) {
      const wrapper = document.createElement("div");
      wrapper.className = `open-document-tab-item${item.id === activeId && item.kind === activeDocumentKind ? " active" : ""}`;
      const tab = document.createElement("button");
      tab.className = "open-document-tab";
      tab.type = "button";
      tab.id = `open-document-tab-${item.id}`;
      tab.dataset.documentTab = item.id;
      tab.dataset.kind = item.kind;
      tab.setAttribute("aria-pressed", String(item.id === activeId && item.kind === activeDocumentKind));
      tab.tabIndex = item.id === activeId && item.kind === activeDocumentKind ? 0 : -1;
      tab.textContent = item.title;
      tab.title = item.dirty ? `${item.title} · Unsaved changes` : item.title;
      tab.setAttribute("aria-label", item.dirty ? `${item.title}, unsaved changes` : item.title);
      if (item.dirty) {
        const marker = document.createElement("span");
        marker.className = "open-document-tab-dirty";
        marker.setAttribute("aria-hidden", "true");
        tab.append(marker);
      }
      const close = document.createElement("button");
      close.className = "open-document-tab-close";
      close.type = "button";
      close.dataset.closeDocumentTab = item.id;
      close.setAttribute("aria-label", `Close ${item.title}`);
      close.textContent = "×";
      wrapper.append(tab, close);
      documentTabList.append(wrapper);
    }
    documentTabList.querySelector(".open-document-tab-item.active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function serializeOpenDocumentSession(tabs, currentId) {
    const documentIds = [...new Set(tabs.filter((item) => item.kind === "document").map((item) => item.id).filter((id) => typeof id === "string" && id.length <= 64))].slice(-100);
    if (!documentIds.length) return null;
    return JSON.stringify({ version: 1, documentIds, activeId: documentIds.includes(currentId) ? currentId : null });
  }

  function parseOpenDocumentSession(raw) {
    if (typeof raw !== "string" || raw.length > 8192) return null;
    try {
      const state = JSON.parse(raw);
      if (state?.version !== 1 || !Array.isArray(state.documentIds)) return null;
      const documentIds = [...new Set(state.documentIds.filter((id) => typeof id === "string" && id.length > 0 && id.length <= 64))].slice(-100);
      if (!documentIds.length) return null;
      return { documentIds, activeId: documentIds.includes(state.activeId) ? state.activeId : null };
    } catch { return null; }
  }

  function readOpenDocumentSession() {
    try { return parseOpenDocumentSession(sessionStorage.getItem(OPEN_DOCUMENT_SESSION_KEY)); }
    catch { return null; }
  }

  function persistOpenDocumentSession() {
    try {
      const state = serializeOpenDocumentSession(openDocumentTabs, activeDocumentKind === "document" ? activeId : null);
      if (state) sessionStorage.setItem(OPEN_DOCUMENT_SESSION_KEY, state);
      else sessionStorage.removeItem(OPEN_DOCUMENT_SESSION_KEY);
    } catch { /* The open tabs still work for the current page session. */ }
  }

  function registerOpenDocumentTab(tab) {
    const existing = openDocumentTabs.find((item) => item.id === tab.id);
    if (existing) Object.assign(existing, tab);
    else openDocumentTabs.push(tab);
    renderOpenDocumentTabs();
    persistOpenDocumentSession();
  }

  async function flushActiveDocument() {
    if (activeDocumentKind !== "document") return true;
    return (await saveDocument(true, true)) === true;
  }

  let switchingEditor = false;
  appShell.addEventListener("click", async event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.("#workspace-nav a[data-editor], #workspace-nav a[href='./ai.html'], .suite-switcher a");
    if (!link || activeDocumentKind !== "document") return;
    event.preventDefault();
    if (switchingEditor) return;
    switchingEditor = true;
    try {
      if (!(await flushActiveDocument())) {
        notify("Save the open document before switching tools.");
        return;
      }
      location.assign(link.href);
    } finally {
      switchingEditor = false;
    }
  });

  function setWorkspaceMode(mode) {
    $("#pdf-preview-tools").hidden = mode !== "pdf";
    $("#pdf-transfer-status").textContent = "";
    $("#pdf-transfer-fallback").hidden = true;
    const isDocument = mode === "document";
    formatPainter = undefined;
    appShell.classList.toggle("editing-document", isDocument);
    appShell.classList.remove("reading-document");
    $("#toggle-reading-view").setAttribute("aria-pressed", "false");
    $("#reading-find").hidden = true;
    $("#reading-print").hidden = true;
    $("#toggle-reading-view").textContent = "Reading view";
    placeStudioControls();
    $("#document-command-actions").hidden = !isDocument;
    const isConversion = mode === "conversion";
    const fileToolModes = ["conversion", "merge", "compress", "unzip", "translate"];
    const isFileTool = fileToolModes.includes(mode);
    if (document.body.classList.contains("studio-route")) {
      const tool = mode === "conversion" ? "convert" : mode;
      const previousTool = activeFileTool();
      if (isFileTool && previousTool !== tool) history.pushState(null, "", "#studio/" + tool);
      else if (!isFileTool && previousTool) history.pushState(null, "", "#studio");
    }
    if (!isDocument) destroyLiveEditor();
    $("#workspace").classList.toggle("mode-no-document-title", ["landing", "list", "conversion", "merge", "compress", "unzip", "translate"].includes(mode));
    $("#conversion-workspace").hidden = !isConversion;
    for (const tool of ["merge", "compress", "unzip", "translate"]) $("#" + tool + "-workspace").hidden = mode !== tool;
    if (!isFileTool) { editor.hidden = false; $(".page-footer").hidden = false; }
    $("#document-ruler").hidden = !isDocument || !showIndentRuler;
    if (!isDocument) $("#editor-card").classList.remove("paper-layout");
    if (liveEditor) liveEditor.setEditable(isDocument);
    editor.contentEditable = String(isDocument);
    titleInput.readOnly = !isDocument;
    showOutlinePanel(false);
    if (!isDocument) { $("#review-comments").hidden = true; $("#editor-layout").classList.remove("has-review"); }
    if (!isDocument) { $("#document-outline").classList.remove("mobile-open"); $("#review-comments").hidden = true; $("#editor-layout").classList.remove("has-review"); }
    $("#toggle-outline").hidden = !isDocument;
    $("#toggle-outline").setAttribute("aria-expanded", "false");
    $(".ribbon-tabs").hidden = !isDocument;
    ribbon.hidden = !isDocument;
    $("#undo").hidden = !isDocument;
    $("#redo").hidden = !isDocument;
    $("#save-document").hidden = !isDocument;
    $("#export-html").hidden = ["list", "landing", "conversion", "merge", "compress", "unzip", "translate"].includes(mode);
    $("#export-docx").hidden = !isDocument;
    $("#export-html").lastElementChild.textContent = mode === "pdf" ? "Download PDF" : "Export HTML";
    if (isFileTool) { editor.hidden = true; $(".page-footer").hidden = true; }
    if (isDocument || mode === "pdf") setActiveNavigationItem($("#workspace-home"));
    activeWorkspaceMode = mode;
    renderOpenDocumentTabs();
    updateParagraphRuler();
  }

  function setActiveNavigationItem(activeItem) {
    document.querySelectorAll("#workspace-home, .nav-item[data-view]").forEach((item) => {
      const current = item === activeItem;
      item.classList.toggle("active", current);
      if (current) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
  }

  const desktopStudio = window.matchMedia("(min-width: 1051px)");
  function placeStudioControls() {
    const wideEditor = desktopStudio.matches && appShell.classList.contains("editing-document");
    const statusContainer = wideEditor ? $(".studio-docs-masthead") : $(".topbar-title");
    if (saveState.parentElement !== statusContainer) statusContainer.append(saveState);
    const help = $("#keyboard-shortcuts");
    const helpAnchor = wideEditor ? saveState : $(".topbar-actions .action-divider");
    if (wideEditor) {
      if (saveState.nextElementSibling !== help) helpAnchor.after(help);
    } else if (help.nextElementSibling !== helpAnchor) {
      helpAnchor.before(help);
    }
  }
  desktopStudio.addEventListener("change", placeStudioControls);

  function setMobileMenu(open) {
    const nav = $("#workspace-nav");
    const button = $("#mobile-menu");
    nav.classList.toggle("mobile-open", open);
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Close workspace menu" : "Open workspace menu");
    if (open) $("#close-workspace-menu").focus();
    $("#workspace").inert = open;
  }

  $("#close-workspace-menu").addEventListener("click", () => {
    setMobileMenu(false);
    $("#mobile-menu").focus();
  });

  function openFilePicker(accept = acceptedFileTypes) {
    filePicker.value = "";
    filePicker.accept = accept;
    filePicker.click();
  }

  const meetingText = (text, accent = false) => `<span data-font-family="Arial" style="font-family:Arial${accent ? ";color:#4472C4" : ""}"${accent ? ' data-text-color="#4472C4"' : ""}>${text}</span>`;
  const documentTemplates = {
    meeting: {
      title: "Meeting notes",
      name: "Meeting notes",
      layout: { margins: "narrow" },
      content: `<h1>${meetingText("Meeting Notes")}</h1><hr><p><strong>${meetingText("Date:")}</strong>${meetingText(" [Date]")}<br><strong>${meetingText("Attendees:")}</strong>${meetingText(" [Names]")}<br><strong>${meetingText("Topic:")}</strong>${meetingText(" [Meeting topic]")}</p>` +
        `<h2>${meetingText("1. Key Takeaways", true)}</h2><ul>${["Main discussion point", "Decision and context", "Open question or blocker"].map((text) => `<li>${meetingText("[" + text + "]")}</li>`).join("")}</ul>` +
        `<h2>${meetingText("2. Next Steps", true)}</h2><ul data-type="taskList">${["Action, owner, and due date", "Follow-up item", "Prepare for the next meeting"].map((text) => `<li data-type="taskItem" data-checked="false"><p>${meetingText("[" + text + "]")}</p></li>`).join("")}</ul>`,
    },
    project: {
      title: "Project brief",
      name: "Project brief",
      content: "<h1>Project brief</h1><p><strong>Owner:</strong> [Name] · <strong>Date:</strong> [Date]<br><strong>Objective:</strong> [Outcome]<br><strong>Scope and deliverables:</strong> [Add details]<br><strong>Milestones:</strong> [Milestone — target date]<br><strong>Risks and questions:</strong> [Add details]</p>",
    },
    letter: {
      title: "Formal letter",
      name: "Formal letter",
      content: "<h1>Formal letter</h1><p>[Your name] · [Address] · [Date]<br>To: [Recipient name] · Subject: [Subject]<br><br>Dear [Recipient name],<br>[Write your message here.]<br><br>Yours sincerely,<br>[Your name]</p>",
    },
    status: {
      title: "Status report",
      name: "Status report",
      content: "<h1>Status report</h1><p><strong>Project:</strong> [Name] · <strong>Reporting period:</strong> [Dates]<br><strong>Owner:</strong> [Name] · <strong>Overall status:</strong> [On track / At risk / Blocked]</p><h2>Summary</h2><p>[What changed during this period?]</p><h2>Progress and next steps</h2><p>[Completed work]<br>[Next action — owner — due date]</p><h2>Risks and blockers</h2><p>[Issue, impact, and support needed]</p>",
    },
    research: {
      title: "Research notes",
      name: "Research notes",
      content: "<h1>Research notes</h1><p><strong>Topic:</strong> [Subject] · <strong>Date:</strong> [Date]</p><h2>Research question</h2><p>[What do you want to learn?]</p><h2>Sources</h2><p>[Title, author, link, and date accessed]</p><h2>Findings</h2><p>[Evidence and observations]</p><h2>Open questions</h2><p>[What needs more investigation?]</p>",
    },
    resume: {
      title: "Resume",
      name: "Resume",
      content: "<h1>[Your name]</h1><p>[Email] · [Phone] · [City, country] · [Portfolio or profile]</p><h2>Professional profile</h2><p>[A short summary of your experience and strengths]</p><h2>Experience</h2><p><strong>[Role] · [Organisation]</strong> · [Dates]<br>[Responsibilities and measurable results]</p><h2>Education</h2><p><strong>[Qualification] · [Institution]</strong> · [Year]</p><h2>Skills</h2><p>[Relevant skills, tools, and languages]</p>",
    },
  };

  async function createDocument(template) {
    await workspaceStartup;
    if (!(await flushActiveDocument())) { notify("Save the open document before creating another."); return; }
    activePdfFile = undefined;
    if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = undefined; }
    $("#pdf-frame")?.remove();
    activeId = crypto.randomUUID();
    activeDocumentKind = "document";
    applyPageLayout(template?.layout ? { ...defaultPageLayout, ...template.layout } : undefined);
    reviewComments = [];
    trackChangesEnabled = false;
    updateRibbonSelection();
    showReviewPanel(false);
    renderReviewComments();
    setTitle(template?.title || "Untitled document");
    registerOpenDocumentTab({ id: activeId, title: title(), kind: "document" });
    setWorkspaceMode("document");
    $("#file-kind").textContent = "New document";
    $("#editor-card").classList.remove("pdf-preview");
    $("#editor-card").classList.remove("landing");
    editor.hidden = false;
    setDocumentContent(template?.content || "<p><br></p>");
    editor.focus();
    countWords();
    saveDocument();
    notify(template ? `${template.name} template opened.` : "Blank document created.");
  }

  function getDocuments() {
    return new Promise((resolve, reject) => {
      const req = database.transaction("documents", "readonly").objectStore("documents").getAll();
      req.onsuccess = () => resolve(req.result.sort((a, b) => b.updatedAt - a.updatedAt));
      req.onerror = () => reject(req.error);
    });
  }

  function clearLocalDocumentStore(databaseHandle = database) {
    return new Promise((resolve, reject) => {
      if (!databaseHandle) { reject(new Error("Local document storage is unavailable.")); return; }
      let transaction;
      try {
        transaction = databaseHandle.transaction("documents", "readwrite");
        transaction.objectStore("documents").clear();
      } catch (error) {
        reject(error);
        return;
      }
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error("Could not clear local documents."));
      transaction.onabort = () => reject(transaction.error || new Error("Local document deletion was canceled."));
    });
  }

  function refreshLocalDataCount() {
    const count = $("#local-data-count");
    if (!database) { count.textContent = "Local storage is unavailable in this browser."; return; }
    count.textContent = "Checking local storage…";
    getDocuments().then((documents) => {
      const label = documents.length === 1 ? "saved record" : "saved records";
      count.textContent = `${documents.length} ${label}, including items in Trash.`;
    }).catch(() => { count.textContent = "Saved documents could not be counted."; });
  }

  async function deleteLocalDocuments() {
    const confirmButton = $("#confirm-clear-local-data");
    const cancelButton = $("#cancel-clear-local-data");
    const closeButton = $("#cancel-clear-local-data-close");
    if (!database) { notify("Local document storage is unavailable in this browser."); return; }
    confirmButton.disabled = true;
    cancelButton.disabled = true;
    closeButton.disabled = true;
    clearTimeout(saveTimer);
    try {
      await clearLocalDocumentStore(database);
      saveTimer = undefined;
      openDocumentTabs = [];
      activeDocumentKind = "none";
      renderOpenDocumentTabs();
      if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = undefined; }
      activeId = crypto.randomUUID();
      reviewComments = [];
      trackChangesEnabled = false;
      showReviewPanel(false);
      $("#clear-local-data-dialog").close();
      $("#settings-dialog").close();
      setActiveNavigationItem(document.querySelector(".nav-item[data-view=\"recent\"]"));
      showLanding();
      notify("Saved documents and Trash entries were deleted from this browser.");
    } catch {
      notify("Local documents could not be deleted. The transaction did not complete.");
    } finally {
      confirmButton.disabled = false;
      cancelButton.disabled = false;
      closeButton.disabled = false;
    }
  }

  function showLanding() {
    if (activeDocumentKind === "document") saveDocument(true, true);
    activeDocumentKind = "none";
    renderOpenDocumentTabs();
    activePdfFile = undefined;
    setWorkspaceMode("landing");
    setActiveNavigationItem($("#workspace-home"));
    setTitle("Workspace");
    $("#stage-title").textContent = "Your workspace";
    $("#file-kind").textContent = storageAvailability === true
      ? "Private by default · saved in this browser"
      : storageAvailability === false
        ? "Local saving unavailable · export documents to keep changes"
        : "Checking local storage…";
    $("#page-count").textContent = "No document open";
    $("#word-count").textContent = "Ready to write";
    $("#editor-card").classList.remove("pdf-preview");
    $("#editor-card").classList.add("landing");
    editor.hidden = false;
    editor.innerHTML = `<section class="landing-page">
      <header class="landing-home-header">
        <h2>Documents</h2>
        <label for="landing-search" class="sr-only">Search saved documents</label>
        <input id="landing-search" type="search" placeholder="Search saved documents" autocomplete="off" />
      </header>
      <div class="landing-actions">
        <button class="landing-primary" type="button" id="landing-create">＋ New document</button>
        <button class="landing-secondary" type="button" id="landing-open-file">↥ Open file</button>
        <button class="landing-secondary" type="button" id="landing-show-templates">▤ Templates</button>
      </div>
      <div class="landing-home-body">
        <section class="landing-recents" id="landing-recents" aria-labelledby="landing-recents-title">
          <div class="landing-recents-heading"><h3 id="landing-recents-title">Recent documents</h3><button class="landing-all" type="button" id="landing-all">View all</button></div>
          <div id="landing-recent-results" aria-live="polite"><p class="landing-recents-empty">Loading saved documents…</p></div>
        </section>
        <aside class="landing-file-tools" aria-labelledby="landing-file-tools-title">
          <h3 id="landing-file-tools-title">File tools</h3>
          <button type="button" data-home-tool="convert"><strong>Convert</strong><span>Change a file’s format</span></button>
          <button type="button" data-home-tool="merge"><strong>Merge</strong><span>Combine documents into one Word file</span></button>
          <button type="button" data-home-tool="compress"><strong>Compress</strong><span>Create a ZIP archive</span></button>
        </aside>
      </div>
      <button class="landing-dropzone" type="button" data-home-picker aria-label="Choose or drop a Word, PDF, text, Markdown, or HTML file">
        <span class="landing-dropzone-icon" aria-hidden="true">↥</span>
        <span class="landing-dropzone-copy"><strong>Drop a file here</strong><small>DOCX · PDF · TXT · Markdown · HTML</small></span>
      </button>
    </section>`;
    loadLandingRecentDocuments();
  }

  async function loadLandingRecentDocuments() {
    const results = $("#landing-recent-results");
    const search = $("#landing-search");
    if (!results || !search) return;
    try {
      const documents = (await getDocuments()).filter((doc) => !doc.deleted);
      if (!results.isConnected) return;
      const renderResults = () => {
        const query = search.value.trim().toLocaleLowerCase();
        const matches = query
          ? documents.filter((doc) => (doc.title || "Untitled document").toLocaleLowerCase().includes(query))
          : documents.slice(0, 8);
        if (!matches.length) {
          results.innerHTML = `<p class="landing-recents-empty">${query ? "No documents match your search." : "Create a document or open a supported file to get started."}</p>`;
          return;
        }
        const rows = matches.map((doc) => {
          const updatedLabel = escapeHTML(formatDocumentTimestamp(doc.updatedAt));
          return `<li><button class="landing-document" type="button" data-open-id="${escapeHTML(doc.id)}"><span class="landing-document-icon" aria-hidden="true">▤</span><strong class="landing-document-name">${escapeHTML(doc.title || "Untitled document")}</strong><time>${updatedLabel}</time><span class="landing-document-open" aria-hidden="true">→</span></button></li>`;
        }).join("");
        results.innerHTML = `<div class="landing-file-columns" aria-hidden="true"><span>Document name</span><span>Last modified</span></div><ul class="landing-document-list">${rows}</ul>`;
      };
      search.addEventListener("input", renderResults);
      renderResults();
    } catch {
      results.innerHTML = '<p class="landing-recents-empty">Saved documents could not be loaded in this browser.</p>';
    }
  }

  const fileToolTitles = {
    conversion: { title: "Convert File", detail: "Local document conversion", summary: "Choose a source file and output format." },
    merge: { title: "Merge documents", detail: "File merge", summary: "Choose and order multiple documents." },
    compress: { title: "Compress a file", detail: "File compression", summary: "Choose a file and compression level." },
    unzip: { title: "Unzip Files", detail: "ZIP extraction", summary: "Choose an archive to extract." },
    translate: { title: "Translate a document", detail: "Document translation", summary: "Select a document and language pair." },
  };
  const translationLanguageCodes = "af sq am ar hy az eu be bn bs bg ca zh zh-Hans zh-Hant hr cs da nl en et fi fr gl ka de el gu he hi hu is id ga it ja jv kn kk km ko lo lv lt mk ms ml mt mr mn ne no fa pl pt pa ro ru sr si sk sl so es sw sv tl ta te th tr uk ur uz vi cy yo zu".split(" ");
  function populateTranslationLanguages() {
    const source = $("#translate-source-language");
    const target = $("#translate-target-language");
    if (!source || source.dataset.ready === "true") return;
    const names = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames([navigator.language || "en"], { type: "language" }) : null;
    for (const code of translationLanguageCodes) {
      const label = names?.of(code) || code.toUpperCase();
      for (const select of [source, target]) {
        const option = document.createElement("option");
        option.value = code;
        option.textContent = label;
        select.append(option);
      }
    }
    source.dataset.ready = "true";
    try {
      const savedEndpoint = localStorage.getItem("adigun-translate-endpoint");
      if (savedEndpoint) $("#translate-provider-url").value = savedEndpoint;
    } catch { /* Translation can still work when browser storage is unavailable. */ }
  }
  function syncTranslationTargets() {
    if (!translationProvider.languages.length) return;
    const sourceCode = $("#translate-source-language").value;
    const target = $("#translate-target-language");
    const previous = target.value;
    const sourceLanguage = translationProvider.languages.find((language) => language.code === sourceCode);
    const compatible = sourceCode === "auto" || !sourceLanguage?.targets.length
      ? translationProvider.languages
      : translationProvider.languages.filter((language) => sourceLanguage.targets.includes(language.code));
    target.replaceChildren(new Option("Choose a language", ""));
    for (const language of compatible) target.append(new Option(language.name || language.code.toUpperCase(), language.code));
    target.value = compatible.some((language) => language.code === previous) ? previous : "";
  }
  function renderProviderLanguages(languages) {
    const source = $("#translate-source-language");
    const target = $("#translate-target-language");
    const previousSource = source.value;
    const previousTarget = target.value;
    const displayNames = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames([navigator.language || "en"], { type: "language" }) : null;
    source.replaceChildren(new Option("Auto-detect", "auto"));
    target.replaceChildren(new Option("Choose a language", ""));
    for (const language of languages) {
      const label = language.name || displayNames?.of(language.code) || language.code.toUpperCase();
      source.append(new Option(label, language.code));
      target.append(new Option(label, language.code));
    }
    source.value = languages.some((language) => language.code === previousSource) ? previousSource : "auto";
    target.value = languages.some((language) => language.code === previousTarget) ? previousTarget : "";
    source.dataset.ready = "true";
    syncTranslationTargets();
  }
  function updateTranslationControls() {
    const file = $("#translate-file").files?.[0];
    const isPdf = file?.name.split(".").pop().toLowerCase() === "pdf";
    $("#translate-run").disabled = !file || !translationProvider.endpoint || !translationProvider.languages.length || (translationProvider.keyRequired && !translationProvider.apiKey) || !$("#translate-target-language").value || (isPdf && !translationSourceText);
    $("#translate-download").disabled = !translationOutputBlob;
  }
  async function connectTranslationProvider() {
    const endpointInput = $("#translate-provider-url");
    const button = $("#translate-connect");
    const status = $("#translate-provider-status");
    button.disabled = true;
    translationProvider = { endpoint: "", apiKey: "", languages: [], keyRequired: false };
    updateTranslationControls();
    try {
      const url = new URL(endpointInput.value.trim());
      if (!(["https:"].includes(url.protocol) || (["http:"].includes(url.protocol) && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))) {
        throw new Error("Use an HTTPS service URL, or HTTP on localhost for a self-hosted service.");
      }
      if (url.username || url.password || url.search || url.hash) throw new Error("Enter only the service URL. Put any API key in the separate API key field.");
      const endpoint = url.href.replace(/\/$/, "");
      status.textContent = "Checking supported languages…";
      const response = await fetch(endpoint + "/languages", { headers: { Accept: "application/json" }, credentials: "omit" });
      if (!response.ok) throw new Error("The service returned HTTP " + response.status + ". Check the URL, API access, and CORS settings.");
      const languages = await response.json();
      if (!Array.isArray(languages) || !languages.some((language) => language?.code)) throw new Error("The service did not return a compatible language list.");
      let keyRequired = false;
      try {
        const settingsResponse = await fetch(endpoint + "/frontend/settings", { headers: { Accept: "application/json" }, credentials: "omit" });
        if (settingsResponse.ok) keyRequired = Boolean((await settingsResponse.json()).keyRequired);
      } catch { /* Some compatible services do not expose frontend settings. */ }
      translationProvider = {
        endpoint,
        apiKey: $("#translate-api-key").value.trim(),
        keyRequired,
        languages: languages.filter((language) => language?.code).map((language) => ({ code: language.code, name: language.name, targets: Array.isArray(language.targets) ? language.targets : [] })),
      };
      try { localStorage.setItem("adigun-translate-endpoint", endpoint); } catch { /* Keep the endpoint for this page session. */ }
      renderProviderLanguages(translationProvider.languages);
      status.textContent = keyRequired && !translationProvider.apiKey
        ? "Connected · " + translationProvider.languages.length + " languages available. This service requires an API key to translate."
        : "Connected · " + translationProvider.languages.length + " languages available. Text is sent only when you select Translate.";
      $("#word-count").textContent = translationProvider.languages.length + " translation languages";
    } catch (error) {
      translationProvider.apiKey = "";
      status.textContent = error.message || "Could not connect. Check the service URL and browser CORS access.";
    } finally {
      button.disabled = false;
      updateTranslationControls();
    }
  }
  function showFileToolWorkspace(view) {
    const mode = view === "convert" ? "conversion" : view;
    const tool = fileToolTitles[mode];
    if (!tool) return;
    if (activeDocumentKind === "document") saveDocument(true, true);
    activeDocumentKind = "none";
    setWorkspaceMode(mode);
    $("#editor-card").classList.remove("landing", "pdf-preview");
    $("#stage-title").textContent = tool.title;
    $("#file-kind").textContent = tool.detail;
    $("#page-count").textContent = tool.summary;
    $("#word-count").textContent = mode === "translate" ? "Provider not connected" : "File tools";
    if (mode === "conversion") renderConversionState();
    if (mode === "translate") populateTranslationLanguages();
  }
  function showConversionWorkspace() {
    showFileToolWorkspace("conversion");
  }

  function renderConversionTargets(file) {
    const target = $("#conversion-target");
    const previous = target.value;
    const extension = file?.name.split(".").pop().toLowerCase() || "";
    const textSources = ["docx", "txt", "md", "markdown", "html", "htm"];
    const pdfTextSources = [...textSources, "pdf"];
    const imageSources = ["png", "jpg", "jpeg", "webp", "svg"];
    const pdfSources = [...pdfTextSources, ...imageSources];
    const formats = [
      { value: "html", label: "HTML document", sources: pdfTextSources, ready: true },
      { value: "docx", label: "Word document (.docx)", sources: pdfTextSources, ready: true },
      { value: "markdown", label: "Markdown (.md)", sources: pdfTextSources, ready: true },
      { value: "pdf", label: "PDF document", sources: pdfSources, ready: true },
      { value: "png", label: "Image (PNG)", sources: imageSources, ready: true },
      { value: "jpeg", label: "Image (JPEG)", sources: imageSources, ready: true },
      { value: "webp", label: "Image (WebP)", sources: imageSources, ready: true },
      { value: "svg", label: "Illustration (SVG)", sources: pdfTextSources, ready: true },
      { value: "pptx", label: "PowerPoint (.pptx)", sources: pdfTextSources, ready: true },
    ];
    const compatible = formats.filter((format) => !extension || format.sources.includes(extension));
    target.replaceChildren();
    for (const format of compatible) {
      const option = document.createElement("option");
      option.value = format.value;
      option.textContent = format.label + (format.ready ? "" : " — in progress");
      option.disabled = !format.ready;
      target.append(option);
    }
    const selected = compatible.find((format) => format.value === previous && format.ready) || compatible.find((format) => format.ready);
    target.value = selected?.value || compatible[0]?.value || "";
  }
    function renderConversionState() {
    const selected = conversionSourceFile;
    $("#conversion-source-name").textContent = selected ? selected.name : "No source selected";
    $("#conversion-source-type").textContent = selected ? selected.name.split(".").pop().toUpperCase() : "Choose PDF, DOCX, TXT, Markdown, HTML, or an image";
    $("#conversion-open-ocr").hidden = !selected || !/\.pdf$/i.test(selected.name);
    renderConversionTargets(selected);
    $("#conversion-run").disabled = !selected;
    $("#conversion-progress").textContent = selected ? "Ready to convert." : "Select a local file to begin.";
    clearConversionResult();
  }

  function clearConversionResult() {
    conversionOutputBlob = undefined;
    conversionOutputName = "";
    $("#conversion-download").disabled = true;
    $("#conversion-result-name").textContent = "";
    $("#conversion-warning").hidden = true;
    $("#conversion-warning").textContent = "";
    $("#conversion-preview").hidden = true;
    $("#conversion-preview").removeAttribute("srcdoc");
  }

  function selectConversionSource(file) {
    if (!file) return;
    const extension = file.name.split(".").pop().toLowerCase();
    if (!(["docx", "txt", "md", "markdown", "html", "htm", "pdf", "png", "jpg", "jpeg", "webp", "svg"].includes(extension))) {
      notify("Convert supports PDF, DOCX, TXT, Markdown, HTML, PNG, JPEG, WebP, and SVG sources.");
      return;
    }
    conversionSourceFile = file;
    renderConversionState();
  }

  function conversionHTMLFromText(text) {
    return String(text).replace(/\r\n?/g, "\n").split("\n").map((line) => "<p>" + (escapeHTML(line) || "<br>") + "</p>").join("") || "<p><br></p>";
  }

  async function extractPdfText(file) {
    if (file.size > 25 * 1024 * 1024) throw new Error("PDF files must be 25 MB or smaller.");
    const pdfjs = window.pdfjsLib;
    if (!pdfjs?.getDocument || !pdfjs.GlobalWorkerOptions) throw new Error("The PDF reader could not be loaded. Reload the page and try again.");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("./assets/vendor/pdf.worker.min.js", document.baseURI).href;
    const loading = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
    try {
      const pdf = await loading.promise;
      if (pdf.numPages > 500) throw new Error("PDFs are limited to 500 pages per operation.");
      const pages = [];
      let characterCount = 0;
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        const line = content.items.filter((item) => typeof item.str === "string").map((item) => item.str).join(" ");
        characterCount += line.length;
        if (characterCount > 2_000_000) throw new Error("PDF text is limited to 2 million characters per operation.");
        pages.push(line);
      }
      const text = pages.join("\n\n").trim();
      if (!text) throw new Error("No selectable text was found. Open the file in Adigun PDF, choose Recognize text, then download the result as TXT.");
      return { text, pageCount: pdf.numPages };
    } finally {
      await loading.destroy().catch(() => {});
    }
  }

  async function readTranslationText(file) {
    const extension = file.name.split(".").pop().toLowerCase();
    let text;
    if (extension === "pdf") {
      text = translationSourceText || (await extractPdfText(file)).text;
    } else if (extension === "docx") {
      if (file.size > 20 * 1024 * 1024) throw new Error("Word documents must be 20 MB or smaller.");
      if (!window.mammoth?.convertToHtml) throw new Error("The local Word import module did not load. Reload the page and try again.");
      const converted = await window.mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
      const sanitized = sanitizeDocxHtml(converted.value);
      text = new DOMParser().parseFromString("<main>" + sanitized.html + "</main>", "text/html").querySelector("main")?.innerText || "";
    } else {
      if (file.size > 12 * 1024 * 1024) throw new Error("Text and HTML sources must be 12 MB or smaller.");
      const content = await file.text();
      text = ["html", "htm"].includes(extension) ? new DOMParser().parseFromString(content, "text/html").body.innerText : content;
    }
    text = String(text || "").trim();
    if (!text) throw new Error("No translatable text was found in this document.");
    if (text.length > 150_000) throw new Error("Translation is limited to 150,000 characters per document.");
    return text;
  }

  function chunkTranslationText(text, maxLength = 4000) {
    const chunks = [];
    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + maxLength, text.length);
      if (end < text.length) {
        const boundary = Math.max(text.lastIndexOf("\n", end), text.lastIndexOf(" ", end));
        if (boundary > start + Math.floor(maxLength / 2)) end = boundary + 1;
      }
      chunks.push(text.slice(start, end));
      start = end;
    }
    return chunks;
  }

  async function makeTranslationDocx(text) {
    const paragraphs = String(text).split(/\r?\n/).map((line) => "<w:p><w:r><w:t xml:space=\"preserve\">" + xmlText(line || " ") + "</w:t></w:r></w:p>").join("");
    const documentXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + paragraphs + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
    const parts = {
      "[Content_Types].xml": window.fflate.strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
      "_rels/.rels": window.fflate.strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
      "word/document.xml": window.fflate.strToU8(documentXml),
    };
    return zipWithLevel(parts, 6);
  }

  async function runTranslation() {
    const file = $("#translate-file").files?.[0];
    const source = $("#translate-source-language").value || "auto";
    const target = $("#translate-target-language").value;
    if (!file || !target || !translationProvider.endpoint) return;
    const runButton = $("#translate-run");
    const downloadButton = $("#translate-download");
    const status = $("#translate-status");
    runButton.disabled = true;
    translationOutputBlob = undefined;
    translationOutputName = "";
    updateTranslationControls();
    try {
      status.textContent = "Reading document on this device…";
      const text = await readTranslationText(file);
      const chunks = chunkTranslationText(text);
      const translated = [];
      for (let index = 0; index < chunks.length; index++) {
        status.textContent = "Translating part " + (index + 1) + " of " + chunks.length + "…";
        const payload = { q: chunks[index], source, target, format: "text" };
        if (translationProvider.apiKey) payload.api_key = translationProvider.apiKey;
        const response = await fetch(translationProvider.endpoint + "/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          credentials: "omit",
          body: JSON.stringify(payload),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || "Translation service returned HTTP " + response.status + ".");
        if (typeof result.translatedText !== "string") throw new Error("The service returned an unsupported translation response.");
        translated.push(result.translatedText);
      }
      const outputText = translated.join("\n");
      const format = $("#translate-output-format").value || "pdf";
      const baseName = safeFilename(file.name.split(".").slice(0, -1).join(".")) || "translated-document";
      const warnings = [];
      if (format === "pdf") {
        const pdf = makePdfBytes(conversionHTMLFromText(outputText), baseName + " translated");
        translationOutputBlob = new Blob([pdf.bytes], { type: "application/pdf" });
        translationOutputName = baseName + ".translated.pdf";
        warnings.push("PDF output uses a simple text layout; source formatting is not retained.");
        if (pdf.unsupportedCharacters) warnings.push("Some characters are outside the built-in PDF font encoding and may be replaced. Choose Word or HTML for broader script coverage.");
      } else if (format === "html") {
        const translatedHtml = '<!doctype html><html lang="' + escapeHTML(target) + '"><meta charset="utf-8"><title>' + escapeHTML(baseName) + '</title><body>' + conversionHTMLFromText(outputText) + '</body></html>';
        translationOutputBlob = new Blob([translatedHtml], { type: "text/html;charset=utf-8" });
        translationOutputName = baseName + ".translated.html";
      } else if (format === "markdown") {
        translationOutputBlob = new Blob([outputText], { type: "text/markdown;charset=utf-8" });
        translationOutputName = baseName + ".translated.md";
      } else if (format === "docx") {
        translationOutputBlob = new Blob([await makeTranslationDocx(outputText)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
        translationOutputName = baseName + ".translated.docx";
      } else {
        translationOutputBlob = new Blob([outputText], { type: "text/plain;charset=utf-8" });
        translationOutputName = baseName + ".translated.txt";
      }
      status.textContent = "Translation ready as " + format.toUpperCase() + ". " + warnings.join(" ") + (warnings.length ? " " : "") + "Formatting was simplified; download the translated document below.";
      downloadButton.disabled = false;
    } catch (error) {
      status.textContent = error.message || "Translation failed. Check the provider connection and try again.";
    } finally {
      updateTranslationControls();
    }
  }

  function htmlToMarkdown(html) {
    const body = new DOMParser().parseFromString(String(html), "text/html").body;
    const inline = (node) => {
      if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || "";
      if (node.nodeType !== Node.ELEMENT_NODE) return "";
      const content = Array.from(node.childNodes, inline).join("");
      const tag = node.tagName.toLowerCase();
      if (tag === "br") return "\n";
      if (tag === "strong" || tag === "b") return "**" + content + "**";
      if (tag === "em" || tag === "i") return "*" + content + "*";
      if (tag === "del" || tag === "s" || tag === "strike") return "~~" + content + "~~";
      if (tag === "a") {
        const href = node.getAttribute("href") || "";
        return /^(https?:|mailto:|\/|#)/i.test(href) ? "[" + content + "](" + href.replace(/[\s)]/g, (part) => encodeURIComponent(part)) + ")" : content;
      }
      if (tag === "img") return node.getAttribute("alt") || "";
      return content;
    };
    const render = (node) => {
      const tag = node.tagName.toLowerCase();
      if (/^h[1-6]$/.test(tag)) return "#".repeat(Number(tag[1])) + " " + Array.from(node.childNodes, inline).join("").trim();
      if (tag === "pre") return (node.textContent || "").trim().split("\n").map((line) => "    " + line).join("\n");
      if (tag === "blockquote") return Array.from(node.children).map(render).join("\n\n").split("\n").map((line) => "> " + line).join("\n");
      if (tag === "ul" || tag === "ol") {
        return [...node.children].filter((item) => item.tagName === "LI").map((item, index) => {
          const prefix = item.dataset.type === "taskItem" ? (item.dataset.checked === "true" ? "- [x] " : "- [ ] ")
            : tag === "ol" ? (index + 1) + ". " : "- ";
          return prefix + [...item.childNodes].map(inline).join("").trim();
        }).join("\n");
      }
      if (tag === "hr") return "---";
      if (tag === "table") return Array.from(node.querySelectorAll("tr")).map((row) => "| " + Array.from(row.children).map((cell) => (cell.textContent || "").trim().replace(/\|/g, "\\|")).join(" | ") + " |").join("\n");
      return Array.from(node.childNodes, inline).join("").trim();
    };
    return Array.from(body.children).map(render).filter(Boolean).join("\n\n").trim() + "\n";
  }

  async function convertRasterImage(file, target) {
    if (file.size > 30 * 1024 * 1024) throw new Error("Images must be 30 MB or smaller.");
    if (typeof createImageBitmap !== "function") throw new Error("Image conversion is unavailable in this browser.");
    const bitmap = await createImageBitmap(file);
    try {
      const pixels = bitmap.width * bitmap.height;
      if (!bitmap.width || !bitmap.height || pixels > 40000000) throw new Error("Images are limited to 40 megapixels.");
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("This browser could not create an image conversion canvas.");
      if (target === "jpeg") {
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      context.drawImage(bitmap, 0, 0);
      const mime = target === "jpeg" ? "image/jpeg" : target === "webp" ? "image/webp" : "image/png";
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.92));
      if (!blob) throw new Error("The browser could not encode this image format.");
      return blob;
    } finally {
      bitmap.close?.();
    }
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("The image preview could not be prepared."));
      reader.readAsDataURL(blob);
    });
  }

  function xmlText(value) {
    return Array.from(String(value || "")).filter((character) => {
      const code = character.codePointAt(0);
      return code === 9 || code === 10 || code === 13 || code >= 32;
    }).join("").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function powerPointParts(html, documentTitle) {
    const parsed = new DOMParser().parseFromString(String(html), "text/html");
    const sourceBlocks = Array.from(parsed.body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,blockquote,pre"))
      .map((node) => ({ tag: node.tagName.toLowerCase(), text: (node.textContent || "").replace(/\s+/g, " ").trim() }))
      .filter((block) => block.text);
    const blocks = [];
    for (const block of sourceBlocks) {
      let remaining = block.text;
      while (remaining.length > 900) {
        let split = remaining.lastIndexOf(" ", 900);
        if (split < 300) split = 900;
        blocks.push((block.tag === "li" ? "• " : "") + remaining.slice(0, split));
        remaining = remaining.slice(split).trim();
      }
      if (remaining) blocks.push((block.tag === "li" ? "• " : "") + remaining);
    }
    if (!blocks.length && parsed.body.textContent.trim()) blocks.push(parsed.body.textContent.trim());
    const slideBodies = [];
    for (let index = 0; index < Math.max(1, blocks.length); index += 5) slideBodies.push(blocks.slice(index, index + 5));
    return slideBodies.map((lines, index) => ({ title: documentTitle + (slideBodies.length > 1 ? " — " + (index + 1) : ""), lines }));
  }

  function createPowerPointBlob(html, title) {
    return window.AdigunPresentation.createBlob(powerPointParts(html, title));
  }

  function pdfTextBytes(value, fallbackState) {
    const winAnsi = { 8364: 128, 8218: 130, 402: 131, 8222: 132, 8230: 133, 8224: 134, 8225: 135, 710: 136, 8240: 137, 352: 138, 8249: 139, 338: 140, 381: 142, 8216: 145, 8217: 146, 8220: 147, 8221: 148, 8226: 149, 8211: 150, 8212: 151, 732: 152, 8482: 153, 353: 154, 8250: 155, 339: 156, 382: 158, 376: 159 };
    const bytes = [];
    for (const character of String(value || "")) {
      const code = character.codePointAt(0);
      let byte = winAnsi[code];
      if (byte === undefined && (code >= 32 && code <= 126 || code >= 160 && code <= 255)) byte = code;
      if (byte === undefined) { byte = 63; fallbackState.used = true; }
      if (byte === 40 || byte === 41 || byte === 92) bytes.push(92);
      bytes.push(byte);
    }
    return Uint8Array.from(bytes);
  }

  function makePdfBytes(html, documentTitle) {
    const body = new DOMParser().parseFromString(String(html), "text/html").body;
    const blocks = Array.from(body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,td,th"))
      .map((node) => (node.textContent || "").replace(/\s+/g, " ").trim())
      .filter(Boolean);
    if (!blocks.length && body.textContent.trim()) blocks.push(body.textContent.trim());
    const lines = [];
    for (const block of blocks) {
      let remaining = block;
      while (remaining.length > 84) {
        let split = remaining.lastIndexOf(" ", 84);
        if (split < 30) split = 84;
        lines.push(remaining.slice(0, split));
        remaining = remaining.slice(split).trim();
      }
      if (remaining) lines.push(remaining);
    }
    const pages = [];
    for (let offset = 0; offset < Math.max(1, lines.length); offset += 46) pages.push(lines.slice(offset, offset + 46));
    if (pages.length > 100) throw new Error("PDF output is limited to 100 pages.");
    const fallbackState = { used: false };
    const ascii = (text) => Uint8Array.from(Array.from(text, (character) => character.charCodeAt(0) & 255));
    const join = (parts) => {
      const output = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
      let offset = 0;
      for (const part of parts) { output.set(part, offset); offset += part.length; }
      return output;
    };
    const objects = [
      ascii("<< /Type /Catalog /Pages 2 0 R >>"),
      ascii("<< /Type /Pages /Kids [" + pages.map((_, index) => (4 + index * 2) + " 0 R").join(" ") + "] /Count " + pages.length + " >>"),
      ascii("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"),
    ];
    for (let index = 0; index < pages.length; index++) {
      const pageId = 4 + index * 2;
      const contentId = pageId + 1;
      objects.push(ascii("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents " + contentId + " 0 R >>"));
      const pageTitle = String(documentTitle || "Converted document") + (pages.length > 1 ? " — " + (index + 1) : "");
      const content = [
        ascii("BT\n/F1 15 Tf\n54 744 Td\n14 TL\n"),
        ascii("("), pdfTextBytes(pageTitle, fallbackState), ascii(") Tj\n/F1 11 Tf\n"),
        ...pages[index].flatMap((line) => [ascii("T*\n("), pdfTextBytes(line, fallbackState), ascii(") Tj\n")]),
        ascii("ET"),
      ];
      const stream = join(content);
      objects.push(join([ascii("<< /Length " + stream.length + " >>\nstream\n"), stream, ascii("\nendstream")]));
    }
    const chunks = [Uint8Array.from([37,80,68,70,45,49,46,52,10,37,226,227,207,211,10])];
    const offsets = [0];
    let position = chunks[0].length;
    for (let index = 0; index < objects.length; index++) {
      offsets.push(position);
      const object = join([ascii((index + 1) + " 0 obj\n"), objects[index], ascii("\nendobj\n")]);
      chunks.push(object);
      position += object.length;
    }
    const xrefOffset = position;
    const xref = ["xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n"];
    for (const offset of offsets.slice(1)) xref.push(String(offset).padStart(10, "0") + " 00000 n \n");
    const trailer = "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF";
    chunks.push(ascii(xref.join("") + trailer));
    return { bytes: join(chunks), unsupportedCharacters: fallbackState.used };
  }

  function makeImagePdfBytes(jpegBytes, imageWidth, imageHeight) {
    const encode = (value) => Uint8Array.from(String(value), (character) => character.charCodeAt(0) & 255);
    const join = (parts) => {
      const output = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
      let offset = 0;
      for (const part of parts) { output.set(part, offset); offset += part.length; }
      return output;
    };
    const pageWidth = 595.28;
    const pageHeight = 841.89;
    const scale = Math.min(pageWidth / imageWidth, pageHeight / imageHeight);
    const drawWidth = imageWidth * scale;
    const drawHeight = imageHeight * scale;
    const left = (pageWidth - drawWidth) / 2;
    const bottom = (pageHeight - drawHeight) / 2;
    const content = encode("q\n" + drawWidth + " 0 0 " + drawHeight + " " + left + " " + bottom + " cm\n/Im0 Do\nQ");
    const objects = [
      encode("<< /Type /Catalog /Pages 2 0 R >>"),
      encode("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"),
      encode("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pageWidth + " " + pageHeight + "] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>"),
      join([encode("<< /Type /XObject /Subtype /Image /Width " + imageWidth + " /Height " + imageHeight + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpegBytes.length + " >>\nstream\n"), jpegBytes, encode("\nendstream")]),
      join([encode("<< /Length " + content.length + " >>\nstream\n"), content, encode("\nendstream")]),
    ];
    const chunks = [Uint8Array.from([37,80,68,70,45,49,46,52,10,37,226,227,207,211,10])];
    const offsets = [0];
    let position = chunks[0].length;
    for (let index = 0; index < objects.length; index++) {
      offsets.push(position);
      const object = join([encode((index + 1) + " 0 obj\n"), objects[index], encode("\nendobj\n")]);
      chunks.push(object);
      position += object.length;
    }
    const xrefOffset = position;
    const xref = ["xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n"];
    for (const offset of offsets.slice(1)) xref.push(String(offset).padStart(10, "0") + " 00000 n \n");
    chunks.push(encode(xref.join("") + "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF"));
    return join(chunks);
  }

  async function convertImageToPdf(file) {
    const jpeg = await convertRasterImage(file, "jpeg");
    const bitmap = await createImageBitmap(jpeg);
    try {
      const bytes = makeImagePdfBytes(new Uint8Array(await jpeg.arrayBuffer()), bitmap.width, bitmap.height);
      return { blob: new Blob([bytes], { type: "application/pdf" }), preview: await blobToDataUrl(jpeg) };
    } finally {
      bitmap.close?.();
    }
  }

  function makeSvgDocument(html, documentTitle) {
    const body = new DOMParser().parseFromString(String(html), "text/html").body;
    const blocks = Array.from(body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,td,th"))
      .map((node) => ({ tag: node.tagName.toLowerCase(), text: (node.textContent || "").replace(/\s+/g, " ").trim() }))
      .filter((block) => block.text);
    if (!blocks.length && body.textContent.trim()) blocks.push({ tag: "p", text: body.textContent.trim() });
    let y = 142;
    const lines = [];
    for (const block of blocks) {
      const heading = /^h[1-3]$/.test(block.tag);
      const size = block.tag === "h1" ? 28 : block.tag === "h2" ? 23 : block.tag === "h3" ? 19 : 16;
      const max = Math.max(24, Math.floor(900 / (size * 0.57)));
      let remaining = (block.tag === "li" ? "• " : "") + block.text;
      while (remaining) {
        let split = remaining.length <= max ? remaining.length : remaining.lastIndexOf(" ", max);
        if (split < max / 2) split = Math.min(max, remaining.length);
        const line = remaining.slice(0, split).trim();
        remaining = remaining.slice(split).trim();
        lines.push('<text x="64" y="' + y + '" font-family="Arial, Helvetica, sans-serif" font-size="' + size + '" fill="#182035"' + (heading ? ' font-weight="700"' : "") + '>' + xmlText(line) + '</text>');
        y += size + 9;
        if (lines.length > 2000) throw new Error("SVG output is limited to 2,000 text lines.");
      }
      y += heading ? 14 : 10;
    }
    const height = Math.max(240, y + 48);
    const title = xmlText(documentTitle || "Converted document");
    return {
      svg: '<?xml version="1.0" encoding="UTF-8"?>' +
        '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="' + height + '" viewBox="0 0 1000 ' + height + '" role="img" aria-labelledby="title">' +
        '<title id="title">' + title + '</title><rect width="1000" height="' + height + '" fill="#ffffff"/>' +
        '<text x="64" y="76" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="700" fill="#17233a">' + title + '</text>' +
        '<path d="M64 96H936" stroke="#4f6bed" stroke-width="3"/>' + lines.join("") + '</svg>',
      omittedImages: Boolean(body.querySelector("img")),
    };
  }

  async function runConversion() {
    if (!conversionSourceFile) return;
    const file = conversionSourceFile;
    const extension = file.name.split(".").pop().toLowerCase();
    const target = $("#conversion-target").value;
    const warnings = [];
    $("#conversion-run").disabled = true;
    clearConversionResult();
    $("#conversion-progress").textContent = "Reading source file…";
    try {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      if (target === "pdf" && ["png", "jpg", "jpeg", "webp", "svg"].includes(extension)) {
        const result = await convertImageToPdf(file);
        conversionOutputBlob = result.blob;
        conversionOutputName = safeFilename(file.name.replace(/\.[^.]+$/, "")) + ".pdf";
        $("#conversion-preview").srcdoc = '<!doctype html><html lang="en"><meta charset="utf-8"><style>body{margin:0;display:grid;place-items:center;min-height:100vh;background:#f4f6fa}img{max-width:100%;max-height:100vh;object-fit:contain}</style><img alt="Image placed on the generated PDF page" src="' + result.preview + '"></html>';
        $("#conversion-preview").hidden = false;
        $("#conversion-result-name").textContent = conversionOutputName;
        $("#conversion-download").disabled = false;
        $("#conversion-warning").textContent = "The image is placed on a single page. Transparency, metadata, and animation are not retained.";
        $("#conversion-warning").hidden = false;
        $("#conversion-progress").textContent = "Image-to-PDF conversion complete. Download the PDF.";
        return;
      }
      if (["png", "jpeg", "webp"].includes(target)) {
        const imageBlob = await convertRasterImage(file, target);
        conversionOutputBlob = imageBlob;
        conversionOutputName = safeFilename(file.name.replace(/\.[^.]+$/, "")) + "." + (target === "jpeg" ? "jpg" : target);
        const dataUrl = await blobToDataUrl(imageBlob);
        $("#conversion-preview").srcdoc = '<!doctype html><html lang="en"><meta charset="utf-8"><style>body{margin:0;display:grid;place-items:center;min-height:100vh;background:#f4f6fa}img{max-width:100%;max-height:100vh;object-fit:contain}</style><img alt="Converted image preview" src="' + dataUrl + '"></html>';
        $("#conversion-preview").hidden = false;
        $("#conversion-result-name").textContent = conversionOutputName;
        $("#conversion-download").disabled = false;
        $("#conversion-warning").textContent = "Image metadata and animation are not retained.";
        $("#conversion-warning").hidden = true;
        $("#conversion-progress").textContent = "Image conversion complete. Download the converted image.";
        return;
      }
      let html;
      if (extension === "docx") {
        if (file.size > 20 * 1024 * 1024) throw new Error("Word documents must be 20 MB or smaller.");
        if (!window.mammoth?.convertToHtml) throw new Error("The local Word import module did not load. Reload the page and try again.");
        const arrayBuffer = await file.arrayBuffer();
        const archiveEntry = inspectDocxArchive(arrayBuffer);
        const revisionCounts = await readDocxRevisionCounts(arrayBuffer, archiveEntry);
        const importedPageLayout = await readDocxPageLayout(arrayBuffer, archiveEntry);
        const converted = await window.mammoth.convertToHtml({ arrayBuffer });
        const sanitized = sanitizeDocxHtml(converted.value);
        const revisionMapping = mapDocxRevisionsToHtml(sanitized.html, revisionCounts?.paragraphs);
        html = revisionMapping.html || "<p><br></p>";
        const commentTargetText = new DOMParser().parseFromString("<main>" + html + "</main>", "text/html").querySelector("main")?.textContent || "";
        const sourceCommentData = await readDocxReviewComments(arrayBuffer, archiveEntry, commentTargetText);
        if (sourceCommentData.unreadable) warnings.push("Source Word comments could not be read and may not be retained.");
        else if (sourceCommentData.total) warnings.push("Source Word comments (" + sourceCommentData.total + ") are not retained in conversion.");
        const warningCount = converted.messages.filter((message) => message.type === "warning").length;
        if (warningCount) warnings.push(warningCount + " Word compatibility warning" + (warningCount === 1 ? "" : "s") + ".");
        if (sanitized.removed) warnings.push(sanitized.removed + " unsupported or unsafe item" + (sanitized.removed === 1 ? " was" : "s were") + " omitted.");
        warnings.push("Word page layout and advanced formatting are not retained in this conversion.");
        const revisionWarning = sourceRevisionLossWarning(revisionCounts, true, revisionMapping.preserved);
        if (revisionWarning) warnings.push(revisionWarning);
      } else if (extension === "pdf") {
        const extracted = await extractPdfText(file);
        html = conversionHTMLFromText(extracted.text);
        warnings.push("Extracted selectable text from " + extracted.pageCount + " PDF page" + (extracted.pageCount === 1 ? "" : "s") + ". Scanned page images are not retained.");
      } else {
        if (file.size > 12 * 1024 * 1024) throw new Error("Text and HTML sources must be 12 MB or smaller.");
        const text = await file.text();
        if (["html", "htm"].includes(extension)) {
          const sanitized = sanitizeDocxHtml(text, { fullPage: true });
          html = sanitized.html || "<p><br></p>";
          warnings.push("HTML conversion preserves supported structure. External images and page styles are omitted.");
        } else {
          html = conversionHTMLFromText(text);
          if (["md", "markdown"].includes(extension)) warnings.push("Markdown is preserved as plain text; its formatting is not rendered.");
        }
      }
      $("#conversion-progress").textContent = "Building a preview and downloadable output…";
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const markdownOutput = target === "markdown" ? htmlToMarkdown(html) : "";
      const preview = document.createElement("div");
      preview.innerHTML = html;
      const previewDocument = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:15px/1.6 Arial,sans-serif;color:#182035;padding:24px;overflow-wrap:anywhere}img{max-width:100%;height:auto}table{border-collapse:collapse;max-width:100%}td,th{border:1px solid #c6cdd8;padding:6px}</style></head><body>' + html + "</body></html>";
      if (target === "svg") {
        const illustration = makeSvgDocument(html, file.name.replace(/\.[^.]+$/, ""));
        conversionOutputBlob = new Blob([illustration.svg], { type: "image/svg+xml;charset=utf-8" });
        conversionOutputName = safeFilename(file.name.replace(/\.[^.]+$/, "")) + ".svg";
        if (illustration.omittedImages) warnings.push("Images are not embedded in this scalable SVG output.");
        warnings.push("SVG output is a vector text page; interactive behavior and advanced source styling are not retained.");
      } else if (target === "pdf") {
        const pdf = makePdfBytes(html, file.name.replace(/\.[^.]+$/, ""));
        conversionOutputBlob = new Blob([pdf.bytes], { type: "application/pdf" });
        conversionOutputName = safeFilename(file.name.replace(/\.[^.]+$/, "")) + ".pdf";
        warnings.push("PDF output uses a simple text layout; images, links, and advanced formatting are not included.");
        if (pdf.unsupportedCharacters) warnings.push("Some characters outside the built-in PDF font encoding were replaced.");
      } else if (target === "pptx") {
        conversionOutputBlob = await createPowerPointBlob(html, file.name.replace(/\.[^.]+$/, ""));
        conversionOutputName = safeFilename(file.name.replace(/\.[^.]+$/, "")) + ".pptx";
        warnings.push("PowerPoint output contains text-only slides; images, comments, tracked changes, and advanced formatting are not included.");
      } else if (target === "markdown") {
        conversionOutputBlob = new Blob([markdownOutput], { type: "text/markdown;charset=utf-8" });
        conversionOutputName = safeFilename(file.name.replace(/\.[^.]+$/, "")) + ".md";
      } else if (target === "docx") {
        const wordPackage = makeWordPackage(preview, { paper: defaultPageLayout.paper, orientation: defaultPageLayout.orientation, margins: defaultPageLayout.margins, pageNumbers: false, header: "", footer: "" });
        if (wordPackage.unsupported.length) {
          warnings.push("Word output omits unsupported content: " + wordPackage.unsupported.join(", ") + ".");
          if (!window.confirm("This conversion cannot preserve: " + wordPackage.unsupported.join(", ") + ". Continue and download a reduced Word file?")) {
            $("#conversion-progress").textContent = "Conversion cancelled; no file was downloaded.";
            return;
          }
        }
        conversionOutputBlob = makeStoredZip(wordPackage.files);
        conversionOutputName = safeFilename(file.name.replace(/\.[^.]+$/, "")) + ".docx";
        warnings.push("Word output uses the new-document page setup defaults.");
      } else {
        conversionOutputBlob = new Blob([previewDocument], { type: "text/html;charset=utf-8" });
        conversionOutputName = safeFilename(file.name.replace(/\.[^.]+$/, "")) + ".html";
      }
      $("#conversion-preview").srcdoc = previewDocument;
      $("#conversion-preview").hidden = false;
      $("#conversion-result-name").textContent = conversionOutputName;
      $("#conversion-download").disabled = false;
      if (warnings.length) {
        $("#conversion-warning").textContent = warnings.join(" ");
        $("#conversion-warning").hidden = false;
      }
      $("#conversion-progress").textContent = "Conversion complete. Review the preview, then download the output.";
    } catch (error) {
      $("#conversion-progress").textContent = "Conversion failed: " + error.message;
    } finally {
      $("#conversion-run").disabled = !conversionSourceFile;
    }
  }

  function filterSavedDocumentList(value) {
    const rows = [...editor.querySelectorAll(".recent-row")];
    const query = value.trim().toLocaleLowerCase();
    let matchCount = 0;
    rows.forEach((row) => {
      const title = row.querySelector("[data-open-id]")?.textContent || "";
      const matches = title.toLocaleLowerCase().includes(query);
      row.hidden = !matches;
      if (matches) matchCount += 1;
    });
    const resultCount = $("#document-list-result-count");
    resultCount.textContent = query
      ? `${matchCount} ${matchCount === 1 ? "match" : "matches"}`
      : `${rows.length} ${rows.length === 1 ? "document" : "documents"}`;
    $("#document-list-empty").hidden = matchCount !== 0;
  }
  async function showDocumentList(view) {
    if (!(await flushActiveDocument())) { notify("Save the open document before opening this list."); return; }
    activeDocumentKind = "none";
    renderOpenDocumentTabs();
    activePdfFile = undefined;
    $("#pdf-frame")?.remove();
    $("#editor-card").classList.remove("pdf-preview");
    $("#editor-card").classList.remove("landing");
    if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = undefined; }
    setWorkspaceMode("list");
    editor.hidden = false;
    try {
      const allDocs = await getDocuments();
      const docs = allDocs.filter((doc) => Boolean(doc.deleted) === (view === "trash"));
      const heading = view === "documents" ? "My documents" : view === "trash" ? "Trash" : "Recent documents";
      setTitle(heading);
      $("#file-kind").textContent = `${docs.length} saved ${docs.length === 1 ? "document" : "documents"}`;
      const rows = view === "recent" ? docs.slice(0, 8) : docs;
      if (rows.length) {
        const rowsMarkup = rows.map((doc) => `<div class="recent-row"><button type="button" data-open-id="${doc.id}">${escapeHTML(doc.title)}</button><time>${formatDocumentTimestamp(doc.updatedAt)}</time>${view === "trash" ? `<button type="button" data-restore-id="${doc.id}">Restore</button>` : `<button type="button" aria-label="Move ${escapeHTML(doc.title)} to Trash" data-trash-id="${doc.id}">Move to Trash</button>`}</div>`).join("");
        editor.innerHTML = `<div class="document-list-filter"><label class="sr-only" for="document-list-search">Filter this list by title</label><input id="document-list-search" type="search" placeholder="Filter documents" autocomplete="off"><output id="document-list-result-count" aria-live="polite">${rows.length} ${rows.length === 1 ? "document" : "documents"}</output></div>${rowsMarkup}<p class="document-list-empty" id="document-list-empty" hidden>No documents match your filter.</p>`;
      } else {
        editor.innerHTML = `<div class="empty-state"><span class="empty-icon">${view === "trash" ? "⌫" : "▤"}</span><h2>${view === "trash" ? "Trash is empty" : "No saved documents yet"}</h2><p>${view === "trash" ? "Documents you move to Trash can be restored here." : "Create a document or open a text or PDF file. Your editable work is saved in this browser."}</p>${view !== "trash" ? "<button type=\"button\" class=\"button button-outline\" id=\"empty-create\">Create a document</button>" : ""}</div>`;
      }
      countWords();
    } catch { notify("Local document storage is not available in this browser."); }
  }

  function escapeHTML(text) {
    return text.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
  }

  function inspectDocxArchive(buffer) {
    const bytes = new DataView(buffer);
    const minimum = Math.max(0, buffer.byteLength - 22 - 65535);
    let endOffset = -1;
    for (let offset = buffer.byteLength - 22; offset >= minimum; offset--) {
      if (bytes.getUint32(offset, true) === 0x06054b50) { endOffset = offset; break; }
    }
    if (endOffset < 0) throw new Error("The file is not a readable DOCX package.");
    const count = bytes.getUint16(endOffset + 10, true);
    const directorySize = bytes.getUint32(endOffset + 12, true);
    let cursor = bytes.getUint32(endOffset + 16, true);
    const directoryEnd = cursor + directorySize;
    if (count === 0 || count > 4096 || directoryEnd > endOffset || directoryEnd > buffer.byteLength) throw new Error("The Word package directory is invalid or too large.");
    const decoder = new TextDecoder();
    const names = new Set();
    let expandedBytes = 0;
    let documentEntry = null;
    let commentsEntry = null;
    let commentsExtendedEntry = null;
    const partEntries = Object.create(null);
    for (let index = 0; index < count; index++) {
      if (cursor + 46 > directoryEnd || bytes.getUint32(cursor, true) !== 0x02014b50) throw new Error("The Word package directory is damaged.");
      const flags = bytes.getUint16(cursor + 8, true);
      const method = bytes.getUint16(cursor + 10, true);
      const compressed = bytes.getUint32(cursor + 20, true);
      const expanded = bytes.getUint32(cursor + 24, true);
      const nameLength = bytes.getUint16(cursor + 28, true);
      const extraLength = bytes.getUint16(cursor + 30, true);
      const commentLength = bytes.getUint16(cursor + 32, true);
      const next = cursor + 46 + nameLength + extraLength + commentLength;
      if (next > directoryEnd || (flags & 1) || (method !== 0 && method !== 8) || compressed === 0xffffffff || expanded === 0xffffffff) throw new Error("This Word package uses an unsupported or encrypted archive format.");
      const name = decoder.decode(new Uint8Array(buffer, cursor + 46, nameLength));
      if (names.has(name)) throw new Error("The Word package contains duplicate archive entries.");
      names.add(name);
      if (expanded > 50 * 1024 * 1024) throw new Error("A file inside this Word package exceeds the 50 MB import limit.");
      expandedBytes += expanded;
      if (expandedBytes > 100 * 1024 * 1024) throw new Error("The uncompressed Word package exceeds the 100 MB safety limit.");
      const partEntry = { method, compressed, expanded, localOffset: bytes.getUint32(cursor + 42, true) };
      partEntries[name] = partEntry;
      if (name === "word/document.xml") documentEntry = partEntry;
      else if (name === "word/comments.xml") commentsEntry = partEntry;
      else if (name === "word/commentsExtended.xml") commentsExtendedEntry = partEntry;
      cursor = next;
    }
    if (cursor !== directoryEnd || !documentEntry || !names.has("[Content_Types].xml")) throw new Error("This file is missing required Word document parts.");
    if (expandedBytes > Math.max(32 * 1024 * 1024, buffer.byteLength * 150)) throw new Error("The Word package expands beyond the safe import ratio.");
    return Object.assign(documentEntry, { commentsEntry, commentsExtendedEntry, partEntries });
  }

  function leadingWordCheckboxes(xml) {
    const word = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const word2010 = "http://schemas.microsoft.com/office/word/2010/wordml";
    const items = [];
    for (const control of xml.getElementsByTagNameNS(word, "sdt")) {
      const paragraph = control.parentElement;
      if (paragraph?.namespaceURI !== word || paragraph.localName !== "p") continue;
      const first = paragraph.firstElementChild;
      if ((first?.localName === "pPr" ? first.nextElementSibling : first) !== control) continue;
      const checkbox = control.getElementsByTagNameNS(word2010, "checkbox")[0];
      if (!checkbox) continue;
      const following = control.nextElementSibling;
      const text = following?.localName === "r" ? following.getElementsByTagNameNS(word, "t")[0] : null;
      if (text?.textContent.startsWith(" ")) text.textContent = text.textContent.slice(1);
      const value = checkbox.getElementsByTagNameNS(word2010, "checked")[0]?.getAttributeNS(word2010, "val");
      items.push({ control, checked: value === "1" || value === "true" });
    }
    return items;
  }

  function readWordRevisionParagraphs(parsed) {
    const wordNamespace = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const paragraphs = [];
    for (const paragraph of parsed.getElementsByTagNameNS(wordNamespace, "p")) {
      const record = { acceptedText: "", operations: [], unsupported: false };
      function appendText(text, revision) {
        if (!text) return;
        const kind = revision?.kind || "text";
        const operation = kind === "text" ? null : {
          kind,
          text: "",
          start: record.acceptedText.length,
          id: revision.id,
          author: revision.author,
          date: revision.date,
          revisionNode: revision.node,
        };
        if (operation) {
          const previous = record.operations[record.operations.length - 1];
          if (previous && previous.revisionNode === operation.revisionNode && previous.kind === operation.kind) previous.text += text;
          else { operation.text = text; record.operations.push(operation); }
        }
        if (kind !== "delete") record.acceptedText += text;
      }
      function visit(node, activeRevision = null, root = false) {
        if (node.nodeType !== Node.ELEMENT_NODE) return;
        const isWord = node.namespaceURI === wordNamespace;
        const localName = isWord ? node.localName : "";
        if (!root && isWord && localName === "p") { record.unsupported = true; return; }
        if (isWord && (localName === "ins" || localName === "del")) {
          activeRevision = {
            kind: localName === "ins" ? "insert" : "delete",
            id: node.getAttributeNS(wordNamespace, "id") || "",
            author: node.getAttributeNS(wordNamespace, "author") || "",
            date: node.getAttributeNS(wordNamespace, "date") || "",
            node,
          };
        }
        if (isWord && localName === "t") { appendText(node.textContent, activeRevision); return; }
        if (isWord && localName === "delText") { appendText(node.textContent, activeRevision?.kind === "delete" ? activeRevision : { ...activeRevision, kind: "delete" }); return; }
        if (isWord && ["tab", "br", "cr", "sym", "noBreakHyphen", "softHyphen", "drawing", "object", "pict"].includes(localName)) record.unsupported = true;
        for (const child of node.childNodes) visit(child, activeRevision);
      }
      visit(paragraph, null, true);
      paragraphs.push(record);
    }
    return paragraphs;
  }


  function mapDocxCommentsToReviewComments(documentXml, commentsXml, commentsExtendedXml, targetText) {
    const wordNs = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const word14Ns = "http://schemas.microsoft.com/office/word/2010/wordml";
    const word15Ns = "http://schemas.microsoft.com/office/word/2012/wordml";
    const ranges = new Map();
    let sourceText = "";
    function visitDocument(node) {
      for (const child of Array.from(node.childNodes || [])) {
        if (child.nodeType !== 1) continue;
        const localName = child.localName || String(child.nodeName || "").split(":").pop();
        if (child.namespaceURI === wordNs && localName === "del") continue;
        if (child.namespaceURI === wordNs && localName === "commentRangeStart") {
          const id = child.getAttributeNS(wordNs, "id") || child.getAttribute("w:id");
          if (id) ranges.set(id, { start: sourceText.length, end: null });
          continue;
        }
        if (child.namespaceURI === wordNs && localName === "commentRangeEnd") {
          const id = child.getAttributeNS(wordNs, "id") || child.getAttribute("w:id");
          if (id && ranges.has(id)) ranges.get(id).end = sourceText.length;
          continue;
        }
        if (child.namespaceURI === wordNs && localName === "t") { sourceText += child.textContent || ""; continue; }
        if (child.namespaceURI === wordNs && (localName === "tab")) { sourceText += "\t"; continue; }
        if (child.namespaceURI === wordNs && (localName === "br" || localName === "cr")) { sourceText += "\n"; continue; }
        visitDocument(child);
      }
    }
    visitDocument(documentXml);
    const resolvedByParaId = new Map();
    if (commentsExtendedXml) {
      for (const item of Array.from(commentsExtendedXml.getElementsByTagNameNS(word15Ns, "commentEx"))) {
        const paraId = item.getAttributeNS(word15Ns, "paraId") || item.getAttribute("w15:paraId");
        if (paraId) resolvedByParaId.set(paraId.toUpperCase(), (item.getAttributeNS(word15Ns, "done") || item.getAttribute("w15:done")) === "1");
      }
    }
    function textOf(node) {
      let value = "";
      for (const child of Array.from(node.childNodes || [])) {
        if (child.nodeType !== 1) continue;
        const localName = child.localName || String(child.nodeName || "").split(":").pop();
        if (child.namespaceURI === wordNs && localName === "t") value += child.textContent || "";
        else if (child.namespaceURI === wordNs && localName === "tab") value += "\t";
        else if (child.namespaceURI === wordNs && (localName === "br" || localName === "cr")) value += "\n";
        else value += textOf(child);
      }
      return value;
    }
    const imported = [];
    let omitted = 0;
    let total = 0;
    for (const item of Array.from(commentsXml.getElementsByTagNameNS(wordNs, "comment"))) {
      total++;
      const id = item.getAttributeNS(wordNs, "id") || item.getAttribute("w:id");
      const range = ranges.get(id);
      const start = range?.start;
      const end = range?.end;
      if (!Number.isInteger(start) || !Number.isInteger(end) || end <= start || end > sourceText.length) { omitted++; continue; }
      const quote = sourceText.slice(start, end);
      const paragraphs = Array.from(item.getElementsByTagNameNS(wordNs, "p"));
      const body = paragraphs.map(textOf).join("\n").trim();
      if (!quote.trim() || quote.length > 4000 || !body || body.length > 2000) { omitted++; continue; }
      const lastParagraph = paragraphs.at(-1);
      const paragraphId = lastParagraph?.getAttributeNS(word14Ns, "paraId") || lastParagraph?.getAttribute("w14:paraId") || item.getAttributeNS(word14Ns, "paraId") || item.getAttribute("w14:paraId") || "";
      const record = {
        start,
        quote,
        before: sourceText.slice(Math.max(0, start - 32), start),
        after: sourceText.slice(end, end + 32),
        body,
        author: item.getAttributeNS(wordNs, "author") || item.getAttribute("w:author") || "Unknown author",
        createdAt: Date.parse(item.getAttributeNS(wordNs, "date") || item.getAttribute("w:date") || "") || Date.now(),
        resolved: resolvedByParaId.get(paragraphId.toUpperCase()) || false,
      };
      const mappedStart = resolveReviewCommentStart(record, targetText);
      if (mappedStart < 0) { omitted++; continue; }
      record.start = mappedStart;
      imported.push(record);
    }
    return { comments: imported.slice(0, 500), omitted: omitted + Math.max(0, imported.length - 500), total };
  }


  async function readDocxZipPartText(buffer, entry, expectedName) {
    try {
      if (!entry || entry.expanded > 50 * 1024 * 1024) return null;
      const bytes = new DataView(buffer);
      const localOffset = entry.localOffset;
      if (localOffset + 30 > buffer.byteLength || bytes.getUint32(localOffset, true) !== 0x04034b50) return null;
      const flags = bytes.getUint16(localOffset + 6, true);
      const method = bytes.getUint16(localOffset + 8, true);
      const nameLength = bytes.getUint16(localOffset + 26, true);
      const extraLength = bytes.getUint16(localOffset + 28, true);
      if ((flags & 1) || method !== entry.method) return null;
      const nameOffset = localOffset + 30;
      const dataOffset = nameOffset + nameLength + extraLength;
      const dataEnd = dataOffset + entry.compressed;
      if (dataEnd > buffer.byteLength) return null;
      if (new TextDecoder().decode(new Uint8Array(buffer, nameOffset, nameLength)) !== expectedName) return null;
      const compressedBytes = new Uint8Array(buffer, dataOffset, entry.compressed);
      let xmlBytes;
      if (method === 0) {
        if (entry.compressed !== entry.expanded) return null;
        xmlBytes = compressedBytes;
      } else {
        if (typeof DecompressionStream !== "function") return null;
        const stream = new Blob([compressedBytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        const reader = stream.getReader();
        const chunks = [];
        let total = 0;
        while (true) {
          const result = await reader.read();
          if (result.done) break;
          total += result.value.byteLength;
          if (total > entry.expanded || total > 50 * 1024 * 1024) { await reader.cancel(); return null; }
          chunks.push(result.value);
        }
        if (total !== entry.expanded) return null;
        xmlBytes = new Uint8Array(total);
        let offset = 0;
        for (const chunk of chunks) { xmlBytes.set(chunk, offset); offset += chunk.byteLength; }
      }
      const xmlText = new TextDecoder("utf-8", { fatal: true }).decode(xmlBytes);
      return /<!DOCTYPE/i.test(xmlText) ? null : xmlText;
    } catch {
      return null;
    }
  }

  async function readDocxReviewComments(buffer, archive, targetText) {
    if (!archive?.commentsEntry) return { comments: [], omitted: 0, total: 0, unreadable: false };
    const [documentText, commentsText, extendedText] = await Promise.all([
      readDocxZipPartText(buffer, archive, "word/document.xml"),
      readDocxZipPartText(buffer, archive.commentsEntry, "word/comments.xml"),
      archive.commentsExtendedEntry ? readDocxZipPartText(buffer, archive.commentsExtendedEntry, "word/commentsExtended.xml") : Promise.resolve(null),
    ]);
    if (!documentText || !commentsText) return { comments: [], omitted: 0, total: 0, unreadable: true };
    try {
      const parser = new DOMParser();
      const documentXml = parser.parseFromString(documentText, "application/xml");
      const commentsXml = parser.parseFromString(commentsText, "application/xml");
      const extendedXml = extendedText ? parser.parseFromString(extendedText, "application/xml") : null;
      if ([documentXml, commentsXml, extendedXml].filter(Boolean).some((xml) => xml.getElementsByTagName("parsererror").length)) return { comments: [], omitted: 0, total: 0, unreadable: true };
      for (const { control } of leadingWordCheckboxes(documentXml)) control.remove();
      return mapDocxCommentsToReviewComments(documentXml, commentsXml, extendedXml, targetText);
    } catch {
      return { comments: [], omitted: 0, total: 0, unreadable: true };
    }
  }



  async function readDocxPageLayout(buffer, archive) {
    const empty = { layout: null, header: "", footer: "", pageNumbers: false, unsupported: false, unreadable: false };
    const xmlText = await readDocxZipPartText(buffer, archive, "word/document.xml");
    if (!xmlText) return { ...empty, unreadable: true };
    try {
      const parser = new DOMParser();
      const xml = parser.parseFromString(xmlText, "application/xml");
      if (xml.getElementsByTagName("parsererror").length) return { ...empty, unreadable: true };
      const wordNs = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
      const wordRelNs = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
      const packageRelNs = "http://schemas.openxmlformats.org/package/2006/relationships";
      const attr = (node, ns, prefix, name) => node?.getAttributeNS(ns, name) || node?.getAttribute(prefix + ":" + name) || "";
      const near = (left, right) => Math.abs(left - right) <= 40;
      const sections = Array.from(xml.getElementsByTagNameNS(wordNs, "sectPr")).filter((section) =>
        section.parentElement?.namespaceURI === wordNs && ["pPr", "body"].includes(section.parentElement.localName));
      if (!sections.length) return empty;
      const parseSection = (section) => {
        const size = section.getElementsByTagNameNS(wordNs, "pgSz")[0];
        const margins = section.getElementsByTagNameNS(wordNs, "pgMar")[0];
        if (!size || !margins) return null;
        const width = Number(attr(size, wordNs, "w", "w"));
        const height = Number(attr(size, wordNs, "w", "h"));
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
        const landscape = attr(size, wordNs, "w", "orient") === "landscape" || width > height;
        const shortSide = Math.min(width, height);
        const longSide = Math.max(width, height);
        let paper = "";
        if (near(shortSide, 11906) && near(longSide, 16838)) paper = "a4";
        else if (near(shortSide, 12240) && near(longSide, 15840)) paper = "letter";
        if (!paper) return null;
        const gutter = Number(attr(margins, wordNs, "w", "gutter") || 0);
        const sides = ["top", "right", "bottom", "left"].map((name) => Number(attr(margins, wordNs, "w", name)));
        if (gutter !== 0 || sides.some((value) => !Number.isFinite(value) || value < 0 || value > 5669) || sides[1] + sides[3] >= width - 567 || sides[0] + sides[2] >= height - 567) return null;
        const presets = [["normal", 1440], ["narrow", 720]];
        const match = presets.find(([, value]) => sides.every((side) => near(side, value)));
        const parsed = { paper, orientation: landscape ? "landscape" : "portrait", margins: match?.[0] || "custom" };
        if (!match) parsed.customMarginsMm = Object.fromEntries(["top", "right", "bottom", "left"].map((side, index) => [side, Math.round(sides[index] * 25.4 / 1440 * 10) / 10]));
        return parsed;
      };
      const layouts = sections.map(parseSection);
      const layout = layouts[0];
      let unsupported = layouts.some((value) => !value);
      for (const section of sections) {
        const columns = section.getElementsByTagNameNS(wordNs, "cols")[0];
        if (Number(attr(columns, wordNs, "w", "num")) > 1 || columns?.getElementsByTagNameNS(wordNs, "col").length) unsupported = true;
      }

      const inherited = {};
      const referenceIds = sections.map((section) => {
        for (const kind of ["header", "footer"]) {
          for (const reference of section.getElementsByTagNameNS(wordNs, kind + "Reference")) {
            const type = attr(reference, wordNs, "w", "type") || "default";
            if (type !== "default") { unsupported = true; continue; }
            const id = attr(reference, wordRelNs, "r", "id");
            if (id) inherited[kind] = id;
          }
        }
        return { ...inherited };
      });
      if (!referenceIds.some(({ header, footer }) => header || footer)) return { ...empty, layout, layouts, unsupported };

      const relationshipsName = "word/_rels/document.xml.rels";
      const relationshipsEntry = archive?.partEntries?.[relationshipsName];
      const relationshipsText = await readDocxZipPartText(buffer, relationshipsEntry, relationshipsName);
      if (!relationshipsText) return { ...empty, layout, layouts, unsupported, unreadable: true };
      const relationshipsXml = parser.parseFromString(relationshipsText, "application/xml");
      if (relationshipsXml.getElementsByTagName("parsererror").length) return { ...empty, layout, layouts, unsupported, unreadable: true };
      const relationships = new Map();
      for (const relationship of Array.from(relationshipsXml.getElementsByTagNameNS(packageRelNs, "Relationship"))) {
        const id = relationship.getAttribute("Id") || "";
        const type = relationship.getAttribute("Type") || "";
        const target = relationship.getAttribute("Target") || "";
        const targetMode = relationship.getAttribute("TargetMode") || "";
        if (id && target && targetMode !== "External") relationships.set(id, { type, target });
      }
      const resolvePartName = (target) => {
        if (!target || target.includes("\\") || target.includes("\0")) return "";
        const segments = target.startsWith("/") ? [] : ["word"];
        for (const segment of target.split("/")) {
          if (!segment || segment === ".") continue;
          if (segment === "..") {
            if (!segments.length) return "";
            segments.pop();
          } else segments.push(segment);
        }
        return segments.join("/");
      };
      const readTextPart = async (partName) => {
        const partText = await readDocxZipPartText(buffer, archive.partEntries[partName], partName);
        if (!partText) return { text: "", pageNumbers: false, unsupported: false, unreadable: true };
        const parsed = parser.parseFromString(partText, "application/xml");
        if (parsed.getElementsByTagName("parsererror").length) return { text: "", pageNumbers: false, unsupported: false, unreadable: true };
        let pageNumbers = false;
        let unsupportedField = false;
        function paragraphText(paragraph) {
          let text = "";
          const fields = [];
          function visit(node) {
            for (const child of Array.from(node.childNodes || [])) {
              if (child.nodeType !== 1) continue;
              const localName = child.localName || String(child.nodeName || "").split(":").pop();
              if (child.namespaceURI === wordNs && localName === "fldSimple") {
                const instruction = (attr(child, wordNs, "w", "instr") || "").trim();
                if (/\bPAGE\b/i.test(instruction)) pageNumbers = true;
                else if (instruction) unsupportedField = true;
                continue;
              }
              if (child.namespaceURI === wordNs && localName === "fldChar") {
                const fieldType = attr(child, wordNs, "w", "fldCharType");
                if (fieldType === "begin") fields.push({ instruction: "", page: false });
                else if (fieldType === "separate" && fields.length) {
                  const field = fields.at(-1);
                  field.page = /\bPAGE\b/i.test(field.instruction);
                  if (field.page) pageNumbers = true;
                  else unsupportedField = true;
                } else if (fieldType === "end" && fields.length) {
                  const field = fields.pop();
                  if (!field.page && /\bPAGE\b/i.test(field.instruction)) pageNumbers = true;
                  else if (!field.page && field.instruction.trim()) unsupportedField = true;
                }
                continue;
              }
              if (child.namespaceURI === wordNs && localName === "instrText") {
                if (fields.length) fields.at(-1).instruction += child.textContent || "";
                else unsupportedField = true;
                continue;
              }
              if (child.namespaceURI === wordNs && localName === "t") {
                if (!fields.length) text += child.textContent || "";
                continue;
              }
              if (child.namespaceURI === wordNs && localName === "tab") { if (!fields.length) text += " "; continue; }
              if (child.namespaceURI === wordNs && (localName === "br" || localName === "cr")) { if (!fields.length) text += " "; continue; }
              visit(child);
            }
          }
          visit(paragraph);
          return text;
        }
        const text = Array.from(parsed.getElementsByTagNameNS(wordNs, "p")).map(paragraphText).join(" ").replace(/\s+/g, " ").trim();
        if (text.length > 180) unsupportedField = true;
        return { text: text.slice(0, 180), pageNumbers, unsupported: unsupportedField, unreadable: false };
      };
      const partCache = new Map();
      let unreadable = false;
      async function readRunningPart(kind, id) {
        if (!id) return { text: "", pageNumbers: false };
        const relationship = relationships.get(id);
        const target = relationship?.type.endsWith("/" + kind) ? resolvePartName(relationship.target) : "";
        if (!target || !archive.partEntries?.[target]) {
          unreadable = true;
          return { text: "", pageNumbers: false };
        }
        if (!partCache.has(target)) partCache.set(target, await readTextPart(target));
        const part = partCache.get(target);
        unsupported ||= part.unsupported;
        unreadable ||= part.unreadable;
        return part;
      }

      const decorated = [];
      for (const [index, references] of referenceIds.entries()) {
        const header = await readRunningPart("header", references.header);
        const footer = await readRunningPart("footer", references.footer);
        decorated.push({
          ...layouts[index],
          header: header.text,
          footer: footer.pageNumbers && footer.text.endsWith(" ·") ? footer.text.slice(0, -2).trim() : footer.text,
          pageNumbers: footer.pageNumbers || header.pageNumbers,
        });
      }
      return {
        ...decorated[0],
        layout,
        layouts: decorated.map((section, index) => layouts[index] ? section : null),
        unsupported,
        unreadable,
      };
    } catch {
      return { layout: null, header: "", footer: "", pageNumbers: false, unsupported: false, unreadable: true };
    }
  }

  async function readDocxRevisionCounts(buffer, entry) {
    try {
      if (!entry || entry.expanded > 50 * 1024 * 1024) return null;
      const bytes = new DataView(buffer);
      const localOffset = entry.localOffset;
      if (localOffset + 30 > buffer.byteLength || bytes.getUint32(localOffset, true) !== 0x04034b50) return null;
      const flags = bytes.getUint16(localOffset + 6, true);
      const method = bytes.getUint16(localOffset + 8, true);
      const nameLength = bytes.getUint16(localOffset + 26, true);
      const extraLength = bytes.getUint16(localOffset + 28, true);
      if ((flags & 1) || method !== entry.method) return null;
      const nameOffset = localOffset + 30;
      const dataOffset = nameOffset + nameLength + extraLength;
      const dataEnd = dataOffset + entry.compressed;
      if (dataEnd > buffer.byteLength) return null;
      const localName = new TextDecoder().decode(new Uint8Array(buffer, nameOffset, nameLength));
      if (localName !== "word/document.xml") return null;
      const compressedBytes = new Uint8Array(buffer, dataOffset, entry.compressed);
      let xmlBytes;
      if (method === 0) {
        if (entry.compressed !== entry.expanded) return null;
        xmlBytes = compressedBytes;
      } else {
        if (typeof DecompressionStream !== "function") return null;
        const stream = new Blob([compressedBytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        const reader = stream.getReader();
        const chunks = [];
        let total = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (total > entry.expanded || total > 50 * 1024 * 1024) { await reader.cancel(); return null; }
          chunks.push(value);
        }
        if (total !== entry.expanded) return null;
        xmlBytes = new Uint8Array(total);
        let offset = 0;
        for (const chunk of chunks) { xmlBytes.set(chunk, offset); offset += chunk.byteLength; }
      }
      const xmlText = new TextDecoder("utf-8", { fatal: true }).decode(xmlBytes);
      if (/<!DOCTYPE/i.test(xmlText)) return null;
      const parsed = new DOMParser().parseFromString(xmlText, "application/xml");
      if (parsed.getElementsByTagName("parsererror").length) return null;
      for (const { control } of leadingWordCheckboxes(parsed)) control.remove();
      const paragraphs = readWordRevisionParagraphs(parsed);
      const operations = paragraphs.flatMap((paragraph) => paragraph.operations);
      return {
        insertions: operations.filter((operation) => operation.kind === "insert").length,
        deletions: operations.filter((operation) => operation.kind === "delete").length,
        paragraphs,
      };
    } catch {
      return null;
    }
  }

  function sourceRevisionLossWarning(counts, conversion = false, preserved = {}) {
    if (!counts) {
      return conversion
        ? "The source revision status could not be checked; tracked changes may be lost in this conversion."
        : "The source revision status could not be checked; tracked changes may be lost.";
    }
    const insertions = Math.max(0, counts.insertions - (preserved.insertions || 0));
    const deletions = Math.max(0, counts.deletions - (preserved.deletions || 0));
    if (insertions + deletions === 0) return "";
    const summary = `${insertions} insertion${insertions === 1 ? "" : "s"} and ${deletions} deletion${deletions === 1 ? "" : "s"}`;
    return conversion
      ? `Source tracked changes (${summary}) are not retained in this conversion.`
      : `Source tracked changes (${summary}) are not preserved.`;
  }

  function orderedDocxRevisionOperations(operations) {
    return operations
      .map((operation, operationIndex) => ({ operation, operationIndex }))
      .sort((left, right) => right.operation.start - left.operation.start || right.operationIndex - left.operationIndex);
  }

  function mapDocxRevisionsToHtml(sourceHtml, sourceParagraphs) {
    const empty = { html: sourceHtml, preserved: { insertions: 0, deletions: 0 } };
    const hasChanges = sourceParagraphs?.some((paragraph) => paragraph.operations.length);
    if (!hasChanges) return empty;
    try {
      const parsed = new DOMParser().parseFromString(`<main>${sourceHtml}</main>`, "text/html");
      const root = parsed.querySelector("main");
      if (!root) return empty;
      const blockNames = "p,h1,h2,h3,h4,h5,h6,li,blockquote,pre";
      const blocks = [...root.querySelectorAll(blockNames)].filter((block) => {
        if (!["LI", "BLOCKQUOTE", "PRE"].includes(block.tagName)) return true;
        return !block.querySelector("p,h1,h2,h3,h4,h5,h6");
      });
      if (blocks.length !== sourceParagraphs.length) return empty;
      for (let index = 0; index < blocks.length; index += 1) {
        if (blocks[index].textContent !== sourceParagraphs[index].acceptedText) return empty;
      }
      const result = { html: sourceHtml, preserved: { insertions: 0, deletions: 0 } };
      function pointAt(block, offset) {
        let total = 0;
        let last = null;
        const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          if (node.parentElement?.closest("del[data-revision-id]")) continue;
          const length = node.nodeValue.length;
          last = { node, offset: length };
          if (offset <= total + length) return { node, offset: offset - total };
          total += length;
        }
        if (offset === total && last) return last;
        if (offset === 0 && total === 0) return { node: block, offset: 0 };
        return null;
      }
      for (let paragraphIndex = 0; paragraphIndex < sourceParagraphs.length; paragraphIndex += 1) {
        const sourceParagraph = sourceParagraphs[paragraphIndex];
        if (sourceParagraph.unsupported) continue;
        const block = blocks[paragraphIndex];
        for (const { operation, operationIndex } of orderedDocxRevisionOperations(sourceParagraph.operations)) {
          const startPoint = pointAt(block, operation.start);
          if (!startPoint) return empty;
          const tagName = operation.kind === "insert" ? "ins" : "del";
          const revision = document.createElement(tagName);
          const rawId = operation.id || `p${paragraphIndex}-r${operationIndex}`;
          const revisionId = `docx-${paragraphIndex}-${operationIndex}-${rawId}`.replace(/[^a-zA-Z0-9-]/g, "-").slice(0, 80);
          revision.setAttribute("data-revision-id", revisionId);
          if (operation.author) revision.setAttribute("data-revision-author", operation.author.slice(0, 80));
          const createdAt = Date.parse(operation.date);
          if (Number.isFinite(createdAt) && createdAt > 0) revision.setAttribute("data-revision-created-at", String(createdAt));
          const range = document.createRange();
          range.setStart(startPoint.node, startPoint.offset);
          if (operation.kind === "insert") {
            const endPoint = pointAt(block, operation.start + operation.text.length);
            if (!endPoint) return empty;
            range.setEnd(endPoint.node, endPoint.offset);
            revision.append(range.extractContents());
          } else {
            range.collapse(true);
            revision.textContent = operation.text;
          }
          range.insertNode(revision);
          result.preserved[operation.kind === "insert" ? "insertions" : "deletions"] += 1;
        }
      }
      result.html = root.innerHTML;
      return result;
    } catch {
      return empty;
    }
  }

  async function prepareWordStructures(arrayBuffer, entry, layouts = []) {
    const original = { arrayBuffer, tokens: new Map(), omittedSections: 0 };
    const text = await readDocxZipPartText(arrayBuffer, entry, "word/document.xml");
    if (!text || !window.fflate || !/officeDocument\/2006\/math|sectPr|rFonts|:(?:sz|color|highlight|checkbox)\b/.test(text)) return original;
    const xml = new DOMParser().parseFromString(text, "application/xml");
    const math = "http://schemas.openxmlformats.org/officeDocument/2006/math";
    const word = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const equations = [...xml.getElementsByTagNameNS(math, "oMath")];
    const prefix = "ADIGUNSTRUCT" + crypto.randomUUID().replaceAll("-", "") + "Z";
    function tokenRun(structure) {
      const token = prefix + original.tokens.size + "END";
      original.tokens.set(token, structure);
      const run = xml.createElementNS(word, "w:r");
      const value = xml.createElementNS(word, "w:t");
      value.textContent = token;
      run.append(value);
      return run;
    }
    for (const { control, checked } of leadingWordCheckboxes(xml)) {
      control.replaceWith(tokenRun({ kind: "task-item", checked }));
    }
    for (const run of xml.getElementsByTagNameNS(word, "r")) {
      const properties = [...run.children].find((child) => child.namespaceURI === word && child.localName === "rPr");
      if (!properties) continue;
      const fonts = properties.getElementsByTagNameNS(word, "rFonts")[0];
      const fontFamily = supportedFontFamily(fonts?.getAttributeNS(word, "ascii") || fonts?.getAttributeNS(word, "hAnsi"));
      const halfPoints = Number(properties.getElementsByTagNameNS(word, "sz")[0]?.getAttributeNS(word, "val"));
      const fontSize = [22, 28, 36, 48].includes(halfPoints) ? halfPoints / 2 + "pt" : "";
      const color = properties.getElementsByTagNameNS(word, "color")[0]?.getAttributeNS(word, "val");
      const textColor = supportedColor("#" + color);
      const highlight = properties.getElementsByTagNameNS(word, "highlight")[0]?.getAttributeNS(word, "val");
      const highlightColor = wordHighlightColors.get(highlight);
      if (!fontFamily && !fontSize && !textColor && !highlightColor) continue;
      for (const value of run.children) {
        if (value.namespaceURI !== word || value.localName !== "t" || !value.textContent) continue;
        const token = prefix + original.tokens.size + "END";
        original.tokens.set(token, { kind: "text-style", text: value.textContent, fontFamily, fontSize, textColor, highlightColor });
        value.textContent = token;
      }
    }
    const plain = (element) => {
      if (!element?.children.length || [...element.children].some((run) => run.localName !== "r" || run.namespaceURI !== math)) return "";
      const content = [...element.getElementsByTagNameNS(math, "t")].map((part) => part.textContent).join("").trim();
      return content.length <= 200 ? content : "";
    };
    for (const equation of equations) {
      const object = equation.children.length === 1 ? equation.firstElementChild : null;
      const type = object?.namespaceURI === math ? object.localName : "";
      const kind = type === "f" ? "fraction" : type === "sSup" ? "power" : "text";
      const find = (tag) => [...(object?.children ?? [])].find((part) => part.namespaceURI === math && part.localName === tag);
      const fractionType = find("fPr")?.getElementsByTagNameNS(math, "type")[0]?.getAttributeNS(math, "val");
      if (kind === "fraction" && fractionType && fractionType !== "bar") continue;
      const first = plain(kind === "fraction" ? find("num") : kind === "power" ? find("e") : equation);
      const second = kind === "text" ? "" : plain(find(kind === "fraction" ? "den" : "sup"));
      if (!first || (kind !== "text" && !second)) continue;
      equation.replaceWith(tokenRun({ kind, first, second }));
    }
    const sections = [...xml.getElementsByTagNameNS(word, "sectPr")].filter((section) =>
      section.parentElement?.namespaceURI === word && ["pPr", "body"].includes(section.parentElement.localName));
    for (const [index, section] of sections.entries()) {
      const paragraph = section.parentElement?.parentElement;
      if (section.parentElement?.localName !== "pPr" || paragraph?.localName !== "p") continue;
      const nextType = sections[index + 1]?.getElementsByTagNameNS(word, "type")[0]?.getAttributeNS(word, "val");
      if (nextType && nextType !== "nextPage") { original.omittedSections++; continue; }
      const marker = xml.createElementNS(word, "w:p");
      const nextLayout = layouts[index + 1];
      const layout = nextLayout && JSON.stringify(nextLayout) !== JSON.stringify(layouts[index])
        ? JSON.stringify({ ...nextLayout, customMarginsMm: marginsForLayout(nextLayout) }) : null;
      marker.append(tokenRun({ kind: "section-break", layout }));
      section.remove();
      if (paragraph.children.length === 1 && !paragraph.firstElementChild.children.length) paragraph.replaceWith(marker);
      else paragraph.after(marker);
    }
    if (!original.tokens.size) return original;
    for (const wrapper of [...xml.getElementsByTagNameNS(math, "oMathPara")]) {
      const content = [...wrapper.children].filter((node) => node.localName !== "oMathParaPr");
      if (content.every((node) => node.namespaceURI === math)) continue;
      if (wrapper.parentElement?.localName === "p") wrapper.replaceWith(...content);
      else {
        const paragraph = xml.createElementNS(word, "w:p");
        paragraph.append(...content);
        wrapper.replaceWith(paragraph);
      }
    }
    const files = window.fflate.unzipSync(new Uint8Array(arrayBuffer));
    files["word/document.xml"] = window.fflate.strToU8(new XMLSerializer().serializeToString(xml));
    return { ...original, arrayBuffer: window.fflate.zipSync(files, { level: 0 }).buffer };
  }

  function recoverWordStructures(source, tokens) {
    if (!tokens.size) return source;
    const parsed = new DOMParser().parseFromString(source, "text/html");
    for (const paragraph of [...parsed.querySelectorAll("p")]) {
      const first = paragraph.firstChild;
      const token = first?.nodeType === 3 && first.data.match(/^ADIGUNSTRUCT[\da-f]{32}Z\d+END/)?.[0];
      const task = tokens.get(token);
      if (task?.kind !== "task-item") continue;
      first.data = first.data.slice(token.length);
      let list = paragraph.previousElementSibling;
      if (list?.dataset.type !== "taskList") {
        list = parsed.createElement("ul");
        list.dataset.type = "taskList";
        paragraph.before(list);
      }
      const item = parsed.createElement("li");
      item.dataset.type = "taskItem";
      item.dataset.checked = String(task.checked);
      list.append(item);
      item.append(paragraph);
    }
    const walker = parsed.createTreeWalker(parsed.body, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    for (const node of textNodes) {
      if (tokens.get(node.data)?.kind === "section-break" && node.parentElement?.tagName === "P") {
        const marker = parsed.createElement("hr");
        marker.dataset.sectionBreak = "nextPage";
        const layout = tokens.get(node.data).layout;
        if (layout) marker.dataset.sectionLayout = layout;
        node.parentElement.replaceWith(marker);
        continue;
      }
      const parts = node.data.split(/(ADIGUNSTRUCT[\da-f]{32}Z\d+END)/g);
      if (parts.length === 1) continue;
      node.replaceWith(...parts.map((part) => {
        const structure = tokens.get(part);
        if (!structure) return part;
        const marker = parsed.createElement("span");
        if (structure.kind === "text-style") {
          if (structure.fontFamily) marker.dataset.fontFamily = structure.fontFamily;
          if (structure.fontSize) marker.dataset.fontSize = structure.fontSize;
          if (structure.textColor) marker.dataset.textColor = structure.textColor;
          if (structure.highlightColor) marker.dataset.highlightColor = structure.highlightColor;
          marker.textContent = structure.text;
          return marker;
        }
        marker.dataset.equationKind = structure.kind;
        marker.dataset.equationFirst = structure.first;
        marker.dataset.equationSecond = structure.second;
        return marker;
      }));
    }
    return parsed.body.innerHTML;
  }

  function recoverWordNotes(source) {
    const parsed = new DOMParser().parseFromString(source, "text/html");
    const notes = new Map([...parsed.querySelectorAll('li[id^="footnote-"], li[id^="endnote-"]')].map((item) => [item.id, item]));
    const used = new Set();
    for (const anchor of parsed.querySelectorAll('sup a[href^="#footnote-"], sup a[href^="#endnote-"]')) {
      const id = anchor.getAttribute("href").slice(1);
      const note = notes.get(id);
      if (!note) continue;
      const copy = note.cloneNode(true);
      for (const backlink of copy.querySelectorAll('a[href^="#footnote-ref-"], a[href^="#endnote-ref-"]')) backlink.remove();
      for (const line of copy.querySelectorAll("br")) line.replaceWith("\n");
      const text = [...copy.children].map((paragraph) => paragraph.textContent.trim()).filter(Boolean).join("\n") || copy.textContent.trim();
      if (!text) continue;
      const marker = parsed.createElement("span");
      marker.setAttribute("data-footnote-text", text.slice(0, 2000));
      if (id.startsWith("endnote-")) marker.dataset.footnoteKind = "endnote";
      let reference = anchor.parentElement;
      while (reference.parentElement?.tagName === "SUP" && reference.parentElement.childNodes.length === 1) {
        reference = reference.parentElement;
      }
      reference.replaceWith(marker);
      used.add(note);
    }
    for (const note of used) {
      const list = note.parentElement;
      note.remove();
      if (!list.children.length) list.remove();
    }
    return parsed.body.innerHTML;
  }

  function sanitizeDocxHtml(source, { fullPage = false } = {}) {
    const allowedTags = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "u", "s", "strike", "del", "ul", "ol", "li", "a", "br", "hr", "blockquote", "pre", "code", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "img"]);
    let root;
    if (fullPage) {
      const template = document.createElement("template");
      template.innerHTML = source;
      root = template.content;
    } else {
      const parsed = new DOMParser().parseFromString(`<main>${source}</main>`, "text/html");
      root = parsed.querySelector("main");
    }
    let removed = 0;

    function copy(node) {
      if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.nodeValue);
      if (node.nodeType !== Node.ELEMENT_NODE) return null;
      const tag = node.tagName.toLowerCase();
      if (fullPage && ["script", "style", "title", "noscript", "template", "iframe", "object", "embed", "svg", "math"].includes(tag)) {
        removed++;
        return null;
      }
      if (tag === "img") {
        const src = node.getAttribute("src") || "";
        if (!/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/]+={0,2}$/i.test(src) || src.length > 11 * 1024 * 1024) { removed++; return null; }
        const image = document.createElement("img");
        image.src = src;
        image.alt = (node.getAttribute("alt") || "").slice(0, 300);
        for (const dimension of ["width", "height"]) {
          const value = Number(node.getAttribute(dimension));
          if (Number.isInteger(value) && value > 0 && value <= 4096) image.setAttribute(dimension, String(value));
        }
        return image;
      }
      const footnote = tag === "span" && node.getAttribute("data-footnote-text");
      if (tag === "span" && ["text", "fraction", "power"].includes(node.dataset.equationKind)) {
        const equation = document.createElement("span");
        for (const key of ["equationKind", "equationFirst", "equationSecond"]) equation.dataset[key] = node.dataset[key]?.slice(0, 200) || "";
        return equation;
      }
      const fontFamily = tag === "span" && supportedFontFamily(node.dataset.fontFamily);
      const fontSize = tag === "span" && ["11pt", "14pt", "18pt", "24pt"].includes(node.dataset.fontSize) && node.dataset.fontSize;
      const textColor = tag === "span" && supportedColor(node.dataset.textColor);
      const highlightColor = tag === "span" && supportedColor(node.dataset.highlightColor);
      if (!allowedTags.has(tag) && !footnote && !fontFamily && !fontSize && !textColor && !highlightColor) { removed++; const fragment = document.createDocumentFragment(); for (const child of [...node.childNodes]) { const safeChild = copy(child); if (safeChild) fragment.append(safeChild); } return fragment; }
      const element = document.createElement(tag);
      if (tag === "ul" && node.dataset.type === "taskList") element.dataset.type = "taskList";
      if (tag === "li" && node.dataset.type === "taskItem" && node.parentElement?.dataset.type === "taskList") {
        element.dataset.type = "taskItem";
        element.dataset.checked = String(node.dataset.checked === "true");
      }
      if (fontFamily) {
        element.dataset.fontFamily = fontFamily;
        element.style.fontFamily = fontFamily;
      }
      if (fontSize) {
        element.dataset.fontSize = fontSize;
        element.style.fontSize = fontSize;
      }
      if (textColor) {
        element.dataset.textColor = textColor;
        element.style.color = textColor;
      }
      if (highlightColor) {
        element.dataset.highlightColor = highlightColor;
        element.style.backgroundColor = highlightColor;
      }
      if (footnote) {
        element.setAttribute("data-footnote-text", footnote.trim().slice(0, 2000));
        if (node.dataset.footnoteKind === "endnote") element.dataset.footnoteKind = "endnote";
      }
      if (tag === "hr" && (node.getAttribute("data-page-break") === "true" || node.classList.contains("adigun-imported-page-break"))) {
        element.setAttribute("data-page-break", "true");
      }
      if (tag === "hr" && node.getAttribute("data-section-break") === "nextPage") {
        element.setAttribute("data-page-break", "true");
        element.setAttribute("data-section-break", "nextPage");
        const sectionLayout = node.getAttribute("data-section-layout");
        if (sectionLayout) element.setAttribute("data-section-layout", sectionLayout);
      }
      if (tag === "a") {
        const href = node.getAttribute("href") || "";
        try { const url = new URL(href, fullPage ? undefined : location.href); if (["http:", "https:", "mailto:"].includes(url.protocol)) element.setAttribute("href", url.href); else removed++; } catch { removed++; }
      }
      if (["th", "td"].includes(tag)) {
        for (const dimension of ["colspan", "rowspan"]) { const value = Number(node.getAttribute(dimension)); if (Number.isInteger(value) && value > 0 && value <= 50) element.setAttribute(dimension, String(value)); }
      }
      if (tag === "ol") {
        const start = parseOrderedListOrdinal(node.getAttribute("start"));
        if (start !== null && start !== 1) element.setAttribute("start", String(start));
        if (node.classList.contains("adigun-imported-contents")) {
          element.setAttribute("data-generated-toc", "true");
          for (const item of node.children) {
            const entry = document.createElement("li");
            entry.textContent = item.textContent;
            element.append(entry);
          }
          return element;
        }
      }
      if (tag === "p" && (node.classList.contains("adigun-imported-caption") || node.getAttribute("data-caption") === "true")) {
        element.setAttribute("data-caption", "true");
      }
      if (tag === "li") {
        const value = parseOrderedListOrdinal(node.getAttribute("value"));
        if (value !== null) element.setAttribute("value", String(value));
      }
      for (const child of [...node.childNodes]) { const safeChild = copy(child); if (safeChild) element.append(safeChild); }
      return element;
    }

    const safeRoot = document.createElement("div");
    for (const child of [...root.childNodes]) { const safeChild = copy(child); if (safeChild) safeRoot.append(safeChild); }
    return { html: safeRoot.innerHTML, removed };
  }

  async function openSaved(id, alreadyFlushed = false) {
    if (id === activeId && activeDocumentKind === "document") { setWorkspaceMode("document"); return; }
    if (!alreadyFlushed && !(await flushActiveDocument())) { notify("Save the open document before switching tabs."); return; }
    if (!database) { notify("Local document storage is unavailable in this browser."); return; }
    let doc;
    try {
      doc = await new Promise((resolve, reject) => {
        const request = database.transaction("documents", "readonly").objectStore("documents").get(id);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } catch { notify("This saved document could not be opened."); return; }
    if (!doc || doc.deleted) { notify("This saved document is unavailable."); return; }
    activePdfFile = undefined;
    $("#pdf-frame")?.remove();
    $("#editor-card").classList.remove("pdf-preview");
    if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = undefined; }
    activeId = doc.id;
    activeDocumentKind = "document";
    applyPageLayout(doc.layout);
    reviewComments = normalizeReviewComments(doc.reviewComments);
    trackChangesEnabled = Boolean(doc.trackChanges);
    updateRibbonSelection();
    showReviewPanel(false);
    setTitle(doc.title);
    registerOpenDocumentTab({ id: doc.id, title: doc.title, kind: "document" });
    setSaveStatus("Saved", false, doc.updatedAt);
    setWorkspaceMode("document");
    $("#editor-card").classList.remove("landing");
    $("#file-kind").textContent = "Saved on this device";
    const content = typeof doc.content === "string" ? documentModel.fromHTML(doc.content) : documentModel.normalize(doc.content);
    setDocumentContent(documentModel.toHTML(content) || "<p><br></p>");
    editor.hidden = false;
    renderReviewComments();
    countWords();
    notify("Document opened.");
  }

  async function restoreOpenDocumentTabs() {
    const session = readOpenDocumentSession();
    if (!session) { showLanding(); return; }
    try {
      const documents = await Promise.all(session.documentIds.map((id) => new Promise((resolve, reject) => {
        const request = database.transaction("documents", "readonly").objectStore("documents").get(id);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      })));
      openDocumentTabs = documents.filter((doc) => doc && !doc.deleted && doc.kind !== "pdf").map((doc) => ({ id: doc.id, title: doc.title, kind: "document" }));
      const active = openDocumentTabs.find((tab) => tab.id === session.activeId);
      if (active) { await openSaved(active.id, true); return; }
      activeId = crypto.randomUUID();
      activeDocumentKind = "none";
      renderOpenDocumentTabs();
      persistOpenDocumentSession();
      showLanding();
    } catch {
      openDocumentTabs = [];
      activeId = crypto.randomUUID();
      activeDocumentKind = "none";
      persistOpenDocumentSession();
      showLanding();
    }
  }

  async function activateOpenDocumentTab(id, alreadyFlushed = false) {
    const tab = openDocumentTabs.find((item) => item.id === id);
    if (!tab) return;
    if (tab.kind === "document") {
      await openSaved(id, alreadyFlushed);
      document.getElementById(`open-document-tab-${id}`)?.focus();
      return;
    }
    if (!alreadyFlushed && !(await flushActiveDocument())) { notify("Save the open document before switching tabs."); return; }
    if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = undefined; }
    $("#pdf-frame")?.remove();
    activeId = tab.id;
    activeDocumentKind = "pdf";
    activePdfFile = tab.file;
    persistOpenDocumentSession();
    setTitle(tab.title);
    setWorkspaceMode("pdf");
    $("#editor-card").classList.remove("landing");
    $("#editor-card").classList.add("pdf-preview");
    $("#file-kind").textContent = "PDF preview · original file";
    $("#page-count").textContent = "Original PDF";
    $("#word-count").textContent = "PDF preview";
    $("#insight-words").textContent = "—";
    $("#insight-characters").textContent = "—";
    $("#insight-reading").textContent = "—";
    $("#export-html").lastElementChild.textContent = "Download PDF";
    pdfUrl = URL.createObjectURL(tab.file);
    const frame = document.createElement("iframe");
    frame.id = "pdf-frame";
    frame.title = `PDF preview: ${tab.title}`;
    frame.src = `${pdfUrl}#toolbar=1&navpanes=0`;
    $("#editor-card").insertBefore(frame, $(".page-footer"));
    editor.hidden = true;
    $(".ribbon-tabs").hidden = true;
    ribbon.hidden = true;
    renderOpenDocumentTabs();
    document.getElementById(`open-document-tab-${id}`)?.focus();
  }

  async function closeOpenDocumentTab(id) {
    const index = openDocumentTabs.findIndex((item) => item.id === id);
    if (index < 0) return;
    const closingActive = id === activeId && activeDocumentKind !== "none";
    if (closingActive && !(await flushActiveDocument())) { notify("Save the open document before closing its tab."); return; }
    const next = closingActive ? openDocumentTabs[index - 1] || openDocumentTabs[index + 1] : undefined;
    openDocumentTabs.splice(index, 1);
    persistOpenDocumentSession();
    if (closingActive && activeDocumentKind === "pdf") {
      if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = undefined; }
      $("#pdf-frame")?.remove();
    }
    renderOpenDocumentTabs();
    if (next) { await activateOpenDocumentTab(next.id, true); return; }
    if (closingActive) {
      activeDocumentKind = "none";
      activeId = crypto.randomUUID();
      showLanding();
    }
  }

  let pendingFileImport = Promise.resolve();
  function importFile(file) {
    pendingFileImport = pendingFileImport.then(() => openImportedFile(file)).catch(() => {
      notify("Could not open this file. Try opening it again.");
    });
  }

  async function openImportedFile(file) {
    await workspaceStartup;
    if (!file) return;
    const extension = /\.([^.]+)$/.exec(file.name)?.[1].toLowerCase() ?? "";
    if (!(["txt", "md", "markdown", "html", "htm", "pdf", "docx"].includes(extension))) {
      const guidance = {
        xlsx: "Open XLSX workbooks from the Sheets editor.",
        csv: "Import CSV files from the Sheets editor.",
        pptx: "Open PPTX presentations from the Slides editor.",
        xls: "Save this legacy Excel workbook as XLSX, then open it in Sheets.",
        ppt: "Save this legacy PowerPoint presentation as PPTX, then open it in Slides.",
        doc: "Save this legacy Word document as DOCX, then open it in Docs.",
      };
      notify(Object.hasOwn(guidance, extension) ? guidance[extension] : "Docs opens DOCX, TXT, Markdown, HTML, and PDF.");
      return;
    }
    if (extension === "docx") {
      try {
        if (file.size > 20 * 1024 * 1024) throw new Error("Word documents must be 20 MB or smaller.");
        if (!window.mammoth?.convertToHtml) throw new Error("The local Word import module did not load. Reload the page and try again.");
        const arrayBuffer = await file.arrayBuffer();
        const archiveEntry = inspectDocxArchive(arrayBuffer);
        const revisionCounts = await readDocxRevisionCounts(arrayBuffer, archiveEntry);
        const importedPageLayout = await readDocxPageLayout(arrayBuffer, archiveEntry);
        const structures = await prepareWordStructures(arrayBuffer, archiveEntry, importedPageLayout.layouts);
        const converted = await window.mammoth.convertToHtml({ arrayBuffer: structures.arrayBuffer }, {
          styleMap: [
            "u => u",
            "br[type='page'] => hr.adigun-imported-page-break:fresh",
            "p.Caption => p.adigun-imported-caption:fresh",
            "p[style-name='Caption'] => p.adigun-imported-caption:fresh",
            ...Array.from({ length: 9 }, (_, index) => "p.TOC" + (index + 1) + " => ol.adigun-imported-contents > li:fresh"),
          ],
        });
        const sanitized = sanitizeDocxHtml(recoverWordStructures(recoverWordNotes(converted.value), structures.tokens));
        const revisionMapping = mapDocxRevisionsToHtml(sanitized.html, revisionCounts?.paragraphs);
        const commentTargetText = new DOMParser().parseFromString("<main>" + revisionMapping.html + "</main>", "text/html").querySelector("main")?.textContent || "";
        const importedCommentData = await readDocxReviewComments(arrayBuffer, archiveEntry, commentTargetText);
        if (revisionMapping.html.length > 12 * 1024 * 1024) throw new Error("The editable document exceeds the 12 MB safety limit.");
        if (!(await flushActiveDocument())) { notify("Save the open document before importing another file."); return; }
        if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = undefined; }
        $("#pdf-frame")?.remove();
        activePdfFile = undefined;
        activeId = crypto.randomUUID();
        activeDocumentKind = "document";
        applyPageLayout({ ...(importedPageLayout.layout || defaultPageLayout), header: importedPageLayout.header, footer: importedPageLayout.footer, pageNumbers: importedPageLayout.pageNumbers });
        reviewComments = normalizeReviewComments(importedCommentData.comments);
        showReviewPanel(false);
        setTitle(file.name.replace(/\.docx$/i, "") || file.name);
        registerOpenDocumentTab({ id: activeId, title: title(), kind: "document" });
        $("#file-kind").textContent = "DOCX imported · editable structure";
        $("#editor-card").classList.remove("pdf-preview", "landing");
        editor.hidden = false;
        setWorkspaceMode("document");
        $("#export-html").lastElementChild.textContent = "Export HTML";
        setDocumentContent(revisionMapping.html || "<p><br></p>");
        countWords();
        const hasImportedRevisions = revisionMapping.preserved.insertions + revisionMapping.preserved.deletions > 0;
        if (hasImportedRevisions || reviewComments.length) {
          activeTab = "review";
          renderRibbon();
          showReviewPanel(true);
        } else renderTrackedChanges();
        saveDocument();
        const warningCount = converted.messages.filter((message) => message.type === "warning").length;
        const notes = [];
        if (structures.omittedSections) notes.push("Only next-page section breaks can be imported");
        if (warningCount) notes.push(`${warningCount} Word compatibility warning${warningCount === 1 ? "" : "s"}`);
        if (sanitized.removed) notes.push(`${sanitized.removed} unsupported or unsafe item${sanitized.removed === 1 ? "" : "s"} omitted`);
        const revisionWarning = sourceRevisionLossWarning(revisionCounts, false, revisionMapping.preserved);
        if (revisionWarning) notes.push(revisionWarning);
        if (importedPageLayout.unreadable) notes.push("Word page setup could not be read; new-document defaults were used");
        else if (importedPageLayout.unsupported) notes.push("Some custom, mixed, or advanced Word page settings were not fully imported");
        if (importedCommentData.unreadable) notes.push("Word comments could not be read");
        else if (importedCommentData.omitted) notes.push(importedCommentData.omitted + " Word comment" + (importedCommentData.omitted === 1 ? "" : "s") + " could not be imported because the anchor or text is missing, unsupported, or unmatched");
        notify(notes.length ? `DOCX imported. ${notes.join("; ")}. Layout and advanced formatting may differ.` : "DOCX imported as editable structure. Word page layout and advanced formatting may differ.");
      } catch (error) { notify(`Could not import this Word document: ${error.message}`); }
      return;
    }
    const isPdf = extension === "pdf" || file.type === "application/pdf";
    const isHtml = extension === "html" || extension === "htm";
    let importedText = "";
    if (!isPdf) {
      try { importedText = await file.text(); }
      catch { notify("Could not read this file. Check that it is available on this device and try again."); return; }
    }
    if (!(await flushActiveDocument())) { notify("Save the open document before importing another file."); return; }
    if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = undefined; }
    $("#pdf-frame")?.remove();
    activePdfFile = undefined;
    activeId = crypto.randomUUID();
    activeDocumentKind = isPdf ? "pdf" : "document";
    applyPageLayout();
    reviewComments = [];
    trackChangesEnabled = false;
    updateRibbonSelection();
    showReviewPanel(false);
    setTitle(file.name.replace(/\.[^.]+$/, "") || file.name);
    registerOpenDocumentTab(activeDocumentKind === "pdf"
      ? { id: activeId, title: title(), kind: "pdf", file }
      : { id: activeId, title: title(), kind: "document" });
    $("#file-kind").textContent = isPdf ? "PDF preview · original file" : isHtml ? "HTML imported as editable content" : `${extension.toUpperCase()} imported as editable text`;
    $("#editor-card").classList.remove("pdf-preview");
    $("#editor-card").classList.remove("landing");
    editor.hidden = false;
    if (activeDocumentKind === "pdf") {
      setWorkspaceMode("pdf");
      activePdfFile = file;
      pdfUrl = URL.createObjectURL(file);
      editor.hidden = true;
      $("#editor-card").classList.add("pdf-preview");
      const oldFrame = $("#pdf-frame");
      if (oldFrame) oldFrame.remove();
      const frame = document.createElement("iframe");
      frame.id = "pdf-frame";
      frame.title = `PDF preview: ${file.name}`;
      frame.src = `${pdfUrl}#toolbar=1&navpanes=0`;
      $("#editor-card").insertBefore(frame, $(".page-footer"));
      $("#word-count").textContent = "PDF preview";
      $("#page-count").textContent = "Original PDF";
      $("#insight-words").textContent = "—";
      $("#insight-characters").textContent = "—";
      $("#insight-reading").textContent = "—";
      $("#export-html").lastElementChild.textContent = "Download PDF";
      $(".ribbon-tabs").hidden = true;
      ribbon.hidden = true;
      notify("PDF opened in your browser's viewer.");
      return;
    }
    setWorkspaceMode("document");
    $("#export-html").lastElementChild.textContent = "Export HTML";
    const html = isHtml ? sanitizeDocxHtml(importedText, { fullPage: true }).html :
      importedText.split(/\r?\n/).map((line) => `<p>${escapeHTML(line) || "<br>"}</p>`).join("");
    setDocumentContent(html || "<p><br></p>");
    countWords();
    saveDocument();
    notify(isHtml ? "HTML opened. Supported formatting is saved in this browser." : "File opened. Imported text is saved in this browser.");
  }

  function setZoom(next) {
    zoom = Math.max(70, Math.min(150, next));
    editor.style.zoom = `${zoom}%`;
    pageCanvasDimensions = "";
    applyPaperCanvasMinimumHeight();
    $("#zoom-value").textContent = `${zoom}%`;
  }

  function fitToWidth() {
    if (!canPrintDocument()) return;
    const container = editor.closest(".editor-card");
    if (!container) return;
    const previousZoom = editor.style.zoom;
    editor.style.zoom = "100%";
    const pageWidth = editor.getBoundingClientRect().width;
    const { paddingLeft, paddingRight } = getComputedStyle(container);
    const availableWidth = container.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
    editor.style.zoom = previousZoom;
    if (!pageWidth || !availableWidth) return;
    setZoom(Math.round((availableWidth / pageWidth) * 100));
  }

  function renderRibbon() {
    ribbon.replaceChildren();
    ribbon.classList.toggle("home-ribbon", activeTab === "home");
    const groupLabels = {
      format: ["Character formatting", "Alignment"],
      file: ["Document", "Download", "Print"],
      insert: ["Equation", "Links", "Page content", "Table editing"],
      layout: ["Section break", "Section setup", "Page setup"],
      references: ["Outline", "Table of contents", "Notes"],
      review: ["Changes and comments", "Proofing"],
      view: ["Zoom", "Workspace tools"],
    };
    const [type, colors, spacing, emphasis, lists, indents, alignment] = toolsets.home;
    const [font, textStyle, size] = type;
    const [bold, italic, underline, ...otherEmphasis] = emphasis;
    const groups = activeTab === "home" ? [
      { label: "Text", rows: [[textStyle, font, size], [bold, italic, underline, ...colors, ...otherEmphasis]] },
      { label: "Clipboard", rows: [[{ label: "Paste", action: "clipboard-paste", icon: "▣ Paste", shortcut: "Control+V Meta+V" }, { label: "Format Painter", action: "format-painter", icon: "Format Painter" }], [{ label: "Cut selection", action: "clipboard-cut", icon: "✂ Cut", shortcut: "Control+X Meta+X" }, { label: "Copy selection", action: "clipboard-copy", icon: "▤ Copy", shortcut: "Control+C Meta+C" }, { label: "Paste as plain text", action: "clipboard-paste-plain", icon: "Paste text" }]] },
      { label: "Paragraph", rows: [[...lists, ...indents], [...alignment, ...spacing]] },
      { label: "Styles", rows: [
        [
          { label: "Normal", action: "style-preset", style: "p", icon: "Normal" },
          { label: "Heading 1", action: "style-preset", style: "h1", icon: "Heading 1" },
          { label: "Heading 2", action: "style-preset", style: "h2", icon: "Heading 2" },
        ], [
          { label: "Heading 3", action: "style-preset", style: "h3", icon: "Heading 3" },
          { label: "Heading 4", action: "style-preset", style: "h4", icon: "Heading 4" },
          { label: "Heading 5", action: "style-preset", style: "h5", icon: "Heading 5" },
          { label: "Heading 6", action: "style-preset", style: "h6", icon: "Heading 6" },
        ],
      ] },
      { label: "Editing", rows: [[{ label: "Find and replace", action: "find", icon: "⌕ Find & replace" }], [{ label: "Fit to page width", action: "zoom-fit", icon: "↔ Fit width" }]] },
    ] : toolsets[activeTab].map((group, index) => ({ label: groupLabels[activeTab][index], rows: [group] }));
    for (const { label, rows } of groups) {
      const section = document.createElement("div");
      section.className = "tool-group";
      if (label) {
        section.setAttribute("role", "group");
        section.setAttribute("aria-label", label);
      }
      for (const group of rows) {
        const row = document.createElement("div");
        row.className = "tool-row";
        renderRibbonRow(group, row);
        section.append(row);
      }
      if (activeTab === "home") {
        const caption = document.createElement("span");
        caption.className = "tool-group-caption";
        caption.textContent = label;
        caption.setAttribute("aria-hidden", "true");
        section.append(caption);
      }
      ribbon.append(section);
    }
    const groupPicker = $("#studio-ribbon-groups");
    if (groupPicker) {
      groupPicker.hidden = false;
      groupPicker.replaceChildren(new Option("More…", ""), ...groups.map(group => new Option(group.label)));
    }
    updateRibbonSelection();
  }

  $("#studio-ribbon-groups")?.addEventListener("change", event => {
    const picker = event.currentTarget;
    const group = [...ribbon.querySelectorAll("[role=group]")].find(item => item.getAttribute("aria-label") === picker.value);
    picker.value = "";
    if (!group) return;
    group.querySelector("button:not(:disabled),select:not(:disabled),input:not(:disabled)")?.focus({ preventScroll: true });
    group.scrollIntoView({ inline: "start", block: "nearest" });
  });

  function renderRibbonRow(group, row) {
    for (const tool of group) {
      let control;
      if (tool.select) {
        control = document.createElement("select");
        control.className = "tool-select";
        control.dataset.tool = tool.select;
        control.setAttribute("aria-label", tool.label);
        for (const [value, label] of tool.options) {
          const option = document.createElement("option"); option.value = value; option.textContent = label; control.append(option);
        }
        if (tool.select === "paper") control.value = paperSize;
        if (tool.select === "margins") control.value = pageMargins;
        control.addEventListener("change", () => {
          if (tool.select === "font" && control.value) runCommand("fontName", control.value);
          if (tool.select === "text-color" && control.value) runCommand("foreColor", control.value);
          if (tool.select === "highlight-color" && control.value) runCommand("hiliteColor", control.value);
          if (tool.select === "line-spacing") applyParagraphSpacing("line", control.value);
          if (tool.select === "paragraph-spacing") applyParagraphSpacing("paragraph", control.value);
          if (tool.select === "block") runCommand("formatBlock", `<${control.value}>`);
          if (tool.select === "size") runCommand("fontSize", control.value);
          if (tool.select === "paper") setPaper(control.value);
          if (tool.select === "margins") setPageMargins(control.value);
        });
      } else {
        control = document.createElement("button");
        control.type = "button"; control.className = "tool-button"; control.dataset.action = tool.action; control.textContent = tool.action === "orientation" && pageOrientation === "landscape" ? "▭ Landscape" : tool.icon; control.title = tool.title || tool.label; control.setAttribute("aria-label", tool.label);
        if (tool.shortcut) control.setAttribute("aria-keyshortcuts", tool.shortcut);
        if (tool.style) {
          control.dataset.stylePreset = tool.style;
          control.setAttribute("aria-pressed", "false");
          control.addEventListener("pointerdown", (event) => event.preventDefault());
        }
        if (tool.action.startsWith("clipboard-") || tool.action === "format-painter") control.addEventListener("pointerdown", (event) => event.preventDefault());
        if (tool.pressed || ["page-numbers", "track-changes"].includes(tool.action)) control.setAttribute("aria-pressed", tool.action === "page-numbers" ? String(pageNumbersEnabled) : tool.action === "track-changes" ? String(trackChangesEnabled) : "false");
        if (tool.action === "indent-ruler") {
          control.setAttribute("aria-pressed", String(showIndentRuler));
          control.setAttribute("aria-controls", "document-ruler");
        }
        control.addEventListener("click", () => runTool(tool.action, control));
      }
      row.append(control);
    }
  }

  function imageAtSelection(selection = window.getSelection()) {
    if (!selection?.rangeCount) return null;
    for (const node of [selection.focusNode, selection.anchorNode]) {
      const element = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
      const image = element?.matches("img") ? element : element?.closest("img");
      if (image && editor.contains(image)) return image;
    }
    const range = selection.getRangeAt(0);
    if (range.collapsed && range.startContainer?.childNodes) {
      const adjacent = range.startContainer.childNodes[range.startOffset] || range.startContainer.childNodes[range.startOffset - 1];
      if (adjacent?.nodeName === "IMG" && editor.contains(adjacent)) return adjacent;
    }
    if (!range.collapsed) {
      const images = [...editor.querySelectorAll("img")].filter((image) => range.intersectsNode(image));
      if (images.length === 1) return images[0];
    }
    return null;
  }

  function updateHistoryAvailability() {
    const canUndo = liveEditor ? liveEditor.can().undo() : typeof document.queryCommandEnabled === "function" && document.queryCommandEnabled("undo");
    const canRedo = liveEditor ? liveEditor.can().redo() : typeof document.queryCommandEnabled === "function" && document.queryCommandEnabled("redo");
    $("#undo").disabled = !canUndo;
    $("#redo").disabled = !canRedo;
  }

  function updateRibbonSelection() {
    updateHistoryAvailability();
    const painterButton = ribbon.querySelector('[data-action="format-painter"]');
    if (painterButton) {
      painterButton.disabled = !liveEditor;
      painterButton.setAttribute("aria-pressed", String(Boolean(formatPainter)));
    }
    for (const button of ribbon.querySelectorAll('[data-action="clipboard-cut"], [data-action="clipboard-copy"]')) {
      button.disabled = !liveEditor || liveEditor.state.selection.empty;
    }
    const selection = window.getSelection();
    const focusNode = selection?.focusNode || selection?.anchorNode;
    const anchorNode = selection?.anchorNode;
    const inEditor = (node) => node && (node === editor || editor.contains(node));
    const selectedWords = $("#selection-word-count");
    const count = !selection?.isCollapsed && inEditor(focusNode) && inEditor(anchorNode) && editor.contentEditable === "true"
      ? wordTotal(selection.toString()) : 0;
    selectedWords.hidden = !count;
    selectedWords.textContent = count ? `${count} selected` : "";
    const selectionImage = imageAtSelection(selection);
    if (selectionImage) activeImage = selectionImage;
    else if (document.activeElement === editor) activeImage = null;
    if (activeImage && !editor.contains(activeImage)) activeImage = null;
    const imagePropertiesButton = ribbon.querySelector('.tool-button[data-action="image-properties"]');
    if (imagePropertiesButton) imagePropertiesButton.disabled = !activeImage;
    const tableCell = selectedTableCell();
    for (const button of ribbon.querySelectorAll('.tool-button[data-action^="table-"]')) button.disabled = !tableCell;
    const trackingButton = ribbon.querySelector('.tool-button[data-action="track-changes"]');
    if (trackingButton) trackingButton.setAttribute("aria-pressed", String(trackChangesEnabled));
    if (tableCell) {
      const table = tableCell.closest("table");
      const rows = table ? [...table.querySelectorAll("tr")].filter((item) => item.closest("table") === table) : [];
      const deleteRowButton = ribbon.querySelector('.tool-button[data-action="table-row-delete"]');
      const deleteColumnButton = ribbon.querySelector('.tool-button[data-action="table-column-delete"]');
      const verticalMerges = hasVerticalMerges(table);
      for (const action of ["table-row-above", "table-row-below", "table-column-left", "table-column-right", "table-row-delete", "table-column-delete"]) {
        const button = ribbon.querySelector('.tool-button[data-action="' + action + '"]');
        if (button) button.disabled = verticalMerges;
      }
      if (deleteRowButton) deleteRowButton.disabled = verticalMerges || rows.length <= 1;
      if (deleteColumnButton) deleteColumnButton.disabled = verticalMerges || rows.some((row) => row.cells.length - (tableCell.cellIndex < row.cells.length ? 1 : 0) < 1);
      const mergeButton = ribbon.querySelector('.tool-button[data-action="table-merge"]');
      if (mergeButton) mergeButton.disabled = selectedTableCells().length < 2;
      const verticalMergeButton = ribbon.querySelector('.tool-button[data-action="table-merge-vertical"]');
      if (verticalMergeButton) verticalMergeButton.disabled = selectedVerticalTableCells().length < 2;
      const splitButton = ribbon.querySelector('.tool-button[data-action="table-split"]');
      if (splitButton) splitButton.disabled = (Number(tableCell.getAttribute("colspan")) || 1) <= 1 && (Number(tableCell.getAttribute("rowspan")) || 1) <= 1;
    }
    updateParagraphRuler();
    if (!inEditor(focusNode) && !inEditor(anchorNode)) return;
    const contextNode = inEditor(focusNode) ? focusNode : anchorNode;
    const focusElement = contextNode.nodeType === Node.ELEMENT_NODE ? contextNode : contextNode.parentElement;
    const block = focusElement?.closest("h1,h2,h3,h4,h5,h6,p,li,th,td,blockquote,pre");
    const tag = block?.tagName.toLowerCase();
    const paragraphStyle = /^h[1-6]$/.test(tag || "") ? tag : "p";
    const blockSelect = ribbon.querySelector("[data-tool=block]");
    if (blockSelect) blockSelect.value = paragraphStyle;
    for (const button of ribbon.querySelectorAll("[data-style-preset]")) {
      button.setAttribute("aria-pressed", String(button.dataset.stylePreset === paragraphStyle));
    }
    const familySelect = ribbon.querySelector("[data-tool=font]");
    const fontNode = focusElement?.closest("span[data-font-family],font[face]");
    const fontFamily = supportedFontFamily(fontNode?.getAttribute("data-font-family") || fontNode?.getAttribute("face") || document.queryCommandValue("fontName"));
    if (familySelect) familySelect.value = fontFamily;
    const textColorSelect = ribbon.querySelector("[data-tool=text-color]");
    const textColorNode = focusElement?.closest("[data-text-color],font[color]");
    const currentTextColor = supportedColor(textColorNode?.getAttribute("data-text-color") || textColorNode?.getAttribute("color") || textColorNode?.style?.color || document.queryCommandValue("foreColor"));
    if (textColorSelect) textColorSelect.value = currentTextColor;
    const highlightColorSelect = ribbon.querySelector("[data-tool=highlight-color]");
    const highlightNode = focusElement?.closest("[data-highlight-color],span[style*='background-color']");
    const currentHighlight = supportedColor(highlightNode?.getAttribute("data-highlight-color") || highlightNode?.style?.backgroundColor || document.queryCommandValue("hiliteColor"));
    if (highlightColorSelect) highlightColorSelect.value = currentHighlight;
    const lineSpacingSelect = ribbon.querySelector("[data-tool=line-spacing]");
    if (lineSpacingSelect) lineSpacingSelect.value = block?.getAttribute("data-line-spacing") || "";
    const paragraphSpacingSelect = ribbon.querySelector("[data-tool=paragraph-spacing]");
    if (paragraphSpacingSelect) paragraphSpacingSelect.value = block?.getAttribute("data-paragraph-spacing") || "";
    const indentLevels = selectedParagraphBlocks().map((item) => Number(item.getAttribute("data-indent-level")) || 0);
    const outdentButton = ribbon.querySelector('.tool-button[data-action="outdent"]');
    const indentButton = ribbon.querySelector('.tool-button[data-action="indent"]');
    if (outdentButton) outdentButton.disabled = !indentLevels.some((level) => level > 0);
    if (indentButton) indentButton.disabled = !indentLevels.some((level) => level < 4);
    const fontSelect = ribbon.querySelector("[data-tool=size]");
    const fontSize = liveEditor?.getAttributes("textStyle").fontSize || document.queryCommandValue("fontSize");
    if (fontSelect && [...fontSelect.options].some((option) => option.value === fontSize)) fontSelect.value = fontSize;
    for (const action of ["bold", "italic", "underline", "strikeThrough"]) {
      const button = ribbon.querySelector('.tool-button[data-action=' + action + ']');
      const mark = action === "strikeThrough" ? "strike" : action;
      const pressed = liveEditor ? liveEditor.isActive(mark) : document.queryCommandState(action);
      if (button) button.setAttribute("aria-pressed", String(pressed));
    }
    for (const [action, selector, list] of [["insertUnorderedList", "ul:not([data-type=taskList])", "bulletList"], ["insertOrderedList", "ol", "orderedList"], ["taskList", "ul[data-type=taskList]", "taskList"]]) {
      const button = ribbon.querySelector('.tool-button[data-action=' + action + ']');
      const pressed = liveEditor ? liveEditor.isActive(list) : Boolean(focusElement?.closest(selector));
      if (button) button.setAttribute("aria-pressed", String(pressed));
    }
    const alignmentTarget = block || editor;
    const textAlign = getComputedStyle(alignmentTarget).textAlign;
    const direction = getComputedStyle(alignmentTarget).direction;
    const alignments = {
      justifyLeft: textAlign === "left" || (textAlign === "start" && direction !== "rtl"),
      justifyCenter: textAlign === "center",
      justifyFull: textAlign === "justify",
      justifyRight: textAlign === "right" || (textAlign === "start" && direction === "rtl"),
    };
    for (const [action, pressed] of Object.entries(alignments)) {
      const button = ribbon.querySelector('.tool-button[data-action=' + action + ']');
      if (button) button.setAttribute("aria-pressed", String(pressed));
    }
  }

  function tableGridRows(table) {
    const rows = [...table.querySelectorAll("tr")].filter((row) => row.closest("table") === table);
    const occupied = rows.map(() => new Map());
    const layouts = [];
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
      const entries = [];
      let column = 0;
      for (const cell of rows[rowIndex].cells) {
        const span = Math.max(1, Number(cell.getAttribute("colspan")) || 1);
        while (Array.from({ length: span }, (_, offset) => column + offset).some((slot) => occupied[rowIndex].has(slot))) column++;
        const rowSpan = Math.max(1, Number(cell.getAttribute("rowspan")) || 1);
        entries.push({ cell, start: column, span, rowSpan });
        for (let down = rowIndex; down < Math.min(rows.length, rowIndex + rowSpan); down++) {
          for (let across = column; across < column + span; across++) occupied[down].set(across, cell);
        }
        column += span;
      }
      layouts.push({ row: rows[rowIndex], entries });
    }
    return layouts;
  }

  function hasVerticalMerges(table) {
    return tableGridRows(table).some((layout) => layout.entries.some((entry) => entry.rowSpan > 1));
  }

  function selectedTableCell() {
    const selection = window.getSelection();
    const node = selection?.focusNode || selection?.anchorNode;
    const element = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
    const cell = element?.closest("th,td");
    return cell && editor.contains(cell) ? cell : null;
  }

  function selectedTableCells() {
    const selection = window.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return [];
    const range = selection.getRangeAt(0);
    const cellFor = (node) => {
      const element = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
      const cell = element?.closest("th,td");
      return cell && editor.contains(cell) ? cell : null;
    };
    const startCell = cellFor(range.startContainer);
    const endCell = cellFor(range.endContainer);
    if (!startCell || !endCell || startCell.closest("table") !== endCell.closest("table") || startCell.parentElement !== endCell.parentElement) return [];
    const firstIndex = startCell.cellIndex;
    const lastIndex = endCell.cellIndex;
    if (lastIndex <= firstIndex) return [];
    const cells = [...startCell.parentElement.cells].slice(firstIndex, lastIndex + 1);
    if (cells.length < 2 || cells.some((cell) => !range.intersectsNode(cell) || cell.rowSpan > 1)) return [];
    return cells;
  }

  function selectedVerticalTableCells() {
    const selection = window.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return [];
    const range = selection.getRangeAt(0);
    const cellFor = (node) => {
      const element = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
      const cell = element?.closest("th,td");
      return cell && editor.contains(cell) ? cell : null;
    };
    const startCell = cellFor(range.startContainer);
    const endCell = cellFor(range.endContainer);
    const table = startCell?.closest("table");
    if (!table || table !== endCell?.closest("table")) return [];
    const layouts = tableGridRows(table);
    const firstRow = layouts.findIndex((layout) => layout.row === startCell.parentElement);
    const lastRow = layouts.findIndex((layout) => layout.row === endCell.parentElement);
    if (firstRow < 0 || lastRow <= firstRow) return [];
    const first = layouts[firstRow].entries.find((entry) => entry.cell === startCell);
    const last = layouts[lastRow].entries.find((entry) => entry.cell === endCell);
    if (!first || !last || first.start !== last.start || first.span !== 1 || last.span !== 1 || first.rowSpan !== 1 || last.rowSpan !== 1) return [];
    const cells = [];
    for (let rowIndex = firstRow; rowIndex <= lastRow; rowIndex++) {
      const matches = layouts[rowIndex].entries.filter((entry) => entry.start === first.start);
      if (matches.length !== 1 || matches[0].span !== 1 || matches[0].rowSpan !== 1 || !range.intersectsNode(matches[0].cell)) return [];
      cells.push(matches[0].cell);
    }
    return cells.length > 1 ? cells : [];
  }

  function selectedParagraphBlocks() {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !editor.contains(selection.anchorNode)) return [];
    const range = selection.getRangeAt(0);
    const focusNode = selection.focusNode || selection.anchorNode;
    return [...editor.querySelectorAll("p,h1,h2,h3,h4,h5,h6,li,th,td")].filter((block) => range.collapsed ? block.contains(focusNode) : range.intersectsNode(block));
  }

  function setParagraphIndent(level) {
    const selection = window.getSelection();
    const hasEditorSelection = Boolean(selection?.rangeCount && editor.contains(selection.anchorNode));
    const blocks = (hasEditorSelection ? selectedParagraphBlocks() : paragraphRulerBlocks)
      .filter((block) => editor.contains(block));
    const range = hasEditorSelection ? selection.getRangeAt(0).cloneRange() : paragraphRulerRange?.cloneRange();
    if (!blocks.length || !range) {
      notify("Place the cursor in a paragraph or select paragraph text first.");
      return;
    }
    const indentLevel = Math.max(0, Math.min(4, Math.round(Number(level) || 0)));
    if (typeof liveEditor !== "undefined" && liveEditor && updateLiveParagraphAttributes(blocks, () => ({ indentLevel: indentLevel ? String(indentLevel) : null }))) {
      paragraphRulerBlocks = blocks;
      paragraphRulerRange = range;
      liveEditor.view.focus();
      updateParagraphRuler();
      updateRibbonSelection();
      countWords();
      saveDocument();
      return;
    }
    for (const block of blocks) {
      if (indentLevel) {
        block.setAttribute("data-indent-level", String(indentLevel));
        block.style.marginLeft = `${indentLevel * 36}pt`;
      } else {
        block.removeAttribute("data-indent-level");
        block.style.marginLeft = "";
      }
    }
    paragraphRulerBlocks = blocks;
    paragraphRulerRange = range;
    editor.focus();
    selection.removeAllRanges();
    if (editor.contains(range.startContainer) && editor.contains(range.endContainer)) selection.addRange(range);
    updateRibbonSelection();
    countWords();
    saveDocument();
  }

  function updateParagraphRuler() {
    const ruler = $("#paragraph-indent-ruler");
    if (!ruler) return;
    const selection = window.getSelection();
    if (editor.contentEditable === "true" && selection?.rangeCount && editor.contains(selection.anchorNode)) {
      const selectedBlocks = selectedParagraphBlocks();
      if (selectedBlocks.length) {
        paragraphRulerBlocks = selectedBlocks;
        paragraphRulerRange = selection.getRangeAt(0).cloneRange();
      }
    }
    const blocks = editor.contentEditable === "true" ? paragraphRulerBlocks.filter((block) => editor.contains(block)) : [];
    const levels = blocks.map((block) => Number(block.getAttribute("data-indent-level")) || 0);
    ruler.disabled = !levels.length;
    const mixed = levels.some((level) => level !== levels[0]);
    const level = levels.length ? Math.max(0, Math.min(4, Math.round(levels.reduce((sum, value) => sum + value, 0) / levels.length))) : 0;
    ruler.value = String(level);
    ruler.setAttribute("aria-valuetext", mixed ? "Mixed paragraph indents" : `${level * 0.5} inches`);
    $("#paragraph-indent-value").textContent = mixed ? "Mixed" : `${level * 0.5} in`;
    ruler.dataset.mixed = String(mixed);
  }

  function updateLiveParagraphAttributes(blocks, attributesForBlock) {
    if (!liveEditor) return false;
    const attributesByElement = new Map(blocks.map((block) => [block, attributesForBlock(block)]));
    const transaction = liveEditor.state.tr;
    let updated = 0;
    liveEditor.state.doc.descendants((node, position) => {
      const attributes = attributesByElement.get(liveEditor.view.nodeDOM(position));
      if (!attributes || !node.isBlock) return;
      transaction.setNodeMarkup(position, undefined, { ...node.attrs, ...attributes });
      updated += 1;
    });
    if (!updated) return false;
    liveEditor.view.dispatch(transaction);
    return true;
  }

  function applyParagraphIndent(amount) {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !editor.contains(selection.anchorNode)) {
      notify("Place the cursor in a paragraph or select paragraph text first.");
      return;
    }
    const range = selection.getRangeAt(0).cloneRange();
    const blocks = selectedParagraphBlocks();
    if (!blocks.length) {
      notify("Place the cursor in a paragraph or select paragraph text first.");
      return;
    }
    if (typeof liveEditor !== "undefined" && liveEditor) {
      updateLiveParagraphAttributes(blocks, (block) => {
        const current = Number(block.getAttribute("data-indent-level")) || 0;
        const next = Math.max(0, Math.min(4, current + amount));
        return { indentLevel: next ? String(next) : null };
      });
      updateRibbonSelection();
      countWords();
      saveDocument();
      return;
    }
    for (const block of blocks) {
      const current = Number(block.getAttribute("data-indent-level")) || 0;
      const next = Math.max(0, Math.min(4, current + amount));
      if (next) { block.setAttribute("data-indent-level", String(next)); block.style.marginLeft = `${next * 36}pt`; }
      else { block.removeAttribute("data-indent-level"); block.style.marginLeft = ""; }
    }
    editor.focus();
    selection.removeAllRanges();
    selection.addRange(range);
    updateRibbonSelection();
    countWords();
    saveDocument();
  }

  function applyParagraphSpacing(kind, value) {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !editor.contains(selection.anchorNode)) {
      notify("Place the cursor in a paragraph or select paragraph text first.");
      return;
    }
    const range = selection.getRangeAt(0).cloneRange();
    const focusNode = selection.focusNode || selection.anchorNode;
    const selector = "p,h1,h2,h3,h4,h5,h6,li,th,td";
    const blocks = [...editor.querySelectorAll(selector)].filter((block) => range.collapsed ? block.contains(focusNode) : range.intersectsNode(block));
    if (!blocks.length) {
      notify("Place the cursor in a paragraph or select paragraph text first.");
      return;
    }
    if (typeof liveEditor !== "undefined" && liveEditor) {
      const attribute = kind === "line" ? "lineSpacing" : "paragraphSpacing";
      updateLiveParagraphAttributes(blocks, () => ({ [attribute]: value === "" ? null : value }));
      updateRibbonSelection();
      countWords();
      saveDocument();
      return;
    }
    for (const block of blocks) {
      if (kind === "line") {
        if (value === "") { block.removeAttribute("data-line-spacing"); block.style.lineHeight = ""; }
        else { block.setAttribute("data-line-spacing", value); block.style.lineHeight = value; }
      } else if (value === "") {
        block.removeAttribute("data-paragraph-spacing"); block.style.marginBottom = "";
      } else {
        block.setAttribute("data-paragraph-spacing", value); block.style.marginBottom = `${value}pt`;
      }
    }
    editor.focus();
    selection.removeAllRanges();
    selection.addRange(range);
    updateRibbonSelection();
    countWords();
    saveDocument();
  }

  function runLiveEditorCommand(command, value) {
    if (!liveEditor) return null;
    const chain = liveEditor.chain().focus();
    switch (command) {
      case "bold": return chain.toggleBold().run();
      case "italic": return chain.toggleItalic().run();
      case "underline": return chain.toggleUnderline().run();
      case "strikeThrough": return chain.toggleStrike().run();
      case "insertUnorderedList": return chain.toggleBulletList().run();
      case "taskList": return chain.toggleTaskList().run();
      case "insertOrderedList": return chain.toggleOrderedList().run();
      case "justifyLeft": return chain.setTextAlign("left").run();
      case "justifyCenter": return chain.setTextAlign("center").run();
      case "justifyRight": return chain.setTextAlign("right").run();
      case "justifyFull": return chain.setTextAlign("justify").run();
      case "removeFormat": return chain.unsetAllMarks().run();
      case "createLink": return chain.setLink({ href: value }).run();
      case "unlink": return chain.unsetLink().run();
      case "undo": return chain.undo().run();
      case "redo": return chain.redo().run();
      case "insertText": return chain.insertContent(value).run();
      case "insertHTML": return chain.insertContent(value).run();
      case "fontName": return chain.setMark("textStyle", { fontFamily: value }).run();
      case "fontSize": return ["11pt", "14pt", "18pt", "24pt"].includes(String(value)) ? chain.setMark("textStyle", { fontSize: String(value) }).run() : null;
      case "foreColor": return chain.setMark("textStyle", { textColor: value }).run();
      case "hiliteColor": return chain.setMark("textStyle", { highlightColor: value }).run();
      case "formatBlock": {
        const tag = String(value || "").replace(/[<>/]/g, "").toLowerCase();
        if (/^h[1-6]$/.test(tag)) return chain.setHeading({ level: Number(tag.slice(1)) }).run();
        if (tag === "p") return chain.setParagraph().run();
        return null;
      }
      default: return null;
    }
  }

  function runCommand(command, value) {
    const liveResult = runLiveEditorCommand(command, value);
    if (liveResult !== null) {
      updateRibbonSelection();
      countWords();
      saveDocument();
      return;
    }
    editor.focus();
    document.execCommand(command, false, value || null);
    updateRibbonSelection();
    countWords(); saveDocument();
  }

  function updateTableOfContents() {
    if (!liveEditor) return;
    const headings = editorOutlineHeadings().filter((heading) => heading.textContent.trim()).map(outlineHeadingText);
    if (!headings.length) { notify("Add a heading before inserting a table of contents."); return; }
    const list = {
      type: "orderedList",
      attrs: { generatedToc: true },
      content: headings.map((text) => ({
        type: "listItem",
        content: [{ type: "paragraph", content: [{ type: "text", text }] }],
      })),
    };
    const { doc, schema, tr } = liveEditor.state;
    const positions = [];
    doc.descendants((node, position) => {
      if (node.type.name !== "orderedList" || !node.attrs.generatedToc) return true;
      positions.push({ from: position, to: position + node.nodeSize });
      return false;
    });
    if (!positions.length) {
      const inserted = liveEditor.chain().focus().insertContentAt(liveEditor.state.selection.to, list).run();
      if (inserted) {
        countWords();
        saveDocument();
        notify("Table of contents inserted. Run the command again to refresh it after changing headings.");
      } else notify("Place the cursor in a document paragraph to insert the table of contents.");
      return;
    }
    const [first, ...continuations] = positions;
    for (const { from, to } of continuations.reverse()) tr.delete(from, to);
    tr.replaceWith(first.from, first.to, schema.nodeFromJSON(list));
    liveEditor.view.dispatch(tr);
    countWords();
    saveDocument();
    notify("Table of contents refreshed.");
  }

  const captionDialog = $("#caption-dialog");
  const captionForm = captionDialog.querySelector("form");
  function selectedCaption() {
    const { $from, $to } = liveEditor.state.selection;
    return $from.sameParent($to) && $from.parent.type.name === "paragraph" && $from.parent.attrs.caption
      ? { node: $from.parent, from: $from.start(), to: $from.end() } : null;
  }
  for (const button of captionForm.querySelectorAll("[data-caption-prefix]")) {
    button.addEventListener("click", () => {
      const label = button.dataset.captionPrefix;
      const prefix = new RegExp(`^${label} (\\d{1,6})[.:](?:\\s|$)`, "i");
      let highest = 0;
      for (const paragraph of editor.querySelectorAll('p[data-caption="true"]')) {
        const match = prefix.exec(paragraph.textContent.trim());
        if (match) highest = Math.max(highest, Number(match[1]));
      }
      const field = captionForm.elements.caption;
      const description = field.value.trim().replace(/^(?:Figure|Table) \d{1,6}[.:](?:\s+|$)/i, "");
      const existing = selectedCaption();
      const existingNumber = existing && prefix.exec(existing.node.textContent.trim());
      const number = existingNumber?.[1] ?? highest + 1;
      field.value = (`${label} ${number}. ` + description).slice(0, field.maxLength);
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
    });
  }
  captionForm.querySelector("[data-close]").addEventListener("click", () => captionDialog.close());
  captionForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = captionForm.elements.caption.value.trim();
    if (!text || !liveEditor?.isEditable) return;
    const existing = selectedCaption();
    if (existing) {
      const { from, to, node } = existing;
      const previous = Array.from(node.textContent);
      const next = Array.from(text);
      let prefix = 0;
      let suffix = 0;
      if (node.content.size === node.textContent.length) {
        while (prefix < Math.min(previous.length, next.length) && previous[prefix] === next[prefix]) prefix++;
        while (suffix < Math.min(previous.length, next.length) - prefix &&
            previous[previous.length - 1 - suffix] === next[next.length - 1 - suffix]) suffix++;
      }
      const start = from + previous.slice(0, prefix).join("").length;
      const end = to - previous.slice(previous.length - suffix).join("").length;
      captionDialog.close();
      if (start !== end || next.length > prefix + suffix) {
        const replacement = next.slice(prefix, next.length - suffix).join("");
        liveEditor.view.dispatch(liveEditor.state.tr.insertText(replacement, start, end));
      }
      liveEditor.view.focus();
      return;
    }
    const { $to } = liveEditor.state.selection;
    let blockDepth = $to.depth;
    while (blockDepth > 1 && $to.node(blockDepth - 1).type.name !== "documentSheet") blockDepth--;
    const position = blockDepth && $to.node(blockDepth).type.name !== "documentSheet" ? $to.after(blockDepth) : $to.pos;
    captionDialog.close();
    liveEditor.chain().focus().insertContentAt(position, { type: "paragraph", attrs: { caption: true },
      content: [{ type: "text", text }] }).run();
  });

  const symbolDialog = $("#symbol-dialog");
  const symbolForm = symbolDialog.querySelector("form");
  const symbolStatus = symbolForm.querySelector("[role=status]");
  const symbolCode = symbolForm.elements.codePoint;
  function selectedSymbol() {
    let symbol = symbolForm.elements.symbol.value;
    const code = symbolCode.value.trim();
    if (code) {
      const hex = /^(?:U\+)?([0-9a-f]{1,6})$/i.exec(code);
      const point = hex ? Number.parseInt(hex[1], 16) : -1;
      if (point < 0x20 || (point >= 0x7f && point <= 0x9f) ||
          (point >= 0xd800 && point <= 0xdfff) || point > 0x10ffff ||
          (point >= 0xfdd0 && point <= 0xfdef) || (point & 0xffff) >= 0xfffe) {
        return "";
      }
      symbol = String.fromCodePoint(point);
    }
    return symbol;
  }
  function updateSymbolPreview() {
    symbolStatus.textContent = "";
    symbolForm.elements.preview.value = selectedSymbol();
  }
  symbolCode.addEventListener("input", updateSymbolPreview);
  symbolForm.elements.symbol.addEventListener("change", updateSymbolPreview);
  symbolForm.querySelector("[data-close]").addEventListener("click", () => symbolDialog.close());
  symbolForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const symbol = selectedSymbol();
    if (!symbol) {
      symbolStatus.textContent = "Enter a Unicode character code such as U+03B1.";
      symbolCode.focus();
      return;
    }
    symbolDialog.close();
    runCommand("insertText", symbol);
  });

  const equationDialog = $("#equation-dialog");
  const equationForm = equationDialog.querySelector("form");
  const equationFields = equationForm.elements;
  const removeEquation = equationForm.querySelector("[data-remove]");
  let equationEditor;
  let equationPosition;

  function updateEquationFields() {
    const kind = equationFields.kind.value;
    equationForm.querySelector("[data-first-label]").textContent = { text: "Expression", fraction: "Numerator", power: "Base" }[kind];
    equationForm.querySelector("[data-second-label]").textContent = kind === "power" ? "Exponent" : "Denominator";
    equationFields.second.closest("label").hidden = kind === "text";
    equationFields.second.required = kind !== "text";
  }

  function openEquation(marker) {
    if (!liveEditor) return;
    equationEditor = liveEditor;
    equationPosition = undefined;
    if (marker) {
      const position = liveEditor.view.posAtDOM(marker, 0);
      equationPosition = [position, position - 1].find((index) => index >= 0 &&
        liveEditor.state.doc.nodeAt(index)?.type.name === "equation");
      if (equationPosition === undefined) return;
    }
    equationFields.kind.value = marker?.dataset.equationKind || "text";
    equationFields.first.value = marker?.dataset.equationFirst || "";
    equationFields.second.value = marker?.dataset.equationSecond || "";
    removeEquation.hidden = !marker;
    updateEquationFields();
    equationDialog.showModal();
  }

  for (const eventName of ["click", "keydown"]) editorContainer.addEventListener(eventName, (event) => {
    const marker = event.target.closest?.("[data-equation-kind]");
    if (!marker || (event.type === "keydown" && !["Enter", " "].includes(event.key))) return;
    event.preventDefault();
    openEquation(marker);
  });
  equationFields.kind.addEventListener("change", updateEquationFields);
  equationForm.querySelector("[data-close]").addEventListener("click", () => equationDialog.close());
  removeEquation.addEventListener("click", () => {
    if (liveEditor !== equationEditor || equationPosition === undefined) return;
    const { doc, tr } = liveEditor.state;
    const node = doc.nodeAt(equationPosition);
    if (node?.type.name !== "equation") return;
    liveEditor.view.dispatch(tr.delete(equationPosition, equationPosition + node.nodeSize));
    equationDialog.close();
  });
  equationForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!liveEditor || liveEditor !== equationEditor) return;
    const kind = equationFields.kind.value;
    const first = equationFields.first.value.trim();
    const second = kind === "text" ? "" : equationFields.second.value.trim();
    if (!first || (kind !== "text" && !second)) return;
    const attrs = { kind, first, second };
    if (equationPosition === undefined) {
      if (!liveEditor.chain().focus().insertContentAt(liveEditor.state.selection.to, { type: "equation", attrs }).run()) return;
    } else {
      const { doc, tr } = liveEditor.state;
      if (doc.nodeAt(equationPosition)?.type.name !== "equation") return;
      liveEditor.view.dispatch(tr.setNodeMarkup(equationPosition, undefined, attrs));
    }
    equationDialog.close();
  });

  const footnoteDialog = $("#footnote-dialog");
  const footnoteForm = footnoteDialog.querySelector("form");
  let footnotePosition;
  let footnoteEditor;
  let noteKind;

  function openFootnote(marker, kind = "footnote") {
    if (!liveEditor) return;
    footnoteEditor = liveEditor;
    footnotePosition = undefined;
    if (marker) {
      const position = liveEditor.view.posAtDOM(marker, 0);
      footnotePosition = [position, position - 1].find((index) => index >= 0 &&
        liveEditor.state.doc.nodeAt(index)?.type.name === "footnote");
      if (footnotePosition === undefined) return;
    }
    noteKind = marker?.dataset.footnoteKind === "endnote" ? "endnote" : kind;
    $("#footnote-dialog-title").textContent = noteKind === "endnote" ? "Endnote" : "Footnote";
    $("#footnote-save").textContent = `Save ${noteKind}`;
    $("#footnote-remove").textContent = `Remove ${noteKind}`;
    footnoteForm.elements.text.value = marker?.dataset.footnoteText ?? "";
    $("#footnote-remove").hidden = !marker;
    footnoteDialog.showModal();
  }

  for (const eventName of ["click", "keydown"]) editorContainer.addEventListener(eventName, (event) => {
    const marker = event.target.closest?.("[data-footnote-text]");
    if (!marker || (event.type === "keydown" && !["Enter", " "].includes(event.key))) return;
    event.preventDefault();
    openFootnote(marker);
  });
  $("#footnote-cancel").addEventListener("click", () => footnoteDialog.close());
  function finishFootnote() {
    footnoteDialog.close();
    countWords();
    saveDocument();
  }
  $("#footnote-remove").addEventListener("click", () => {
    if (liveEditor !== footnoteEditor || footnotePosition === undefined) return;
    const { doc, tr } = liveEditor.state;
    const note = doc.nodeAt(footnotePosition);
    if (note?.type.name !== "footnote") return;
    liveEditor.view.dispatch(tr.delete(footnotePosition, footnotePosition + note.nodeSize));
    finishFootnote();
  });
  footnoteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = footnoteForm.elements.text.value.trim();
    if (!text || !liveEditor || liveEditor !== footnoteEditor) return;
    if (footnotePosition === undefined) {
      const inserted = liveEditor.chain().focus().insertContentAt(liveEditor.state.selection.to, { type: "footnote", attrs: { text, kind: noteKind } }).run();
      if (!inserted) return;
    } else {
      const { doc, tr } = liveEditor.state;
      const note = doc.nodeAt(footnotePosition);
      if (note?.type.name !== "footnote") return;
      liveEditor.view.dispatch(tr.setNodeMarkup(footnotePosition, undefined, { ...note.attrs, text }));
    }
    finishFootnote();
  });

  function insertTableRow(position) {
    const activeCell = selectedTableCell();
    if (!activeCell) { notify("Place the cursor in a table cell first."); return; }
    const row = activeCell.closest("tr");
    const table = row?.closest("table");
    if (!row || !table) return;
    if (hasVerticalMerges(table)) { notify("Split vertically merged cells before changing table rows or columns."); return; }
    const rows = [...table.querySelectorAll("tr")].filter((item) => item.closest("table") === table);
    if (rows.length >= 1000) { notify("Tables are limited to 1,000 rows."); return; }
    const newRow = document.createElement("tr");
    const headerRow = row.parentElement.tagName === "THEAD" && position === "above";
    for (let index = 0; index < row.cells.length; index++) {
      const cell = document.createElement(headerRow ? "th" : "td");
      cell.innerHTML = "<p><br></p>";
      newRow.append(cell);
    }
    if (row.parentElement.tagName === "THEAD" && position === "below") {
      let body = table.tBodies[0];
      if (!body) { body = document.createElement("tbody"); table.append(body); }
      body.insertBefore(newRow, body.firstElementChild);
    } else {
      row.insertAdjacentElement(position === "above" ? "beforebegin" : "afterend", newRow);
    }
    focusTableCell(newRow.cells[0]);
    notify("Inserted a row " + position + ".");
  }

  function insertTableColumn(position) {
    const activeCell = selectedTableCell();
    if (!activeCell) { notify("Place the cursor in a table cell first."); return; }
    const row = activeCell.closest("tr");
    const table = row?.closest("table");
    if (!row || !table) return;
    if (hasVerticalMerges(table)) { notify("Split vertically merged cells before changing table rows or columns."); return; }
    const rows = [...table.querySelectorAll("tr")].filter((item) => item.closest("table") === table);
    if (rows.some((item) => item.cells.length >= 50)) { notify("Tables are limited to 50 columns."); return; }
    const targetIndex = activeCell.cellIndex + (position === "right" ? 1 : 0);
    let firstInsertedCell;
    for (const tableRow of rows) {
      const newCell = document.createElement(tableRow.parentElement.tagName === "THEAD" ? "th" : "td");
      newCell.innerHTML = "<p><br></p>";
      tableRow.insertBefore(newCell, tableRow.cells[targetIndex] || null);
      if (tableRow === row) firstInsertedCell = newCell;
    }
    if (firstInsertedCell) focusTableCell(firstInsertedCell);
    notify("Inserted a column " + position + ".");
  }

  function mergeTableCells() {
    const cells = selectedTableCells();
    if (cells.length < 2) { notify("Select adjacent cells in one row first."); return; }
    const totalSpan = cells.reduce((sum, cell) => sum + (Number(cell.getAttribute("colspan")) || 1), 0);
    if (totalSpan > 50) { notify("A merged cell cannot span more than 50 columns."); return; }
    const firstCell = cells[0];
    for (const cell of cells.slice(1)) {
      while (cell.firstChild) firstCell.append(cell.firstChild);
      cell.remove();
    }
    if (totalSpan > 1) firstCell.setAttribute("colspan", String(totalSpan));
    else firstCell.removeAttribute("colspan");
    focusTableCell(firstCell);
    notify("Merged " + cells.length + " adjacent cells.");
  }

  function mergeTableCellsVertically() {
    const cells = selectedVerticalTableCells();
    if (cells.length < 2) { notify("Select adjacent cells in one column first."); return; }
    const firstCell = cells[0];
    for (const cell of cells.slice(1)) {
      while (cell.firstChild) firstCell.append(cell.firstChild);
      cell.remove();
    }
    firstCell.setAttribute("rowspan", String(cells.length));
    focusTableCell(firstCell);
    notify("Merged " + cells.length + " cells vertically.");
  }

  function splitTableCell() {
    const cell = selectedTableCell();
    if (!cell) { notify("Place the cursor in a table cell first."); return; }
    const span = Number(cell.getAttribute("colspan")) || 1;
    const rowSpan = Number(cell.getAttribute("rowspan")) || 1;
    if (span <= 1 && rowSpan > 1) {
      const layouts = tableGridRows(cell.closest("table"));
      const rowIndex = layouts.findIndex((layout) => layout.row === cell.parentElement);
      const entry = layouts[rowIndex]?.entries.find((item) => item.cell === cell);
      const nextLayout = layouts[rowIndex + 1];
      if (!entry || !nextLayout || rowIndex + rowSpan > layouts.length) { notify("The merged cell cannot be split at this table boundary."); return; }
      cell.removeAttribute("rowspan");
      const newCell = document.createElement(cell.tagName.toLowerCase());
      if (rowSpan - 1 > 1) newCell.setAttribute("rowspan", String(rowSpan - 1));
      newCell.innerHTML = "<p><br></p>";
      const nextEntry = nextLayout.entries.find((item) => item.start >= entry.start);
      nextLayout.row.insertBefore(newCell, nextEntry?.cell || null);
      focusTableCell(newCell);
      notify("Split the vertical merge at the next row.");
      return;
    }
    if (span <= 1) { notify("Select a merged cell to split."); return; }
    const firstSpan = Math.ceil(span / 2);
    const secondSpan = span - firstSpan;
    const newCell = document.createElement(cell.tagName.toLowerCase());
    if (cell.hasAttribute("rowspan")) newCell.setAttribute("rowspan", cell.getAttribute("rowspan"));
    if (firstSpan > 1) cell.setAttribute("colspan", String(firstSpan));
    else cell.removeAttribute("colspan");
    if (secondSpan > 1) newCell.setAttribute("colspan", String(secondSpan));
    newCell.innerHTML = "<p><br></p>";
    cell.after(newCell);
    focusTableCell(newCell);
    notify("Split the merged cell into two cells.");
  }

  function deleteTableRow() {
    const activeCell = selectedTableCell();
    if (!activeCell) { notify("Place the cursor in a table cell first."); return; }
    if (hasVerticalMerges(activeCell.closest("table"))) { notify("Split vertically merged cells before changing table rows or columns."); return; }
    const row = activeCell.closest("tr");
    const table = row?.closest("table");
    if (!row || !table) return;
    const rows = [...table.querySelectorAll("tr")].filter((item) => item.closest("table") === table);
    if (rows.length <= 1) { notify("A table must keep at least one row."); return; }
    const rowIndex = rows.indexOf(row);
    const cellIndex = activeCell.cellIndex;
    const removeHeader = row.parentElement.tagName === "THEAD";
    row.remove();
    let focusTarget;
    if (removeHeader) {
      const promoted = table.tBodies[0]?.rows[0];
      if (promoted) {
        for (const oldCell of [...promoted.cells]) {
          const newCell = document.createElement("th");
          for (const attribute of [...oldCell.attributes]) newCell.setAttribute(attribute.name, attribute.value);
          while (oldCell.firstChild) newCell.append(oldCell.firstChild);
          oldCell.replaceWith(newCell);
        }
        (table.tHead || table.createTHead()).append(promoted);
        focusTarget = promoted.cells[Math.min(cellIndex, promoted.cells.length - 1)];
      }
    }
    if (!focusTarget) {
      const remaining = [...table.querySelectorAll("tr")].filter((item) => item.closest("table") === table);
      const targetRow = remaining[Math.min(rowIndex, remaining.length - 1)];
      focusTarget = targetRow?.cells[Math.min(cellIndex, (targetRow?.cells.length || 1) - 1)];
    }
    if (focusTarget) focusTableCell(focusTarget);
    notify("Deleted the table row.");
  }

  function deleteTableColumn() {
    const activeCell = selectedTableCell();
    if (!activeCell) { notify("Place the cursor in a table cell first."); return; }
    if (hasVerticalMerges(activeCell.closest("table"))) { notify("Split vertically merged cells before changing table rows or columns."); return; }
    const row = activeCell.closest("tr");
    const table = row?.closest("table");
    if (!row || !table) return;
    const rows = [...table.querySelectorAll("tr")].filter((item) => item.closest("table") === table);
    const cellIndex = activeCell.cellIndex;
    if (rows.some((item) => item.cells.length - (cellIndex < item.cells.length ? 1 : 0) < 1)) {
      notify("A table must keep at least one column in every row.");
      return;
    }
    for (const tableRow of rows) if (tableRow.cells[cellIndex]) tableRow.deleteCell(cellIndex);
    focusTableCell(row.cells[Math.min(cellIndex, row.cells.length - 1)]);
    notify("Deleted the table column.");
  }

  function deleteTable() {
    const activeCell = selectedTableCell();
    const table = activeCell?.closest("table");
    if (!table) { notify("Place the cursor in a table cell first."); return; }
    const paragraph = document.createElement("p");
    paragraph.innerHTML = "<br>";
    table.replaceWith(paragraph);
    focusTableCell(paragraph);
    notify("Deleted the table.");
  }

  function focusTableCell(cell) {
    const paragraph = cell?.querySelector("p") || cell;
    if (!paragraph) return;
    editor.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.setStart(paragraph, 0);
    range.collapse(true);
    selection?.removeAllRanges();
    selection?.addRange(range);
    countWords();
    saveDocument();
    updateRibbonSelection();
  }

  async function runClipboardAction(action) {
    if (!liveEditor || activeWorkspaceMode !== "document") {
      notify("Use the keyboard clipboard shortcuts in the document.");
      return;
    }
    const { view } = liveEditor;
    const { doc, selection } = view.state;
    const stillSelected = () =>
      liveEditor?.view === view && activeWorkspaceMode === "document" &&
      view.state.doc === doc && view.state.selection.eq(selection);
    try {
      if (action === "clipboard-paste" || action === "clipboard-paste-plain") {
        let html = "";
        let value;
        if (action === "clipboard-paste" && !trackChangesEnabled && navigator.clipboard.read) {
          try {
            const items = await navigator.clipboard.read();
            const rich = items.find((item) => item.types.includes("text/html"));
            if (rich) {
              const markup = await rich.getType("text/html");
              if (markup.size <= 12 * 1024 * 1024) html = sanitizeDocxHtml(await markup.text()).html;
              if (rich.types.includes("text/plain")) value = await (await rich.getType("text/plain")).text();
            }
          } catch { /* Use the text clipboard when rich clipboard access is unavailable. */ }
        }
        if (value === undefined && !html) value = await navigator.clipboard.readText();
        if (!stillSelected() || (!value && !html)) return;
        view.focus();
        const event = new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "insertFromPaste", data: value || "" });
        if (view.dom.dispatchEvent(event)) {
          if (html && !trackChangesEnabled) view.pasteHTML(html);
          else if (value) view.pasteText(value);
        }
        return;
      }
      if (selection.empty) return;
      const { text, dom } = view.serializeForClipboard(selection.content());
      if (window.ClipboardItem && navigator.clipboard?.write) {
        const item = new ClipboardItem({
          "text/plain": new Blob([text], { type: "text/plain" }),
          "text/html": new Blob([dom.innerHTML], { type: "text/html" }),
        });
        try { await navigator.clipboard.write([item]); }
        catch (error) {
          if (!text) throw error;
          await navigator.clipboard.writeText(text);
        }
      } else {
        if (!text) { notify("Use the keyboard clipboard shortcuts for non-text selections."); return; }
        await navigator.clipboard.writeText(text);
      }
      if (action === "clipboard-cut" && stillSelected()) {
        view.focus();
        const event = new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "deleteContentForward" });
        if (view.dom.dispatchEvent(event)) view.dispatch(view.state.tr.deleteSelection().scrollIntoView());
      }
    } catch {
      notify("Clipboard access is unavailable. Use Ctrl or Command with C, X, or V in the document.");
    }
  }

  function paintFormatting() {
    if (!liveEditor || activeWorkspaceMode !== "document") return;
    const { view } = liveEditor;
    const { state } = view;
    const { from, to, $from, empty } = state.selection;
    const allowedMarks = new Set(["bold", "italic", "underline", "strike", "textStyle"]);
    const allowedBlock = (node) => ["paragraph", "heading"].includes(node.type.name);
    const paragraphKeys = ["textAlign", "indentLevel", "lineSpacing", "paragraphSpacing"];
    if (!formatPainter) {
      if (!allowedBlock($from.parent)) { notify("Place the cursor in formatted text first."); return; }
      let marks;
      if (!empty) state.doc.nodesBetween(from, to, (node) => {
        if (node.isText && !marks) marks = node.marks;
      });
      formatPainter = {
        marks: (marks || state.storedMarks || $from.marks()).filter((mark) => allowedMarks.has(mark.type.name)),
        paragraph: Object.fromEntries(paragraphKeys.map((key) => [key, $from.parent.attrs[key]])),
      };
      updateRibbonSelection();
      notify("Formatting copied. Select the destination text, then click Format Painter again.");
      return;
    }
    if (empty) { notify("Select the destination text to apply the copied formatting."); return; }
    const transaction = state.tr;
    for (const mark of allowedMarks) transaction.removeMark(from, to, state.schema.marks[mark]);
    for (const mark of formatPainter.marks) transaction.addMark(from, to, mark);
    state.doc.nodesBetween(from, to, (node, position) => {
      if (!allowedBlock(node)) return;
      if (paragraphKeys.some((key) => node.attrs[key] !== formatPainter.paragraph[key])) {
        transaction.setNodeMarkup(position, undefined, { ...node.attrs, ...formatPainter.paragraph });
      }
    });
    formatPainter = undefined;
    view.focus();
    view.dispatch(transaction);
    updateRibbonSelection();
    notify("Formatting applied.");
  }

  function runTool(action, button) {
    switch (action) {
      case "file-new": $("#new-document").click(); break;
      case "file-open": $("#open-document").click(); break;
      case "file-save": $("#save-document").click(); break;
      case "file-copy": makeDocumentCopy(); break;
      case "file-docx": $("#export-docx").click(); break;
      case "file-html": $("#export-html").click(); break;
      case "file-print": void printDocument(); break;
      case "style-preset": runCommand("formatBlock", `<${button.dataset.stylePreset}>`); break;
      case "clipboard-copy": case "clipboard-cut": case "clipboard-paste": case "clipboard-paste-plain": void runClipboardAction(action); break;
      case "format-painter": paintFormatting(); break;
      case "page-numbers": setPageNumbers(!pageNumbersEnabled, button); break;
      case "indent-ruler":
        showIndentRuler = !showIndentRuler;
        $("#document-ruler").hidden = !showIndentRuler;
        button.setAttribute("aria-pressed", String(showIndentRuler));
        break;
      case "outline": $("#toggle-outline").click(); break;
      case "contents": updateTableOfContents(); break;
      case "footnote": openFootnote(); break;
      case "caption":
        if (liveEditor?.isEditable) {
          captionForm.reset();
          const existing = selectedCaption();
          $("#caption-title").textContent = existing ? "Edit caption" : "Insert caption";
          captionForm.querySelector("[type=submit]").textContent = existing ? "Save caption" : "Insert caption";
          if (existing) captionForm.elements.caption.value = existing.node.textContent;
          captionDialog.showModal();
        }
        break;
      case "endnote": openFootnote(undefined, "endnote"); break;
      case "equation": openEquation(); break;
      case "symbol":
        symbolCode.value = "";
        updateSymbolPreview();
        symbolDialog.showModal();
        break;
      case "quick-overview": toggleAssistant(true); buildOverview(); break;
      case "track-changes":
        trackChangesEnabled = !trackChangesEnabled;
        button.setAttribute("aria-pressed", String(trackChangesEnabled));
        if (trackChangesEnabled) showReviewPanel(true);
        saveDocument();
        notify(trackChangesEnabled ? "Track changes on. Text insertions and deletions will be reviewable." : "Track changes off.");
        break;
      case "page-header-footer": openPageHeaderFooterDialog(); break;
      case "custom-margins": openCustomMarginsDialog(); break;
      case "indent": applyParagraphIndent(1); break;
      case "outdent": applyParagraphIndent(-1); break;
      case "table-row-above": insertTableRow("above"); break;
      case "table-row-below": insertTableRow("below"); break;
      case "table-column-left": insertTableColumn("left"); break;
      case "table-column-right": insertTableColumn("right"); break;
      case "table-row-delete": deleteTableRow(); break;
      case "table-column-delete": deleteTableColumn(); break;
      case "table-delete": deleteTable(); break;
      case "table-merge": mergeTableCells(); break;
      case "table-merge-vertical": mergeTableCellsVertically(); break;
      case "table-split": splitTableCell(); break;
      case "undo": case "redo": case "bold": case "italic": case "underline": case "strikeThrough": case "insertUnorderedList": case "insertOrderedList": case "taskList": case "justifyLeft": case "justifyCenter": case "justifyRight": case "justifyFull": case "removeFormat": case "unlink":
        runCommand(action); break;
      case "link": {
        const url = window.prompt("Enter a link URL (https://…)");
        if (url && /^https?:\/\//i.test(url)) runCommand("createLink", url);
        else if (url) notify("Use a full https:// or http:// link.");
        break;
      }
      case "date": runCommand("insertText", new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(new Date())); break;
      case "divider": runCommand("insertHTML", "<hr><p><br></p>"); break;
      case "page-break": runCommand("insertHTML", '<hr data-page-break="true"><p><br></p>'); notify("Manual page break inserted."); break;
      case "section-break": runCommand("insertHTML", '<hr data-page-break="true" data-section-break="nextPage"><p><br></p>'); notify("Next-page section break inserted."); break;
      case "section-setup": openSectionSetup(); break;
      case "table": {
        const selection = window.getSelection();
        tableInsertionRange = selection && selection.rangeCount && editor.contains(selection.anchorNode) ? selection.getRangeAt(0).cloneRange() : null;
        $("#table-dialog").showModal();
        $("#table-rows").focus();
        break;
      }
      case "image": {
        const selection = window.getSelection();
        imageInsertionRange = selection && selection.rangeCount && editor.contains(selection.anchorNode) ? selection.getRangeAt(0).cloneRange() : null;
        imagePicker.click();
        break;
      }
      case "image-properties": openImagePropertiesDialog(); break;
      case "orientation": pageOrientation = pageOrientation === "portrait" ? "landscape" : "portrait"; $("#editor-card").classList.toggle("landscape", pageOrientation === "landscape"); button.textContent = pageOrientation === "portrait" ? "▯ Portrait" : "▭ Landscape"; pageCanvasDimensions = ""; applyPaperCanvasMinimumHeight(); saveDocument(); break;
      case "add-comment": openCommentDialog(); break;
      case "show-comments": showReviewPanel(true); break;
      case "spellcheck": editor.spellcheck = !editor.spellcheck; button.setAttribute("aria-pressed", String(editor.spellcheck)); notify(`Browser spellcheck ${editor.spellcheck ? "on" : "off"}.`); break;
      case "wordcount": notify($("#word-count").textContent); break;
      case "zoom-out": setZoom(zoom - 10); break;
      case "zoom-in": setZoom(zoom + 10); break;
      case "zoom-reset": setZoom(100); break;
      case "zoom-fit": fitToWidth(); break;
      case "reading-view":
        $("#toggle-reading-view").click();
        $("#toggle-reading-view").focus();
        break;
      case "find": openFindDialog(); break;
      case "assistant": toggleAssistant(); break;
    }
  }

  function applyPaperCanvasMinimumHeight() {
    const card = $("#editor-card");
    if (card.classList.contains("landing") || editor.contentEditable !== "true") {
      editor.style.minHeight = "";
      editor.style.removeProperty("--paper-min-height");
      pageCanvasDimensions = "";
      return;
    }
    const width = editor.clientWidth;
    if (!width) return;
    const ratio = paperSize === "letter"
      ? (pageOrientation === "landscape" ? 11 / 8.5 : 8.5 / 11)
      : (pageOrientation === "landscape" ? 297 / 210 : 210 / 297);
    const key = `${paperSize}:${pageOrientation}:${width}`;
    if (key === pageCanvasDimensions) return;
    pageCanvasDimensions = key;
    editor.style.setProperty("--paper-min-height", `${Math.ceil(width / ratio)}px`);
    editor.style.minHeight = "";
  }

  function normalizeCustomMarginsMm(value) {
    const normalized = {};
    for (const side of ["top", "right", "bottom", "left"]) {
      const number = Number(value?.[side]);
      normalized[side] = Number.isFinite(number) ? Math.round(Math.min(100, Math.max(0, number)) * 10) / 10 : 25.4;
    }
    return normalized;
  }

  function marginsForLayout(layout) {
    if (layout.margins === "custom") return normalizeCustomMarginsMm(layout.customMarginsMm);
    const vertical = layout.margins === "narrow" ? 12.7 : 25.4;
    const horizontal = layout.margins === "wide" ? 50.8 : vertical;
    return { top: vertical, right: horizontal, bottom: vertical, left: horizontal };
  }

  function currentPageFurniture() {
    return { header: pageHeaderText, footer: pageFooterText, pageNumbers: pageNumbersEnabled };
  }

  const sectionSetup = $("#section-setup-dialog");
  const sectionForm = sectionSetup.querySelector("form");
  const sectionMarginSides = ["top", "right", "bottom", "left"];
  let sectionEditor;
  let sectionPosition;
  let nextSectionPosition;
  let originalSectionLayout;

  function openSectionSetup() {
    if (!liveEditor) return;
    const { doc, selection } = liveEditor.state;
    sectionEditor = liveEditor;
    sectionPosition = nextSectionPosition = undefined;
    let index = 1;
    let layout = { paper: paperSize, orientation: pageOrientation, margins: pageMargins,
      customMarginsMm: pageCustomMarginsMm, ...currentPageFurniture() };
    doc.descendants((node, position) => {
      if (node.type.name !== "horizontalRule" || !node.attrs.sectionBreak) return;
      if (position < selection.from) {
        sectionPosition = position;
        layout = { ...layout, ...documentModel.readSectionLayout(node.attrs.sectionLayout) };
        index++;
      } else if (nextSectionPosition === undefined) nextSectionPosition = position;
    });
    const fields = sectionForm.elements;
    originalSectionLayout = layout;
    fields.paper.value = layout.paper;
    fields.orientation.value = layout.orientation;
    fields.header.value = layout.header;
    fields.footer.value = layout.footer;
    fields.pageNumbers.checked = layout.pageNumbers;
    const margins = marginsForLayout(layout);
    for (const side of sectionMarginSides) fields[side].value = margins[side];
    sectionForm.querySelector("[data-section-number]").textContent = `Section ${index}`;
    sectionForm.querySelector("[role=status]").textContent = "";
    sectionSetup.showModal();
  }

  sectionForm.querySelector("[data-close]").addEventListener("click", () => sectionSetup.close());
  sectionForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (liveEditor !== sectionEditor) return;
    const fields = sectionForm.elements;
    const customMarginsMm = Object.fromEntries(sectionMarginSides.map((side) => [side, fields[side].valueAsNumber]));
    const candidate = { paper: fields.paper.value, orientation: fields.orientation.value, customMarginsMm,
      header: fields.header.value.trim(), footer: fields.footer.value.trim(), pageNumbers: fields.pageNumbers.checked };
    const layout = documentModel.readSectionLayout(JSON.stringify(candidate));
    if (!layout) {
      sectionForm.querySelector("[role=status]").textContent = "Leave at least 10 mm of space for document content.";
      return;
    }
    const { doc, tr } = liveEditor.state;
    const marker = (position) => position === undefined ? null : doc.nodeAt(position);
    const current = marker(sectionPosition);
    if (sectionPosition !== undefined && !current?.attrs.sectionBreak) return;
    const next = marker(nextSectionPosition);
    if (next?.attrs.sectionBreak) {
      const nextLayout = documentModel.readSectionLayout(next.attrs.sectionLayout);
      if (!nextLayout || nextLayout.header === undefined || nextLayout.footer === undefined || nextLayout.pageNumbers === undefined) {
        const inherited = { ...originalSectionLayout, customMarginsMm: marginsForLayout(originalSectionLayout), ...nextLayout };
        tr.setNodeMarkup(nextSectionPosition, undefined, { ...next.attrs, sectionLayout: JSON.stringify(inherited) });
      }
    }
    if (current) tr.setNodeMarkup(sectionPosition, undefined, { ...current.attrs, sectionLayout: JSON.stringify(layout) });
    else applyPageLayout(layout);
    if (tr.docChanged) liveEditor.view.dispatch(tr);
    sectionSetup.close();
    scheduleEditorPagination();
    saveDocument();
  });

  function applyPageMarginClasses(card = $("#editor-card")) {
    card.classList.toggle("margin-narrow", pageMargins === "narrow");
    card.classList.toggle("margin-wide", pageMargins === "wide");
    card.classList.toggle("margin-custom", pageMargins === "custom");
    if (pageMargins === "custom") {
      for (const [side, millimeters] of Object.entries(pageCustomMarginsMm)) card.style.setProperty(`--page-margin-${side}`, `${millimeters}mm`);
    } else {
      for (const side of ["top", "right", "bottom", "left"]) card.style.removeProperty(`--page-margin-${side}`);
    }
  }

  function openCustomMarginsDialog() {
    const values = pageMargins === "custom" ? pageCustomMarginsMm : {
      top: pageMargins === "narrow" ? 12.7 : 25.4,
      right: pageMargins === "narrow" ? 12.7 : pageMargins === "wide" ? 50.8 : 25.4,
      bottom: pageMargins === "narrow" ? 12.7 : 25.4,
      left: pageMargins === "narrow" ? 12.7 : pageMargins === "wide" ? 50.8 : 25.4,
    };
    for (const side of ["top", "right", "bottom", "left"]) $(`#custom-margin-${side}`).value = Number(values[side]).toFixed(1);
    $("#custom-margin-error").textContent = "";
    $("#custom-margin-dialog").showModal();
  }

  function applyCustomMargins() {
    const values = Object.fromEntries(["top", "right", "bottom", "left"].map((side) => [side, Number($(`#custom-margin-${side}`).value)]));
    if (Object.values(values).some((value) => !Number.isFinite(value) || value < 0 || value > 100)) {
      $("#custom-margin-error").textContent = "Enter each margin from 0 to 100 mm.";
      return;
    }
    let paperWidth = paperSize === "letter" ? 215.9 : 210;
    let paperHeight = paperSize === "letter" ? 279.4 : 297;
    if (pageOrientation === "landscape") [paperWidth, paperHeight] = [paperHeight, paperWidth];
    if (values.left + values.right >= paperWidth - 10 || values.top + values.bottom >= paperHeight - 10) {
      $("#custom-margin-error").textContent = "Margins must leave at least 10 mm of space for document content.";
      return;
    }
    pageCustomMarginsMm = normalizeCustomMarginsMm(values);
    pageMargins = "custom";
    applyPageMarginClasses();
    const marginsSelect = ribbon.querySelector('[data-tool="margins"]');
    if (marginsSelect) marginsSelect.value = "custom";
    $("#custom-margin-dialog").close("apply");
    scheduleEditorPagination();
    saveDocument();
    notify("Custom page margins applied.");
  }

  function applyPageLayout(layout = defaultPageLayout) {
    paperSize = layout.paper === "letter" ? "letter" : "a4";
    pageNumbersEnabled = Boolean(layout.pageNumbers);
    pageHeaderText = typeof layout.header === "string" ? layout.header.slice(0, 180) : "";
    pageFooterText = typeof layout.footer === "string" ? layout.footer.slice(0, 180) : "";
    pageOrientation = layout.orientation === "landscape" ? "landscape" : "portrait";
    pageMargins = ["narrow", "wide", "custom"].includes(layout.margins) ? layout.margins : "normal";
    pageCustomMarginsMm = normalizeCustomMarginsMm(layout.customMarginsMm);
    const card = $("#editor-card");
    card.classList.toggle("paper-letter", paperSize === "letter");
    card.classList.toggle("landscape", pageOrientation === "landscape");
    applyPageMarginClasses(card);
    const paperSelect = ribbon.querySelector('[data-tool="paper"]');
    const marginsSelect = ribbon.querySelector('[data-tool="margins"]');
    if (paperSelect) paperSelect.value = paperSize;
    if (marginsSelect) marginsSelect.value = pageMargins;
    const pageNumbersButton = ribbon.querySelector('[data-action="page-numbers"]');
    if (pageNumbersButton) pageNumbersButton.setAttribute("aria-pressed", String(pageNumbersEnabled));
    const orientationButton = ribbon.querySelector('[data-action="orientation"]');
    if (orientationButton) orientationButton.textContent = pageOrientation === "portrait" ? "▯ Portrait" : "▭ Landscape";
    pageCanvasDimensions = "";
    applyPaperCanvasMinimumHeight();
    scheduleEditorPagination();
  }

  function setPageNumbers(enabled, button) {
    pageNumbersEnabled = Boolean(enabled);
    if (button) button.setAttribute("aria-pressed", String(pageNumbersEnabled));
    scheduleEditorPagination();
    saveDocument();
  }

  function updatePageNumberLabels(sheets, total = sheets.length, pages = []) {
    sheets.forEach((sheet, index) => {
      const { header, footer, pageNumbers } = pages[index]?.layout || currentPageFurniture();
      sheet.classList.toggle("page-numbered", pageNumbers);
      if (pageNumbers) sheet.dataset.pageNumber = `${index + 1} / ${total}`;
      else delete sheet.dataset.pageNumber;
      if (header) sheet.dataset.pageHeader = header;
      else delete sheet.dataset.pageHeader;
      if (footer) sheet.dataset.pageFooter = `${footer}${pageNumbers ? " · " : ""}`;
      else delete sheet.dataset.pageFooter;
      sheet.setAttribute("aria-label", `Page ${index + 1}${pageNumbers ? ` of ${total}` : ""}${header ? `, header ${header}` : ""}${footer ? `, footer ${footer}` : ""}`);
    });
  }

  function openPageHeaderFooterDialog() {
    $("#page-header-text").value = pageHeaderText;
    $("#page-footer-text").value = pageFooterText;
    $("#page-header-footer-dialog").showModal();
  }

  function setPageHeaderFooter(header, footer) {
    pageHeaderText = String(header || "").trim().slice(0, 180);
    pageFooterText = String(footer || "").trim().slice(0, 180);
    scheduleEditorPagination();
    saveDocument();
    notify("Page header and footer saved.");
  }

  function setPaper(size) {
    paperSize = size === "letter" ? "letter" : "a4";
    $("#editor-card").classList.toggle("paper-letter", paperSize === "letter");
    pageCanvasDimensions = "";
    applyPaperCanvasMinimumHeight();
    scheduleEditorPagination();
    saveDocument();
  }

  function setPageMargins(value) {
    if (value === "custom") {
      openCustomMarginsDialog();
      const marginsSelect = ribbon.querySelector('[data-tool="margins"]');
      if (marginsSelect) marginsSelect.value = pageMargins;
      return;
    }
    pageMargins = ["narrow", "wide"].includes(value) ? value : "normal";
    applyPageMarginClasses();
    scheduleEditorPagination();
    saveDocument();
  }

  function parseOrderedListOrdinal(rawValue) {
    if (typeof rawValue !== "string") return null;
    const source = rawValue.trim();
    if (!/^-?\d+$/.test(source)) return null;
    const ordinal = Number(source);
    return Number.isInteger(ordinal) && ordinal >= -2147483648 && ordinal <= 2147483647 ? ordinal : null;
  }

  function wordXmlText(value) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&apos;");
  }

  const exportableHighlightColors = new Map([["#FFFF00", "yellow"], ["#00FF00", "green"], ["#00FFFF", "cyan"], ["#FF00FF", "magenta"], ["#0000FF", "blue"], ["#FF0000", "red"], ["#000080", "darkBlue"], ["#008080", "darkCyan"], ["#008000", "darkGreen"], ["#800080", "darkMagenta"], ["#800000", "darkRed"], ["#808000", "darkYellow"], ["#808080", "darkGray"], ["#C0C0C0", "lightGray"], ["#000000", "black"], ["#FFFFFF", "white"]]);
  const wordHighlightColors = new Map([...exportableHighlightColors].map(([color, name]) => [name, color]));

  function makeWordPackage(source = editor, pageLayout = null, comments = []) {
    const exportLayout = pageLayout || { paper: $("#editor-card").classList.contains("paper-letter") ? "letter" : "a4", orientation: $("#editor-card").classList.contains("landscape") ? "landscape" : "portrait", margins: $("#editor-card").classList.contains("margin-narrow") ? "narrow" : $("#editor-card").classList.contains("margin-wide") ? "wide" : "normal", pageNumbers: pageNumbersEnabled, header: pageHeaderText, footer: pageFooterText };
    const relationships = [];
    const wordNotes = { footnote: [], endnote: [] };
    const hyperlinkIds = new Map();
    let nextTaskControlId = 1;
    const imageIds = new Map();
    const images = [];
    const unsupported = new Set();
    const exportableFontFamilies = new Set(["Arial", "Calibri", "Cambria", "Courier New", "Georgia", "Tahoma", "Times New Roman", "Verdana"]);
    const exportableTextColors = new Set(["#000000", "#404040", "#C00000", "#ED7D31", "#FFC000", "#548235", "#4472C4", "#7030A0", "#00B0F0", "#FFFFFF"]);
    function normalizeExportColor(value, palette) {
      const source = String(value || "").trim();
      const match = source.match(/^#?([\da-f]{6})$/i);
      const color = match ? "#" + match[1].toUpperCase() : "";
      return palette.has(color) ? color : "";
    }
    let nextRelationship = 3;
    let nextDrawing = 1;
    let nextRevision = 1;

    const sourceTextNodes = [];
    const collectSourceText = (node) => {
      if (node.nodeType === Node.TEXT_NODE) { sourceTextNodes.push(node); return; }
      for (const child of [...(node.childNodes || node.children || [])]) collectSourceText(child);
    };
    collectSourceText(source);
    const sourceText = sourceTextNodes.map((node) => node.nodeValue).join("");
    const commentEvents = new Map();
    const exportedComments = [];
    let omittedCommentCount = 0;
    const addCommentEvent = (offset, event) => {
      if (!commentEvents.has(offset)) commentEvents.set(offset, []);
      commentEvents.get(offset).push(event);
    };
    for (const comment of comments) {
      const start = resolveReviewCommentStart(comment, sourceText);
      const quote = String(comment.quote || "");
      if (start < 0 || !quote) { omittedCommentCount++; continue; }
      const id = exportedComments.length;
      const end = start + quote.length;
      exportedComments.push({ ...comment, id, start, end });
      addCommentEvent(start, { type: "start", id });
      addCommentEvent(end, { type: "end", id });
    }
    for (const events of commentEvents.values()) {
      events.sort((first, second) => (first.type === "end" ? 0 : 1) - (second.type === "end" ? 0 : 1) || first.id - second.id);
    }
    let serializedTextOffset = 0;

    function consumeCommentEvents(offset, predicate = () => true) {
      const events = commentEvents.get(offset) || [];
      const selected = events.filter(predicate);
      if (selected.length) {
        const remaining = events.filter((event) => !selected.includes(event));
        if (remaining.length) commentEvents.set(offset, remaining);
        else commentEvents.delete(offset);
      }
      return selected.map((event) => event.type === "start"
        ? '<w:commentRangeStart w:id="' + event.id + '"/>'
        : '<w:commentRangeEnd w:id="' + event.id + '"/><w:r><w:commentReference w:id="' + event.id + '"/></w:r>').join("");
    }

    function serializeTextRun(value, marks) {
      const text = value.replace(/\s+/g, " ");
      if (!text) return "";
      const preserve = /^\s|\s$/.test(value) ? ' xml:space="preserve"' : "";
      const fontFamily = marks.fontFamily;
      const color = marks.textColor ? marks.textColor.slice(1) : "";
      const highlight = marks.highlightColor ? exportableHighlightColors.get(marks.highlightColor) : "";
      const fontSize = [11, 14, 18, 24].includes(marks.fontSize) ? '<w:sz w:val="' + marks.fontSize * 2 + '"/>' : "";
      const properties = [fontFamily && '<w:rFonts w:ascii="' + wordXmlText(fontFamily) + '" w:hAnsi="' + wordXmlText(fontFamily) + '"/>', fontSize, color && '<w:color w:val="' + wordXmlText(color) + '"/>', highlight && '<w:highlight w:val="' + highlight + '"/>', marks.bold && "<w:b/>", marks.italic && "<w:i/>", marks.underline && '<w:u w:val="single"/>', marks.strike && "<w:strike/>"].filter(Boolean).join("");
      const textTag = marks.revisionType === "deletion" ? "w:delText" : "w:t";
      return '<w:r>' + (properties ? "<w:rPr>" + properties + "</w:rPr>" : "") + "<" + textTag + preserve + ">" + wordXmlText(text) + "</" + textTag + "></w:r>";
    }

    function serializeInline(node, marks = {}) {
      if (node.nodeType === Node.TEXT_NODE) {
        const rawText = node.nodeValue;
        const nodeStart = serializedTextOffset;
        const nodeEnd = nodeStart + rawText.length;
        const interiorOffsets = [...commentEvents.keys()].filter((offset) => offset > nodeStart && offset < nodeEnd).sort((a, b) => a - b);
        let output = consumeCommentEvents(nodeStart, (event) => event.type === "start");
        let cursor = nodeStart;
        for (const offset of interiorOffsets) {
          output += serializeTextRun(rawText.slice(cursor - nodeStart, offset - nodeStart), marks);
          output += consumeCommentEvents(offset);
          cursor = offset;
        }
        output += serializeTextRun(rawText.slice(cursor - nodeStart), marks);
        output += consumeCommentEvents(nodeEnd, (event) => event.type === "end" || nodeEnd === sourceText.length && event.type === "start");
        serializedTextOffset = nodeEnd;
        return output;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return "";
      const tag = node.tagName.toLowerCase();
      const equation = tag === "span" && node.getAttribute("data-equation-kind");
      if (equation) {
        const run = (value) => `<m:r><m:t xml:space="preserve">${wordXmlText(value || "")}</m:t></m:r>`;
        const first = run(node.getAttribute("data-equation-first"));
        const second = run(node.getAttribute("data-equation-second"));
        const expression = equation === "fraction" ? `<m:f><m:num>${first}</m:num><m:den>${second}</m:den></m:f>`
          : equation === "power" ? `<m:sSup><m:e>${first}</m:e><m:sup>${second}</m:sup></m:sSup>` : first;
        return `<m:oMath xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math">${expression}</m:oMath>`;
      }
      const footnote = tag === "span" && node.getAttribute("data-footnote-text");
      if (footnote) {
        const kind = node.getAttribute("data-footnote-kind") === "endnote" ? "endnote" : "footnote";
        const id = wordNotes[kind].push(footnote);
        return `<w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:${kind}Reference w:id="${id}"/></w:r>`;
      }
      if (tag === "br") return "<w:r><w:br/></w:r>";
      if (tag === "img") {
        const src = node.getAttribute("src") || "";
        const match = /^data:image\/(png|jpeg|gif);base64,([a-z0-9+/]+={0,2})$/i.exec(src);
        if (!match || src.length > 11 * 1024 * 1024) {
          unsupported.add("unsupported image formats");
          const alt = node.getAttribute("alt") || "";
          return alt ? `<w:r><w:t>${wordXmlText(alt)}</w:t></w:r>` : "";
        }
        let image = imageIds.get(src);
        if (!image) {
          const mime = `image/${match[1].toLowerCase()}`;
          const extension = match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
          let binary;
          try { binary = atob(match[2]); } catch {
            unsupported.add("invalid embedded images");
            const alt = node.getAttribute("alt") || "";
            return alt ? `<w:r><w:t>${wordXmlText(alt)}</w:t></w:r>` : "";
          }
          const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
          const signature = mime === "image/png" ? [137, 80, 78, 71, 13, 10, 26, 10] : mime === "image/jpeg" ? [255, 216, 255] : [71, 73, 70, 56];
          const validSignature = signature.every((value, index) => bytes[index] === value) && (mime !== "image/gif" || bytes[4] === 55 && bytes[5] === 97 || bytes[4] === 57 && bytes[5] === 97);
          if (!validSignature) {
            unsupported.add("invalid embedded images");
            const alt = node.getAttribute("alt") || "";
            return alt ? `<w:r><w:t>${wordXmlText(alt)}</w:t></w:r>` : "";
          }
          const fileName = `image${images.length + 1}.${extension}`;
          const relationshipId = `rId${nextRelationship++}`;
          image = { fileName, mime, bytes, relationshipId };
          imageIds.set(src, image);
          images.push(image);
          relationships.push(`<Relationship Id="${relationshipId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${fileName}"/>`);
        }
        const naturalWidth = node.naturalWidth || Number(node.getAttribute("width")) || 480;
        const naturalHeight = node.naturalHeight || Number(node.getAttribute("height")) || Math.round(naturalWidth * 0.75);
        const requestedWidth = Number(node.getAttribute("width")) || naturalWidth;
        const requestedHeight = Number(node.getAttribute("height")) || naturalHeight * requestedWidth / naturalWidth;
        const scale = Math.min(1, (tableContentWidth / 15) / requestedWidth);
        const cx = Math.max(1, Math.round(requestedWidth * scale * 9525));
        const cy = Math.max(1, Math.round(requestedHeight * scale * 9525));
        const drawingId = nextDrawing++;
        const alt = wordXmlText((node.getAttribute("alt") || image.fileName).slice(0, 300));
        return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${drawingId}" name="${image.fileName}" descr="${alt}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${drawingId}" name="${image.fileName}" descr="${alt}"/><pic:cNvPicPr><a:picLocks noChangeAspect="1"/></pic:cNvPicPr></pic:nvPicPr><pic:blipFill><a:blip r:embed="${image.relationshipId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
      }
      if (["script", "style", "button"].includes(tag)) return "";
      const next = { ...marks };
      const revisionType = ["ins", "del"].includes(tag) && node.getAttribute("data-revision-id") ? tag : "";
      if (revisionType) next.revisionType = revisionType === "del" ? "deletion" : "insertion";
      if (["b", "strong"].includes(tag)) next.bold = true;
      if (["i", "em"].includes(tag)) next.italic = true;
      if (tag === "u") next.underline = true;
      if (["s", "strike", "del"].includes(tag) && !revisionType) next.strike = true;
      const requestedFont = String(node.getAttribute("data-font-family") || node.getAttribute("face") || node.style?.fontFamily || "").split(",")[0].trim().replace(/^["\']|["\']$/g, "");
      const fontFamily = [...exportableFontFamilies].find((family) => family.toLowerCase() === requestedFont.toLowerCase());
      if (fontFamily) next.fontFamily = fontFamily;
      const requestedSize = String(node.getAttribute("data-font-size") || node.style?.fontSize || "");
      if (["11pt", "14pt", "18pt", "24pt"].includes(requestedSize)) next.fontSize = Number.parseInt(requestedSize, 10);
      const textColor = normalizeExportColor(node.getAttribute("data-text-color") || node.getAttribute("color") || node.style?.color, exportableTextColors);
      if (textColor) next.textColor = textColor;
      const requestedHighlight = normalizeExportColor(node.getAttribute("data-highlight-color") || node.style?.backgroundColor || node.style?.background, new Set(exportableHighlightColors.keys()));
      if (requestedHighlight) next.highlightColor = requestedHighlight;
      const children = [...node.childNodes].map((child) => serializeInline(child, next)).join("");
      if (tag === "a") {
        const href = node.getAttribute("href") || "";
        if (!/^https?:\/\//i.test(href)) { unsupported.add("non-web links"); return children; }
        if (!hyperlinkIds.has(href)) {
          const id = `rId${nextRelationship++}`;
          hyperlinkIds.set(href, id);
          relationships.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${wordXmlText(href)}" TargetMode="External"/>`);
        }
        return `<w:hyperlink r:id="${hyperlinkIds.get(href)}">${children}</w:hyperlink>`;
      }
      if (["mark", "sub", "sup"].includes(tag)) unsupported.add(tag);
      if (revisionType) return `<w:${revisionType} ${wordRevisionAttributes(node)}>${children}</w:${revisionType}>`;
      return children;
    }

    function wordRevisionAttributes(node) {
      const timestamp = Number(node.getAttribute("data-revision-created-at"));
      const date = timestamp > 0 && timestamp <= 8640000000000000 ? new Date(timestamp) : new Date();
      const author = wordXmlText((node.getAttribute("data-revision-author") || "You").slice(0, 80));
      return `w:id="${nextRevision++}" w:author="${author}" w:date="${date.toISOString()}"`;
    }

    const body = [];
    const nextSections = new Map();
    const listNumberingInstances = [];
    const listNumberingIds = new WeakMap();
    function createListNumberingInstance(kind, level = 0, start = 1) {
      const id = listNumberingInstances.length + 1;
      listNumberingInstances.push({ id, abstractNumId: kind === "ol" ? 1 : 0, start, level });
      return id;
    }
    function listNumberingId(list, level = 0) {
      let id = listNumberingIds.get(list);
      if (id) return id;
      const isOrdered = list.tagName.toLowerCase() === "ol";
      const rawStart = list.getAttribute?.("start");
      const requestedStart = parseOrderedListOrdinal(rawStart);
      const start = isOrdered ? requestedStart ?? 1 : 1;
      id = createListNumberingInstance(isOrdered ? "ol" : "ul", level, start);
      listNumberingIds.set(list, id);
      return id;
    }
    function sectionPageSize(layout) {
      const letter = layout.paper === "letter";
      let width = letter ? 12240 : 11906;
      let height = letter ? 15840 : 16838;
      if (layout.orientation === "landscape") [width, height] = [height, width];
      const margins = {};
      for (const side of ["top", "right", "bottom", "left"]) {
        margins[side] = layout.margins === "custom"
          ? Math.round(Math.min(100, Math.max(0, Number(layout.customMarginsMm?.[side]) || 0)) * 1440 / 25.4)
          : layout.margins === "narrow" ? 720
            : layout.margins === "wide" && (side === "left" || side === "right") ? 2880 : 1440;
      }
      return { width, height, ...margins };
    }
    const baseGeometry = sectionPageSize(exportLayout);
    let tableContentWidth = baseGeometry.width - baseGeometry.left - baseGeometry.right;
    const contents = source.querySelectorAll?.('ol[data-generated-toc="true"]') ?? [];
    const headingBookmarks = new Map();
    if (contents.length) {
      for (const heading of source.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
        const text = heading.textContent.trim();
        if (!text || heading.closest('ol[data-generated-toc="true"]')) continue;
        const id = headingBookmarks.size + 1;
        headingBookmarks.set(heading, { id, name: "AdigunContents" + id, text, level: Number(heading.tagName.slice(1)) });
      }
    }

    function addContents(output) {
      const start = '<w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r>' +
        '<w:r><w:instrText xml:space="preserve"> TOC \\o "1-6" \\h \\z </w:instrText></w:r>' +
        '<w:r><w:fldChar w:fldCharType="separate"/></w:r>';
      const end = '<w:r><w:fldChar w:fldCharType="end"/></w:r>';
      const entries = [...headingBookmarks.values()];
      for (const [index, { name, text, level }] of entries.entries()) {
        output.push('<w:p><w:pPr><w:pStyle w:val="TOC' + level + '"/></w:pPr>' +
          (index === 0 ? start : "") + '<w:hyperlink w:anchor="' + name + '" w:history="1">' +
          '<w:r><w:t xml:space="preserve">' + wordXmlText(text) + "</w:t></w:r></w:hyperlink>" +
          (index === entries.length - 1 ? end : "") + "</w:p>");
      }
    }

    function addParagraph(element, listKind = "", listLevel = 0, output = body, listNumId = 0) {
      const tag = element.tagName.toLowerCase();
      const paragraphProperties = [];
      if (["h1", "h2", "h3", "h4", "h5", "h6"].includes(tag)) paragraphProperties.push('<w:pStyle w:val="Heading' + tag.slice(1) + '"/>');
      if (tag === "p" && element.getAttribute?.("data-caption") === "true") paragraphProperties.push('<w:pStyle w:val="Caption"/>');
      const align = ["left", "center", "right", "justify"].includes(element.style.textAlign) ? element.style.textAlign : "";
      if (align) paragraphProperties.push('<w:jc w:val="' + align + '"/>');
      const lineSpacing = { "1": 240, "1.15": 276, "1.5": 360, "2": 480 }[element.getAttribute?.("data-line-spacing") || ""];
      const paragraphSpacing = { "0": 0, "6": 120, "12": 240 }[element.getAttribute?.("data-paragraph-spacing") || ""];
      const spacing = [];
      if (lineSpacing) spacing.push(`w:line="${lineSpacing}" w:lineRule="auto"`);
      if (paragraphSpacing !== undefined) spacing.push(`w:after="${paragraphSpacing}"`);
      if (spacing.length) paragraphProperties.push(`<w:spacing ${spacing.join(" ")}/>`);
      const indentLevel = Number(element.getAttribute?.("data-indent-level")) || 0;
      if (indentLevel >= 1 && indentLevel <= 4) paragraphProperties.push(`<w:ind w:left="${indentLevel * 720}"/>`);
      if (listKind) paragraphProperties.push('<w:numPr><w:ilvl w:val="' + Math.min(listLevel, 8) + '"/><w:numId w:val="' + listNumId + '"/></w:numPr>');
      if (/^(p|h[1-6])$/.test(tag) && element.getAttribute("data-revision-id")) {
        paragraphProperties.push(`<w:rPr><w:del ${wordRevisionAttributes(element)}/></w:rPr>`);
      }
      const marks = tag === "th" || element.closest("th") ? { bold: true } : {};
      let taskMark = "";
      if (element.getAttribute?.("data-type") === "taskItem") {
        const checked = element.getAttribute("data-checked") === "true";
        const glyph = serializeTextRun(checked ? "☑" : "☐", { fontFamily: "Segoe UI Symbol" });
        taskMark = '<w:sdt><w:sdtPr><w:id w:val="' + nextTaskControlId++ + '"/><w14:checkbox><w14:checked w14:val="' + Number(checked) +
          '"/><w14:checkedState w14:val="2611" w14:font="Segoe UI Symbol"/><w14:uncheckedState w14:val="2610" w14:font="Segoe UI Symbol"/>' +
          '</w14:checkbox></w:sdtPr><w:sdtContent>' + glyph + '</w:sdtContent></w:sdt>' + serializeTextRun(" ", marks);
      }
      const runs = taskMark + [...element.childNodes].map((node) => serializeInline(node, marks)).join("") || "<w:r><w:t></w:t></w:r>";
      const bookmark = headingBookmarks.get(element);
      const start = bookmark ? '<w:bookmarkStart w:id="' + bookmark.id + '" w:name="' + bookmark.name + '"/>' : "";
      const end = bookmark ? '<w:bookmarkEnd w:id="' + bookmark.id + '"/>' : "";
      output.push("<w:p>" + (paragraphProperties.length ? "<w:pPr>" + paragraphProperties.join("") + "</w:pPr>" : "") + start + runs + end + "</w:p>");
    }

    function tableXml(table) {
      const rows = [...table.querySelectorAll("tr")].filter((row) => row.closest("table") === table);
      if (!rows.length) { unsupported.add("empty tables"); return ""; }
      const cellsByRow = rows.map((row) => [...row.children].filter((cell) => ["td", "th"].includes(cell.tagName.toLowerCase())));
      const layouts = [];
      let activeVertical = [];
      let columnCount = 0;
      let invalidWidth = false;

      rows.forEach((row, rowIndex) => {
        const occupied = new Set();
        const placements = [];
        for (const merge of activeVertical) {
          placements.push({ start: merge.start, span: merge.span, merge: "continue" });
          for (let column = merge.start; column < merge.start + merge.span; column++) occupied.add(column);
        }

        const nextVertical = activeVertical.filter((merge) => merge.remaining > 1)
          .map((merge) => ({ ...merge, remaining: merge.remaining - 1 }));
        for (const cell of cellsByRow[rowIndex]) {
          const span = Math.max(1, Math.min(50, cell.colSpan || 1));
          let start = 0;
          while (true) {
            while (occupied.has(start)) start++;
            let conflictOffset = -1;
            for (let offset = 1; offset < span; offset++) {
              if (occupied.has(start + offset)) { conflictOffset = offset; break; }
            }
            if (conflictOffset < 0) break;
            start += conflictOffset;
          }
          if (start + span > 50) { unsupported.add("tables over 50 columns"); invalidWidth = true; return; }
          for (let column = start; column < start + span; column++) occupied.add(column);

          const requestedRowSpan = Math.max(1, Math.min(50, cell.rowSpan || 1));
          const remainingRows = rows.length - rowIndex;
          const rowSpan = Math.min(requestedRowSpan, remainingRows);
          if (rowSpan < requestedRowSpan) unsupported.add("vertical spans beyond the final table row");
          placements.push({ start, span, cell, merge: rowSpan > 1 ? "restart" : "", rowSpan });
          if (rowSpan > 1) nextVertical.push({ start, span, remaining: rowSpan - 1 });
        }
        activeVertical = nextVertical;
        if (occupied.size) columnCount = Math.max(columnCount, Math.max(...occupied) + 1);
        layouts.push({ row, placements });
      });

      if (invalidWidth) return "";
      if (!columnCount || columnCount > 50 || rows.length > 1000) {
        unsupported.add("tables over 1,000 rows or 50 columns");
        return "";
      }
      const columnWidth = Math.floor(tableContentWidth / columnCount);
      const borders = ["top", "left", "bottom", "right", "insideH", "insideV"].map((side) => '<w:' + side + ' w:val="single" w:sz="4" w:space="0" w:color="C6CDD8"/>').join("");
      let xml = '<w:tbl><w:tblPr><w:tblW w:w="' + tableContentWidth + '" w:type="dxa"/><w:tblBorders>' + borders + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="80" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>';
      for (let column = 0; column < columnCount; column++) xml += '<w:gridCol w:w="' + columnWidth + '"/>';
      xml += '</w:tblGrid>';
      for (const layout of layouts) {
        const row = layout.row;
        const placements = new Map(layout.placements.map((placement) => [placement.start, placement]));
        xml += '<w:tr>' + (row.parentElement?.tagName.toLowerCase() === "thead" ? '<w:trPr><w:tblHeader w:val="true"/></w:trPr>' : "");
        let column = 0;
        while (column < columnCount) {
          const placement = placements.get(column);
          if (!placement) {
            xml += '<w:tc><w:tcPr><w:tcW w:w="' + columnWidth + '" w:type="dxa"/></w:tcPr><w:p/></w:tc>';
            column++;
            continue;
          }
          const span = Math.min(columnCount - column, placement.span);
          const width = columnWidth * span;
          if (placement.merge === "continue") {
            xml += '<w:tc><w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/>' + (span > 1 ? '<w:gridSpan w:val="' + span + '"/>' : "") + '<w:vMerge/></w:tcPr><w:p/></w:tc>';
          } else {
            const cell = placement.cell;
            const verticalMerge = placement.merge === "restart" ? '<w:vMerge w:val="restart"/>' : "";
            xml += '<w:tc><w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/>' + (span > 1 ? '<w:gridSpan w:val="' + span + '"/>' : "") + verticalMerge + '</w:tcPr>';
            const cellContent = [];
            if (cell.children.length) walkBlocks(cell, "", 0, cellContent);
            else addParagraph(cell, "", 0, cellContent);
            xml += cellContent.join("") || "<w:p/>";
            xml += "</w:tc>";
          }
          column += span;
        }
        xml += "</w:tr>";
      }
      return xml + "</w:tbl>";
    }
    function walkBlocks(node, listKind = "", listLevel = 0, output = body, listNumId = 0) {
      let activeListNumId = listNumId;
      for (const child of [...node.children]) {
        const tag = child.tagName.toLowerCase();
        if (tag === "ol" && child.getAttribute("data-generated-toc") === "true" && headingBookmarks.size) {
          addContents(output);
          continue;
        }
        if (tag === "ul" || tag === "ol") { walkBlocks(child, tag, listLevel, output, listNumberingId(child, listLevel)); continue; }
        if (tag === "li") {
          const inlineChildren = [...child.children].filter((item) => ["ul", "ol"].includes(item.tagName.toLowerCase()));
          if (listLevel > 8) unsupported.add("list nesting deeper than nine levels");
          const copy = child.cloneNode(true);
          for (const nested of [...copy.children]) if (["ul", "ol"].includes(nested.tagName.toLowerCase())) nested.remove();
          const rawValue = listKind === "ol" ? child.getAttribute?.("value") : null;
          const itemValue = parseOrderedListOrdinal(rawValue);
          if (itemValue !== null) {
            activeListNumId = createListNumberingInstance("ol", listLevel, itemValue);
          }
          if (copy.getAttribute?.("data-type") === "taskItem") {
            addParagraph(copy, "", listLevel, output);
          } else addParagraph(copy, listKind || "ul", listLevel, output, activeListNumId);
          for (const nested of inlineChildren) walkBlocks(nested, nested.tagName.toLowerCase(), listLevel + 1, output, listNumberingId(nested, listLevel + 1));
          continue;
        }
        if (["p", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "pre"].includes(tag)) {
          if (tag === "blockquote" || tag === "pre") unsupported.add(tag === "pre" ? "code blocks" : "block quotes");
          addParagraph(child, listKind, listLevel, output, activeListNumId);
          continue;
        }
        if (tag === "table") { output.push(tableXml(child)); continue; }
        if (tag === "hr" && child.getAttribute("data-section-break") === "nextPage" && output === body) {
          const marker = Symbol("next-page section");
          const value = child.getAttribute("data-section-layout");
          const override = value ? documentModel.readSectionLayout(value) : null;
          nextSections.set(marker, override);
          output.push(marker);
          if (override) {
            const { width, right, left } = sectionPageSize(override);
            tableContentWidth = width - right - left;
          }
          continue;
        }
        if (tag === "hr") { output.push(child.getAttribute("data-page-break") === "true" ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="808080"/></w:pBdr></w:pPr><w:r><w:t></w:t></w:r></w:p>'); continue; }
        if (child.children.length) walkBlocks(child, listKind, listLevel, output, listNumId);
        else if (child.textContent.trim()) addParagraph(child, listKind, listLevel, output, activeListNumId);
      }
    }
    walkBlocks(source);
    const incompleteCommentIds = new Set([...commentEvents.values()].flat().map((event) => event.id));
    if (incompleteCommentIds.size) {
      for (const id of incompleteCommentIds) {
        const rangeMarker = new RegExp('<w:commentRange(?:Start|End) w:id="' + id + '"/>', "g");
        const reference = new RegExp('<w:r><w:commentReference w:id="' + id + '"/></w:r>', "g");
        for (let index = 0; index < body.length; index++) body[index] = body[index].replace(rangeMarker, "").replace(reference, "");
      }
      for (let index = exportedComments.length - 1; index >= 0; index--) {
        if (incompleteCommentIds.has(exportedComments[index].id)) exportedComments.splice(index, 1);
      }
      omittedCommentCount += incompleteCommentIds.size;
    }
    if (!body.length) body.push("<w:p><w:r><w:t></w:t></w:r></w:p>");
    let nextCommentParagraphId = 0;
    const commentParagraph = (line) => {
      const paragraphId = (0xC0000000 + nextCommentParagraphId++).toString(16).toUpperCase();
      return { paragraphId, xml: '<w:p w14:paraId="' + paragraphId + '"><w:r><w:t xml:space="preserve">' + wordXmlText(line) + "</w:t></w:r></w:p>" };
    };
    const commentsXml = exportedComments.length
      ? '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml">' + exportedComments.map((comment) => {
          const authorText = String(comment.author || "You").slice(0, 80);
          const author = wordXmlText(authorText);
          const initials = wordXmlText(authorText.trim().split(/\s+/).map((part) => part[0] || "").join("").slice(0, 9));
          const timestamp = new Date(Number(comment.createdAt));
          const date = Number.isNaN(timestamp.getTime()) ? new Date().toISOString() : timestamp.toISOString();
          const paragraphs = String(comment.body || "").replace(/\r\n?/g, "\n").split("\n").map(commentParagraph);
          comment.lastParagraphId = paragraphs.at(-1)?.paragraphId || "C0000000";
          return '<w:comment w:id="' + comment.id + '" w:author="' + author + '" w:initials="' + initials + '" w:date="' + date + '">' + paragraphs.map((paragraph) => paragraph.xml).join("") + "</w:comment>";
        }).join("") + "</w:comments>"
      : "";
    const commentsExtendedXml = exportedComments.length
      ? '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w15:commentsEx xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml">' + exportedComments.map((comment) => '<w15:commentEx w15:paraId="' + comment.lastParagraphId + '" w15:done="' + (comment.resolved ? "1" : "0") + '"/>').join("") + "</w15:commentsEx>"
      : "";

    const runningParts = { header: new Map(), footer: new Map() };
    function runningPartReference(kind, text, numbered = false) {
      const parts = runningParts[kind];
      if (!text && !numbered && !parts.size) return "";
      const key = JSON.stringify([text, numbered]);
      if (!parts.has(key)) {
        const partName = kind + (parts.size + 1) + ".xml";
        const id = `rId${nextRelationship++}`;
        const tag = kind === "header" ? "hdr" : "ftr";
        const content = text ? `<w:r><w:t xml:space="preserve">${wordXmlText(text)}${numbered ? " · " : ""}</w:t></w:r>` : "";
        const number = numbered ? '<w:fldSimple w:instr="PAGE"><w:r><w:t>1</w:t></w:r></w:fldSimple>' : "";
        const markup = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:${tag} xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:jc w:val="center"/></w:pPr>${content}${number}</w:p></w:${tag}>`;
        relationships.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${kind}" Target="${partName}"/>`);
        parts.set(key, { partName, id, markup });
      }
      return `<w:${kind}Reference w:type="default" r:id="${parts.get(key).id}"/>`;
    }
    const commentsRelationshipId = exportedComments.length ? `rId${nextRelationship++}` : "";
    const commentsExtendedRelationshipId = exportedComments.length ? `rId${nextRelationship++}` : "";
    const endnoteProperties = wordNotes.endnote.length ? '<w:endnotePr><w:numFmt w:val="lowerRoman"/></w:endnotePr>' : "";
    const sectionProperties = (layout, type) => {
      const { width, height, top, right, bottom, left } = sectionPageSize(layout);
      const orientation = layout.orientation === "landscape" ? ' w:orient="landscape"' : "";
      return `<w:sectPr>${runningPartReference("header", layout.header || "")}${runningPartReference("footer", layout.footer || "", Boolean(layout.pageNumbers))}${endnoteProperties}${type}<w:pgSz w:w="${width}" w:h="${height}"${orientation}/><w:pgMar w:top="${top}" w:right="${right}" w:bottom="${bottom}" w:left="${left}" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>`;
    };
    const nextPage = '<w:type w:val="nextPage"/>';
    let currentSectionLayout = exportLayout;
    const blocks = body.map((block) => {
      if (!nextSections.has(block)) return block;
      const properties = sectionProperties(currentSectionLayout, nextPage);
      currentSectionLayout = { ...currentSectionLayout, ...nextSections.get(block) };
      return `<w:p><w:pPr>${properties}</w:pPr></w:p>`;
    });
    const taskNamespaces = nextTaskControlId > 1
      ? ' xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" mc:Ignorable="w14"'
      : "";
    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"${taskNamespaces}><w:body>${blocks.join("")}${sectionProperties(currentSectionLayout, nextSections.size ? nextPage : "")}</w:body></w:document>`;
    const stylesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:sz w:val="22"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/></w:pPr><w:rPr><w:b/><w:sz w:val="28"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading4"><w:name w:val="heading 4"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/></w:pPr><w:rPr><w:b/><w:sz w:val="22"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading5"><w:name w:val="heading 5"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/></w:pPr><w:rPr><w:b/><w:sz w:val="20"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading6"><w:name w:val="heading 6"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/></w:pPr><w:rPr><w:b/><w:sz w:val="18"/></w:rPr></w:style></w:styles>';
    const bulletGlyphs = ["•", "○", "▪"];
    const numberingLevels = (format) => Array.from({ length: 9 }, (_, level) => `<w:lvl w:ilvl="${level}"><w:start w:val="1"/><w:numFmt w:val="${format}"/><w:lvlText w:val="${format === "bullet" ? bulletGlyphs[level % bulletGlyphs.length] : `%${level + 1}.`}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${(level + 1) * 720}" w:hanging="360"/></w:pPr></w:lvl>`).join("");
    const listNumberingXml = listNumberingInstances.map(({ id, abstractNumId, start, level }) => `<w:num w:numId="${id}"><w:abstractNumId w:val="${abstractNumId}"/>${start !== 1 ? `<w:lvlOverride w:ilvl="${level}"><w:startOverride w:val="${start}"/></w:lvlOverride>` : ""}</w:num>`).join("");
    const numberingXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="multilevel"/>${numberingLevels("bullet")}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="multilevel"/>${numberingLevels("decimal")}</w:abstractNum>${listNumberingXml}</w:numbering>`;
    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>${exportedComments.length ? '<Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/><Override PartName="/word/commentsExtended.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.commentsExtended+xml"/>' : ""}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`;
    const rootRelationships = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>';
    if (commentsRelationshipId) relationships.push(`<Relationship Id="${commentsRelationshipId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments" Target="comments.xml"/>`);
    if (commentsExtendedRelationshipId) relationships.push(`<Relationship Id="${commentsExtendedRelationshipId}" Type="http://schemas.microsoft.com/office/2011/relationships/commentsExtended" Target="commentsExtended.xml"/>`);
    for (const [kind, notes] of Object.entries(wordNotes)) {
      if (notes.length) relationships.push(`<Relationship Id="rId-${kind}s" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${kind}s" Target="${kind}s.xml"/>`);
    }
    const documentRelationships = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>${relationships.join("")}</Relationships>`;
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
    const coreProperties = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${wordXmlText(title())}</dc:title><dc:creator>adigunFreeDocEditor</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`;
    const appProperties = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>adigunFreeDocEditor</Application></Properties>';
    const files = { "[Content_Types].xml": contentTypes, "_rels/.rels": rootRelationships, "word/document.xml": documentXml, "word/styles.xml": stylesXml, "word/numbering.xml": numberingXml, "word/_rels/document.xml.rels": documentRelationships, "docProps/core.xml": coreProperties, "docProps/app.xml": appProperties };
    if (headingBookmarks.size) {
      const contentsStyles = Array.from({ length: 6 }, (_, index) =>
        '<w:style w:type="paragraph" w:styleId="TOC' + (index + 1) + '"><w:name w:val="toc ' + (index + 1) +
        '"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="' + (index * 240) + '"/></w:pPr></w:style>').join("");
      files["word/styles.xml"] = stylesXml.replace("</w:styles>", contentsStyles + "</w:styles>");
    }
    if (documentXml.includes('<w:pStyle w:val="Caption"/>')) {
      files["word/styles.xml"] = files["word/styles.xml"].replace("</w:styles>",
        '<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="Caption"/><w:basedOn w:val="Normal"/><w:rPr><w:i/><w:sz w:val="20"/></w:rPr></w:style></w:styles>');
    }
    for (const [kind, notes] of Object.entries(wordNotes)) {
      if (!notes.length) continue;
      files["[Content_Types].xml"] = files["[Content_Types].xml"].replace("</Types>",
        `<Override PartName="/word/${kind}s.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${kind}s+xml"/></Types>`);
      const entries = notes.map((note, index) => {
        const lines = note.split(/\r?\n/).map((line) => `<w:t xml:space="preserve">${wordXmlText(line)}</w:t>`).join("<w:br/>");
        return `<w:${kind} w:id="${index + 1}"><w:p><w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:${kind}Ref/></w:r><w:r><w:t xml:space="preserve"> </w:t>${lines}</w:r></w:p></w:${kind}>`;
      });
      files[`word/${kind}s.xml`] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:${kind}s xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:${kind} w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:${kind}><w:${kind} w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:${kind}>${entries.join("")}</w:${kind}s>`;
    }
    if (exportedComments.length) {
      files["word/comments.xml"] = commentsXml;
      files["word/commentsExtended.xml"] = commentsExtendedXml;
    }
    for (const [kind, parts] of Object.entries(runningParts)) {
      for (const { partName, markup } of parts.values()) {
        files[`word/${partName}`] = markup;
        files["[Content_Types].xml"] = files["[Content_Types].xml"].replace("</Types>",
          `<Override PartName="/word/${partName}" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${kind}+xml"/></Types>`);
      }
    }
    for (const image of images) files[`word/media/${image.fileName}`] = image.bytes;
    return { files, unsupported: [...unsupported], exportedCommentCount: exportedComments.length, omittedCommentCount };
  }

  function makeStoredZip(files) {
    const encoder = new TextEncoder();
    const crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; }
    const crc32 = (data) => { let crc = 0xffffffff; for (const byte of data) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8); return (crc ^ 0xffffffff) >>> 0; };
    const chunks = [];
    const central = [];
    let offset = 0;
    for (const [name, value] of Object.entries(files)) {
      const filename = encoder.encode(name); const data = value instanceof Uint8Array ? value : encoder.encode(value); const crc = crc32(data);
      const local = new Uint8Array(30 + filename.length); const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0, true); lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true); lv.setUint16(12, 33, true); lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true); lv.setUint16(26, filename.length, true); lv.setUint16(28, 0, true); local.set(filename, 30);
      chunks.push(local, data);
      const entry = new Uint8Array(46 + filename.length); const ev = new DataView(entry.buffer);
      ev.setUint32(0, 0x02014b50, true); ev.setUint16(4, 20, true); ev.setUint16(6, 20, true); ev.setUint16(8, 0, true); ev.setUint16(10, 0, true); ev.setUint16(12, 0, true); ev.setUint16(14, 33, true); ev.setUint32(16, crc, true); ev.setUint32(20, data.length, true); ev.setUint32(24, data.length, true); ev.setUint16(28, filename.length, true); ev.setUint16(30, 0, true); ev.setUint16(32, 0, true); ev.setUint16(34, 0, true); ev.setUint16(36, 0, true); ev.setUint32(38, 0, true); ev.setUint32(42, offset, true); entry.set(filename, 46); central.push(entry);
      offset += local.length + data.length;
    }
    const centralSize = central.reduce((sum, entry) => sum + entry.length, 0);
    const end = new Uint8Array(22); const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(4, 0, true); ev.setUint16(6, 0, true); ev.setUint16(8, central.length, true); ev.setUint16(10, central.length, true); ev.setUint32(12, centralSize, true); ev.setUint32(16, offset, true); ev.setUint16(20, 0, true);
    return new Blob([...chunks, ...central, end], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  }

  function docxExportWarnings(unsupported, omittedCommentCount) {
    const warnings = [];
    if (unsupported.length) warnings.push("This Word copy cannot preserve: " + unsupported.join(", ") + ".");
    if (omittedCommentCount > 0) warnings.push("This Word copy cannot match " + omittedCommentCount + " local " + (omittedCommentCount === 1 ? "comment" : "comments") + " to selected text, so they will be omitted.");
    return warnings;
  }
  function confirmDocxExport(warnings) {
    const dialog = $("#docx-export-warning-dialog");
    const list = $("#docx-export-warning-list");
    list.replaceChildren(...warnings.map((warning) => {
      const item = document.createElement("li");
      item.textContent = warning;
      return item;
    }));
    dialog.returnValue = "";
    return new Promise((resolve) => {
      dialog.addEventListener("close", () => resolve(dialog.returnValue === "export"), { once: true });
      dialog.showModal();
    });
  }
  async function exportDocx() {
    if (activePdfFile) { notify("Open an editable document before exporting a Word file."); return; }
    const source = document.createElement("div");
    source.innerHTML = documentModel.toHTML(documentModel.fromDOM(editor));
    try {
      for (const image of source.querySelectorAll("img")) if (typeof image.decode === "function") await image.decode();
    } catch { notify("Wait for the document images to finish loading, then export again."); return; }
    const wordPackage = makeWordPackage(source, { paper: paperSize, orientation: pageOrientation, margins: pageMargins, customMarginsMm: pageCustomMarginsMm, pageNumbers: pageNumbersEnabled, header: pageHeaderText, footer: pageFooterText }, reviewComments);
    const warnings = docxExportWarnings(wordPackage.unsupported, wordPackage.omittedCommentCount);
    if (warnings.length && !(await confirmDocxExport(warnings))) return;
    download(makeStoredZip(wordPackage.files), safeFilename(title()) + ".docx");
    const commentSummary = wordPackage.exportedCommentCount ? " " + wordPackage.exportedCommentCount + " local " + (wordPackage.exportedCommentCount === 1 ? "comment" : "comments") + " included." : "";
    const exportSummary = wordPackage.unsupported.length
      ? "Word file saved. Check unsupported content: " + wordPackage.unsupported.join(", ") + "."
      : "Word document downloaded with supported tables, images and page setup.";
    notify(exportSummary + commentSummary);
  }

  function exportHTML() {
    if (activePdfFile) { download(activePdfFile, activePdfFile.name); return; }
    const content = document.createElement("div");
    content.innerHTML = documentModel.toHTML(documentModel.fromDOM(editor));
    for (const task of content.querySelectorAll('li[data-type="taskItem"]')) {
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.disabled = true;
      checkbox.defaultChecked = task.dataset.checked === "true";
      checkbox.setAttribute("aria-label", task.textContent.trim());
      const firstParagraph = task.firstElementChild?.tagName === "P" ? task.firstElementChild : task;
      firstParagraph.prepend(checkbox, " ");
      task.style.listStyle = "none";
    }
    for (const equation of content.querySelectorAll("[data-equation-kind]")) {
      const { equationKind, equationFirst, equationSecond } = equation.dataset;
      equation.textContent = equationKind === "fraction" ? `(${equationFirst}) / (${equationSecond})`
        : equationKind === "power" ? `(${equationFirst})^(${equationSecond})` : equationFirst;
    }
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHTML(title())}</title></head><body>${content.innerHTML}</body></html>`;
    download(new Blob([html], { type: "text/html;charset=utf-8" }), `${safeFilename(title())}.html`);
    notify("HTML document exported.");
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function safeFilename(name) { return name.replace(/[\\/:*?"<>|]/g, "-").slice(0, 90) || "document"; }

  function toggleAssistant(open = assistant.classList.contains("hidden")) {
    if (open && window.matchMedia("(max-width: 1050px)").matches) {
      showReviewPanel(false);
      showOutlinePanel(false);
    }
    assistant.classList.toggle("hidden", !open);
    assistant.setAttribute("aria-hidden", String(!open));
    $("#assist-button").setAttribute("aria-expanded", String(open));
    updateAssistantLayout();
  }

  function updateAssistantLayout() {
    const docked = !assistant.classList.contains("hidden") && window.matchMedia("(min-width: 1200px)").matches;
    appShell.classList.toggle("assistant-docked", docked);
    assistant.classList.toggle("docked", docked);
    if (docked) setAssistantDockWidth(assistantDockWidth, false);
  }

  window.addEventListener("resize", updateAssistantLayout);

  function setAssistantDockWidth(width, persist = true) {
    const maximum = Math.max(260, Math.min(480, window.innerWidth - 720));
    assistantDockWidth = Math.min(maximum, Math.max(260, Math.round(width)));
    appShell.style.setProperty("--assistant-docked-width", `${assistantDockWidth}px`);
    assistantResizeHandle.setAttribute("aria-valuemax", String(maximum));
    assistantResizeHandle.setAttribute("aria-valuenow", String(assistantDockWidth));
    if (persist) {
      try { localStorage.setItem("adigun-assistant-dock-width", String(assistantDockWidth)); }
      catch { /* The current session can resize even when preferences cannot be stored. */ }
    }
  }

  let assistantResizeStart;
  assistantResizeHandle.addEventListener("pointerdown", (event) => {
    if (!appShell.classList.contains("assistant-docked")) return;
    event.preventDefault();
    assistantResizeStart = { pointerId: event.pointerId, x: event.clientX, width: assistantDockWidth };
    assistantResizeHandle.setPointerCapture(event.pointerId);
  });
  assistantResizeHandle.addEventListener("pointermove", (event) => {
    if (assistantResizeStart?.pointerId !== event.pointerId) return;
    setAssistantDockWidth(assistantResizeStart.width + assistantResizeStart.x - event.clientX);
  });
  const finishAssistantResize = (event) => {
    if (assistantResizeStart?.pointerId === event.pointerId) assistantResizeStart = undefined;
  };
  assistantResizeHandle.addEventListener("pointerup", finishAssistantResize);
  assistantResizeHandle.addEventListener("pointercancel", finishAssistantResize);
  assistantResizeHandle.addEventListener("keydown", (event) => {
    if (!appShell.classList.contains("assistant-docked")) return;
    const step = event.shiftKey ? 40 : 12;
    if (event.key === "ArrowLeft") setAssistantDockWidth(assistantDockWidth + step);
    else if (event.key === "ArrowRight") setAssistantDockWidth(assistantDockWidth - step);
    else if (event.key === "Home") setAssistantDockWidth(260);
    else if (event.key === "End") setAssistantDockWidth(480);
    else return;
    event.preventDefault();
  });

  function useAssistantFind() {
    if (window.matchMedia("(max-width: 1050px)").matches) toggleAssistant(false);
    openFindDialog();
  }

  function useAssistantReview() {
    if (activePdfFile || editor.contentEditable !== "true") {
      notify("Open an editable document to review comments and tracked changes.");
      return;
    }
    activeTab = "review";
    renderRibbon();
    showReviewPanel(true);
  }

  function buildOverview() {
    const text = editor.innerText.trim();
    const result = $("#overview-result");
    if (!text || activePdfFile) { result.hidden = true; notify("Open an editable document with text to build an overview."); return; }
    const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) || [];
    if (sentences.length <= 3) {
      result.innerHTML = `<h3>Quick overview · source sentences</h3>${sentences.map((s) => `<p>${escapeHTML(s)}</p>`).join("")}`;
    } else {
      const stopWords = new Set("a an and are as at be been but by for from had has have he her his i in is it its of on or our she that the their them there they this to was we were will with you your".split(" "));
      const frequency = new Map();
      for (const word of text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []) if (!stopWords.has(word)) frequency.set(word, (frequency.get(word) || 0) + 1);
      const ranked = sentences.map((sentence, index) => {
        const terms = sentence.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [];
        const score = terms.reduce((sum, word) => sum + (stopWords.has(word) ? 0 : frequency.get(word) || 0), 0) / Math.max(terms.length, 1);
        return { sentence, index, score };
      }).sort((a, b) => b.score - a.score).slice(0, Math.min(3, Math.ceil(sentences.length / 4))).sort((a, b) => a.index - b.index);
      result.innerHTML = `<h3>Quick overview · source sentences</h3>${ranked.map(({ sentence }) => `<p>${escapeHTML(sentence)}</p>`).join("")}`;
    }
    result.hidden = false;
  }

  function markDeleted(id, deleted) {
    const tx = database.transaction("documents", "readwrite");
    const store = tx.objectStore("documents");
    const request = store.get(id);
    request.onsuccess = () => { const doc = request.result; if (doc) store.put({ ...doc, deleted, updatedAt: Date.now() }); };
    tx.oncomplete = () => { notify(deleted ? "Document moved to Trash." : "Document restored."); showDocumentList(document.querySelector(".nav-item.active")?.dataset.view || "recent"); };
  }

  async function insertLocalImage(file) {
    imageInsertionRange = imageInsertionRange && editor.contains(imageInsertionRange.startContainer) ? imageInsertionRange : null;
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { notify("Choose a PNG, JPEG or GIF smaller than 8 MB."); return; }
    try {
      const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
      const signatures = [
        ["image/png", [137, 80, 78, 71, 13, 10, 26, 10]],
        ["image/jpeg", [255, 216, 255]],
        ["image/gif", [71, 73, 70, 56, 55, 97]],
        ["image/gif", [71, 73, 70, 56, 57, 97]],
      ];
      const type = signatures.find(([mime, bytes]) => mime === file.type && bytes.every((value, index) => header[index] === value))?.[0];
      if (!type) { notify("This image is not a valid PNG, JPEG or GIF file."); return; }
      const src = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("The image could not be read."));
        reader.readAsDataURL(file);
      });
      const image = document.createElement("img");
      image.src = src;
      image.alt = file.name.slice(0, 300);
      image.style.maxWidth = "100%";
      const paragraph = document.createElement("p");
      paragraph.append(image);
      const anchor = imageInsertionRange?.startContainer;
      const anchorElement = anchor?.nodeType === Node.ELEMENT_NODE ? anchor : anchor?.parentElement;
      const block = anchorElement?.closest("p,h1,h2,h3,blockquote,pre,li,table");
      if (block && editor.contains(block)) block.after(paragraph);
      else editor.append(paragraph);
      const tail = document.createElement("p");
      tail.innerHTML = "<br>";
      paragraph.after(tail);
      editor.focus();
      const selection = window.getSelection();
      selection?.removeAllRanges();
      const caret = document.createRange();
      caret.setStart(tail, 0);
      caret.collapse(true);
      selection?.addRange(caret);
      countWords();
      saveDocument();
      notify("Inserted “" + file.name + "” from this device.");
    } catch (error) {
      notify(error.message || "The image could not be inserted.");
    } finally {
      imageInsertionRange = undefined;
    }
  }

  function openImagePropertiesDialog(image = activeImage) {
    if (!image || !editor.contains(image)) { notify("Select an image in the document first."); return; }
    imagePropertiesTarget = image;
    $("#image-alt-text").value = image.alt || "";
    $("#image-width-pixels").value = String(Math.min(4096, Math.max(1, Number(image.getAttribute("width")) || image.naturalWidth || 600)));
    const alignmentBlock = image.closest("p,li,blockquote");
    const alignment = alignmentBlock ? getComputedStyle(alignmentBlock).textAlign : "left";
    $("#image-alignment").value = ["center", "right"].includes(alignment) ? alignment : "left";
    $("#image-alignment").disabled = !alignmentBlock;
    $("#image-properties-dialog").showModal();
    $("#image-alt-text").focus();
  }

  function setupAssistantDrag() {
    const handle = $("#adigun-drag-handle");
    let start;
    let sizeSaveTimer;
    try {
      const size = JSON.parse(localStorage.getItem("adigun-assistant-size") || "null");
      const maxWidth = Math.max(260, window.innerWidth - 20);
      const maxHeight = Math.max(230, window.innerHeight - 100);
      if (Number.isFinite(size?.width)) assistant.style.width = `${Math.min(maxWidth, Math.max(260, size.width))}px`;
      if (Number.isFinite(size?.height)) assistant.style.height = `${Math.min(maxHeight, Math.max(230, size.height))}px`;
    } catch { /* Ignore invalid optional size data. */ }
    if (window.ResizeObserver) new ResizeObserver(() => {
      if (assistant.classList.contains("hidden") || assistant.classList.contains("minimized")) return;
      clearTimeout(sizeSaveTimer);
      sizeSaveTimer = setTimeout(() => {
        try {
          localStorage.setItem("adigun-assistant-size", JSON.stringify({ width: Math.round(assistant.getBoundingClientRect().width), height: Math.round(assistant.getBoundingClientRect().height) }));
        } catch { /* Ignore unavailable optional size storage. */ }
      }, 180);
    }).observe(assistant);
    handle.addEventListener("pointerdown", (event) => {
      if (event.target.closest("button")) return;
      start = { x: event.clientX, y: event.clientY, left: assistant.offsetLeft, top: assistant.offsetTop };
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener("pointermove", (event) => {
      if (!start) return;
      const left = Math.max(8, Math.min(window.innerWidth - assistant.offsetWidth - 8, start.left + event.clientX - start.x));
      const top = Math.max(8, Math.min(window.innerHeight - 55, start.top + event.clientY - start.y));
      assistant.style.left = `${left}px`; assistant.style.top = `${top}px`; assistant.style.right = "auto";
    });
    const finish = () => { if (start) localStorage.setItem("adigun-assistant-position", JSON.stringify({ left: assistant.style.left, top: assistant.style.top })); start = undefined; };
    handle.addEventListener("pointerup", finish); handle.addEventListener("pointercancel", finish);
    try { const pos = JSON.parse(localStorage.getItem("adigun-assistant-position")); if (pos?.left && pos?.top) Object.assign(assistant.style, pos, { right: "auto" }); } catch { /* Ignore invalid optional position data. */ }
  }

  $("#new-document").addEventListener("click", () => { setMobileMenu(false); createDocument(); });
  $("#workspace-home").addEventListener("click", () => { setMobileMenu(false); showLanding(); });
  $("#new-document-tab").addEventListener("click", () => createDocument());
  documentTabList.addEventListener("click", (event) => {
    const close = event.target.closest("[data-close-document-tab]");
    if (close) { closeOpenDocumentTab(close.dataset.closeDocumentTab); return; }
    const tab = event.target.closest("[data-document-tab]");
    if (tab) activateOpenDocumentTab(tab.dataset.documentTab);
  });
  documentTabList.addEventListener("keydown", (event) => {
    const current = event.target.closest("[data-document-tab]");
    if (!current) return;
    const tabs = [...documentTabList.querySelectorAll("[data-document-tab]")];
    const index = tabs.indexOf(current);
    const targetIndex = event.key === "ArrowRight" ? (index + 1) % tabs.length
      : event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length
        : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : -1;
    if (targetIndex < 0) return;
    event.preventDefault();
    tabs[targetIndex].focus();
    activateOpenDocumentTab(tabs[targetIndex].dataset.documentTab);
  });
  $("#open-document").addEventListener("click", () => { setMobileMenu(false); openFilePicker(); });
  let pdfTransferPending = false;
  $("#pdf-preview-tools a").addEventListener("click", async (event) => {
    if (!activePdfFile || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (pdfTransferPending) return;
    const destination = event.currentTarget.href;
    const file = activePdfFile;
    const notice = $("#pdf-transfer-status");
    const fallback = $("#pdf-transfer-fallback");
    fallback.hidden = true;
    pdfTransferPending = true;
    try {
      if (file.size > 40 * 1024 * 1024) throw new Error("This PDF exceeds the workspace’s 40 MB limit.");
      notice.textContent = "Preparing the PDF…";
      const { stagePdfForWorkspace } = await import("./pdf-handoff.js");
      await stagePdfForWorkspace(file);
      location.assign(destination);
    } catch (error) {
      notice.textContent = file.size > 40 * 1024 * 1024 ? error.message : "Could not transfer this PDF. Choose it again in the PDF workspace.";
      fallback.hidden = false;
    } finally {
      pdfTransferPending = false;
    }
  });
  $("#mobile-menu").addEventListener("click", () => setMobileMenu(!$("#workspace-nav").classList.contains("mobile-open")));
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!$("#workspace-nav").classList.contains("mobile-open") || !(target instanceof Element)) return;
    if (target.closest("#workspace-nav") || target.closest("#mobile-menu")) return;
    setMobileMenu(false);
  });
  filePicker.addEventListener("change", () => { const file = filePicker.files[0]; filePicker.accept = acceptedFileTypes; filePicker.value = ""; if (file) importFile(file); });
  conversionFilePicker.addEventListener("change", () => { const file = conversionFilePicker.files[0]; conversionFilePicker.value = ""; if (file) selectConversionSource(file); });
  $("#conversion-select-source").addEventListener("click", () => conversionFilePicker.click());
  $("#conversion-target").addEventListener("change", clearConversionResult);
  $("#conversion-run").addEventListener("click", runConversion);
  $("#conversion-download").addEventListener("click", () => { if (conversionOutputBlob) { download(conversionOutputBlob, conversionOutputName); notify("Converted file downloaded."); } });
  filePicker.addEventListener("cancel", () => { filePicker.accept = acceptedFileTypes; });
  imagePicker.addEventListener("change", () => { insertLocalImage(imagePicker.files[0]); imagePicker.value = ""; });
  editor.addEventListener("click", (event) => {
    const image = event.target.closest?.("img");
    activeImage = image && editor.contains(image) ? image : null;
    if (activeImage) {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNode(activeImage);
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
    updateRibbonSelection();
  });
  $("#image-properties-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const image = imagePropertiesTarget;
    if (!image || !editor.contains(image)) { $("#image-properties-dialog").close(); notify("That image is no longer in the document."); return; }
    const widthInput = $("#image-width-pixels");
    const width = widthInput.valueAsNumber;
    if (!Number.isInteger(width) || width < 1 || width > 4096) { widthInput.reportValidity(); return; }
    image.alt = $("#image-alt-text").value.slice(0, 300);
    image.setAttribute("width", String(width));
    image.style.maxWidth = "100%";
    const alignmentBlock = image.closest("p,li,blockquote");
    if (alignmentBlock) alignmentBlock.style.textAlign = $("#image-alignment").value;
    activeImage = image;
    $("#image-properties-dialog").close();
    countWords();
    saveDocument();
    notify("Image description and size updated.");
  });
  $("#image-properties-dialog").addEventListener("close", () => { imagePropertiesTarget = null; });
  $("#close-image-properties").addEventListener("click", () => $("#image-properties-dialog").close());
  $("#cancel-image-properties").addEventListener("click", () => $("#image-properties-dialog").close());
  titleInput.addEventListener("input", () => { $("#stage-title").textContent = title(); saveDocument(); });
  window.addEventListener("resize", applyPaperCanvasMinimumHeight);
  if (window.ResizeObserver) {
    editorResizeObserver = new ResizeObserver(applyPaperCanvasMinimumHeight);
    editorResizeObserver.observe(editorContainer);
  }
  editorContainer.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "Backspace" && event.key !== "Delete") return;
    if (window.getSelection()?.isCollapsed !== false) return;
    const type = event.key === "Backspace" ? "deleteContentBackward" : "deleteContentForward";
    if (handleTrackedBeforeInput(event, type)) event.stopPropagation();
  }, true);
  editorContainer.addEventListener("beforeinput", (event) => {
    if (event.defaultPrevented) return;
    if (event.target?.id === "document-list-search") return;
    handleTrackedBeforeInput(event);
  }, true);
  editor.addEventListener("input", (event) => {
    if (event.target?.id === "document-list-search") { filterSavedDocumentList(event.target.value); return; }
    if (activeWorkspaceMode !== "document") return;
    countWords();
    clearTimeout(reviewHighlightTimer);
    reviewHighlightTimer = setTimeout(() => { updateReviewHighlights(); renderTrackedChanges(); }, 350);
    saveDocument();
    if (!replacingAllMatches && $("#find-dialog").open) refreshFindMatches(false);
  });
  $("#outline-search").addEventListener("input", renderOutline);
  $("#outline-pages").addEventListener("toggle", renderPageNavigation);
  const outlineWidth = $("#outline-width");
  const outlineWidthPreference = "adigun-docs-outline-width";
  function applyOutlineWidth() {
    $("#editor-layout").style.setProperty("--docs-outline-width", `${outlineWidth.valueAsNumber}px`);
  }
  try {
    const saved = Number(localStorage.getItem(outlineWidthPreference));
    if (saved >= Number(outlineWidth.min) && saved <= Number(outlineWidth.max)) outlineWidth.valueAsNumber = saved;
  } catch { /* A blocked browser store leaves the outline at its default width. */ }
  applyOutlineWidth();
  outlineWidth.addEventListener("input", applyOutlineWidth);
  outlineWidth.addEventListener("change", () => {
    try { localStorage.setItem(outlineWidthPreference, outlineWidth.value); }
    catch { /* The selected width still applies for this visit. */ }
  });
  $("#outline-text-search").addEventListener("input", renderOutlineTextResults);
  $("#toggle-outline").addEventListener("click", () => {
    const panel = $("#document-outline");
    showOutlinePanel(!panel.classList.contains("mobile-open"));
  });
  $("#reading-find").addEventListener("click", () => openFindDialog());
  $("#reading-print").addEventListener("click", () => void printDocument());
  $("#toggle-reading-view").addEventListener("click", (event) => {
    if (activeWorkspaceMode !== "document") return;
    const reading = appShell.classList.toggle("reading-document");
    $("#reading-find").hidden = !reading;
    $("#reading-print").hidden = !reading;
    if (liveEditor) liveEditor.setEditable(!reading, false);
    else editor.contentEditable = String(!reading);
    titleInput.readOnly = reading;
    event.currentTarget.setAttribute("aria-pressed", String(reading));
    event.currentTarget.textContent = reading ? "Edit document" : "Reading view";
    if (reading) {
      formatPainter = undefined;
      showReviewPanel(false);
      toggleAssistant(false);
    } else if (liveEditor) {
      liveEditor.view.focus();
    } else {
      editor.focus({ preventScroll: true });
    }
    updateRibbonSelection();
  });
  function goToDocumentPage(index) {
    if (activeWorkspaceMode !== "document") return;
    const sheet = editor.querySelectorAll(".document-sheet")[index];
    if (!sheet) return;
    if (!appShell.classList.contains("reading-document")) {
      const target = sheet.firstElementChild || sheet;
      editor.focus({ preventScroll: true });
      const range = document.createRange();
      range.selectNodeContents(target);
      range.collapse(true);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
    sheet.scrollIntoView({ block: "center", behavior: "auto" });
    scheduleCurrentPageNavigation();
  }
  $("#break-navigation-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-page-index]");
    if (button) goToDocumentPage(Number(button.dataset.pageIndex));
  });
  $("#document-page-jump").addEventListener("submit", (event) => {
    event.preventDefault();
    const page = event.currentTarget.elements.page;
    if (page.reportValidity()) goToDocumentPage(page.valueAsNumber - 1);
  });
  $("#outline-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-outline-index]");
    if (!button) return;
    const heading = editorOutlineHeadings()[Number(button.dataset.outlineIndex)];
    if (!heading) return;
    editor.focus({ preventScroll: true });
    const range = document.createRange();
    range.selectNodeContents(heading);
    range.collapse(true);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    heading.scrollIntoView({ block: "nearest", behavior: "auto" });
  });
  $("#export-html").addEventListener("click", exportHTML);
  $("#export-docx").addEventListener("click", exportDocx);
  $("#save-document").addEventListener("click", () => { saveDocument(true); notify("Saved in this browser."); });
  $("#undo").addEventListener("click", () => runCommand("undo"));
  $("#redo").addEventListener("click", () => runCommand("redo"));
  $("#zoom-out").addEventListener("click", () => setZoom(zoom - 10));
  $("#zoom-in").addEventListener("click", () => setZoom(zoom + 10));
  $("#zoom-fit").addEventListener("click", fitToWidth);
  const fullscreenButton = $("#studio-fullscreen");
  if (fullscreenButton && document.fullscreenEnabled && document.documentElement.requestFullscreen) {
    fullscreenButton.hidden = false;
    fullscreenButton.addEventListener("click", async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        notify("Fullscreen is unavailable in this browser window.");
      }
    });
    document.addEventListener("fullscreenchange", () => {
      const active = Boolean(document.fullscreenElement);
      fullscreenButton.setAttribute("aria-pressed", String(active));
      fullscreenButton.title = active ? "Exit fullscreen" : "Enter fullscreen";
    });
  }
  $("#paragraph-indent-ruler").addEventListener("input", (event) => setParagraphIndent(event.currentTarget.value));
  $("#assist-button").addEventListener("click", () => toggleAssistant());
  $("#assistant-find").addEventListener("click", useAssistantFind);
  $("#assistant-review").addEventListener("click", useAssistantReview);
  $("#close-adigun").addEventListener("click", () => toggleAssistant(false));
  $("#minimize-adigun").addEventListener("click", () => { assistant.classList.toggle("minimized"); $("#minimize-adigun").setAttribute("aria-label", assistant.classList.contains("minimized") ? "Restore Adigun" : "Minimize Adigun"); });
  function activateRibbonTab(tab) {
    if (!tab) return;
    activeTab = tab.dataset.tab;
    document.querySelectorAll(".ribbon-tab").forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("selected", selected);
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
    });
    $("#ribbon-tools").setAttribute("aria-labelledby", tab.id);
    renderRibbon();
  }
  $(".ribbon-tabs").addEventListener("click", (event) => {
    const tab = event.target.closest("[data-tab]");
    if (tab) activateRibbonTab(tab);
  });
  $(".ribbon-tabs").addEventListener("keydown", (event) => {
    const tabs = Array.from(document.querySelectorAll(".ribbon-tab"));
    const current = event.target.closest("[data-tab]");
    const index = tabs.indexOf(current);
    if (index < 0) return;
    let nextIndex;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;
    else return;
    event.preventDefault();
    tabs[nextIndex].focus();
    activateRibbonTab(tabs[nextIndex]);
  });
  function openKeyboardShortcuts() {
    const dialog = $("#keyboard-shortcuts-dialog");
    if (!dialog.open) dialog.showModal();
  }
  $("#keyboard-shortcuts").addEventListener("click", openKeyboardShortcuts);
  $("#keyboard-shortcuts-nav").addEventListener("click", openKeyboardShortcuts);

  function openSettings(activeItem) {
    setMobileMenu(false);
    setActiveNavigationItem(activeItem || document.querySelector('[data-view="settings"]'));
    $("#autosave-toggle").checked = autosave;
    $("#theme-toggle").checked = theme === "dark";
    $("#default-paper").value = defaultPageLayout.paper;
    $("#default-orientation").value = defaultPageLayout.orientation;
    $("#default-margins").value = defaultPageLayout.margins;
    $("#clear-local-data").disabled = !database;
    refreshLocalDataCount();
    $("#settings-dialog").showModal();
  }
  $(".sidebar").addEventListener("click", (event) => {
    const button = event.target.closest("[data-view]"); if (!button) return;
    setMobileMenu(false);
    setActiveNavigationItem(button);
    if (button.dataset.view === "templates") {
      $("#template-dialog").showModal();
    }
    else if (button.dataset.view === "settings") openSettings(button);
    else if (["convert", "merge", "compress", "unzip", "translate"].includes(button.dataset.view)) showFileToolWorkspace(button.dataset.view);
    else showDocumentList(button.dataset.view);
  });
  editor.addEventListener("click", (event) => {
    const openButton = event.target.closest("[data-open-id]"); if (openButton) openSaved(openButton.dataset.openId);
    if (event.target.closest("#empty-create")) createDocument();
    if (event.target.closest("#landing-create")) createDocument();
    if (event.target.closest("#landing-show-templates")) $("#template-dialog").showModal();
    const templateButton = event.target.closest("[data-template]");
    if (templateButton && documentTemplates[templateButton.dataset.template]) createDocument(documentTemplates[templateButton.dataset.template]);
    if (event.target.closest("#landing-open-file, [data-home-picker]")) openFilePicker();
    const homeTool = event.target.closest("[data-home-tool]");
    if (homeTool) document.querySelector(`.nav-item[data-view="${homeTool.dataset.homeTool}"]`)?.click();
    if (event.target.closest("#landing-all")) document.querySelector('[data-view="recent"]')?.click();
    const trashButton = event.target.closest("[data-trash-id]"); if (trashButton) markDeleted(trashButton.dataset.trashId, true);
    const restoreButton = event.target.closest("[data-restore-id]"); if (restoreButton) markDeleted(restoreButton.dataset.restoreId, false);
  });
  const ZIP_MAX_ARCHIVE_BYTES = 100 * 1024 * 1024;
  const ZIP_MAX_ENTRY_BYTES = 50 * 1024 * 1024;
  const ZIP_MAX_TOTAL_BYTES = 250 * 1024 * 1024;
  const ZIP_MAX_ENTRIES = 500;
  let extractedFiles = [];
  let unzipRunToken = 0;

  function formatToolBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function safeArchiveFileName(value) {
    const name = String(value || "").replace(/\\/g, "/");
    if (!name || name.startsWith("/") || /^[A-Za-z]:/.test(name)) return "";
    const parts = name.split("/");
    if (parts.some((part) => part === ".." || /[\u0000-\u001f\u007f]/.test(part))) return "";
    return parts.filter((part) => part && part !== ".").join("/");
  }

  function inspectZipArchive(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const minOffset = Math.max(0, bytes.length - 22 - 65535);
    let endRecord = -1;
    for (let offset = bytes.length - 22; offset >= minOffset; offset--) {
      if (view.getUint32(offset, true) === 0x06054b50 && offset + 22 + view.getUint16(offset + 20, true) === bytes.length) {
        endRecord = offset;
        break;
      }
    }
    if (endRecord < 0) throw new Error("This ZIP archive is incomplete or invalid.");
    if (view.getUint16(endRecord + 4, true) || view.getUint16(endRecord + 6, true)) throw new Error("Multi-disk ZIP archives are not supported.");
    const entriesOnDisk = view.getUint16(endRecord + 8, true);
    const entryCount = view.getUint16(endRecord + 10, true);
    const directorySize = view.getUint32(endRecord + 12, true);
    let cursor = view.getUint32(endRecord + 16, true);
    if (entriesOnDisk !== entryCount || entryCount === 0xffff || directorySize === 0xffffffff || cursor === 0xffffffff) throw new Error("ZIP64 and multi-disk archives are not supported in this release.");
    if (entryCount > ZIP_MAX_ENTRIES) throw new Error("This archive contains more than 500 entries.");
    const directoryEnd = cursor + directorySize;
    if (directoryEnd > endRecord || directoryEnd < cursor) throw new Error("The ZIP directory is outside the archive.");
    const entries = [];
    const names = new Set();
    let totalBytes = 0;
    const decoder = new TextDecoder();
    for (let index = 0; index < entryCount; index++) {
      if (cursor + 46 > directoryEnd || view.getUint32(cursor, true) !== 0x02014b50) throw new Error("The ZIP directory contains an invalid entry.");
      const flags = view.getUint16(cursor + 8, true);
      const method = view.getUint16(cursor + 10, true);
      const compressedSize = view.getUint32(cursor + 20, true);
      const originalSize = view.getUint32(cursor + 24, true);
      const nameLength = view.getUint16(cursor + 28, true);
      const extraLength = view.getUint16(cursor + 30, true);
      const commentLength = view.getUint16(cursor + 32, true);
      const localOffset = view.getUint32(cursor + 42, true);
      const next = cursor + 46 + nameLength + extraLength + commentLength;
      if (next > directoryEnd) throw new Error("A ZIP entry has invalid directory lengths.");
      const nameBytes = bytes.subarray(cursor + 46, cursor + 46 + nameLength);
      const name = decoder.decode(nameBytes);
      const isDirectory = /[\\/]$/.test(name);
      const safeName = safeArchiveFileName(name);
      if (!safeName) throw new Error("The archive contains an unsafe file path.");
      if (flags & 1) throw new Error("Password-protected ZIP files are not supported.");
      if (method !== 0 && method !== 8) throw new Error("The archive uses a compression method this tool does not support.");
      if (compressedSize === 0xffffffff || originalSize === 0xffffffff || localOffset === 0xffffffff) throw new Error("ZIP64 entries are not supported in this release.");
      if (!isDirectory) {
        if (names.has(safeName)) throw new Error("The archive contains duplicate file names.");
        names.add(safeName);
        if (originalSize > ZIP_MAX_ENTRY_BYTES) throw new Error("A file expands beyond the 50 MB per-file limit.");
        totalBytes += originalSize;
        if (totalBytes > ZIP_MAX_TOTAL_BYTES) throw new Error("The archive expands beyond the 250 MB total limit.");
        if (localOffset + 30 > cursor || view.getUint32(localOffset, true) !== 0x04034b50) throw new Error("A ZIP file entry has an invalid local header.");
        const localNameLength = view.getUint16(localOffset + 26, true);
        const localExtraLength = view.getUint16(localOffset + 28, true);
        const dataStart = localOffset + 30 + localNameLength + localExtraLength;
        if (dataStart + compressedSize > cursor) throw new Error("A ZIP file entry extends outside the data section.");
        entries.push({ name: safeName, compressedSize, originalSize, method });
      }
      cursor = next;
    }
    if (cursor !== directoryEnd) throw new Error("The ZIP directory length does not match its entries.");
    return entries;
  }

  function downloadToolFile(data, name, type = "application/octet-stream") {
    const blob = new Blob([data], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.hidden = true;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function zipWithLevel(files, level) {
    return new Promise((resolve, reject) => {
      if (typeof window.fflate?.zip !== "function") return reject(new Error("The local ZIP tool could not be loaded."));
      window.fflate.zip(files, { level }, (error, data) => error ? reject(error) : resolve(data));
    });
  }

  function renderExtractedFiles() {
    const list = $("#unzip-file-list");
    list.replaceChildren();
    if (!extractedFiles.length) {
      const empty = document.createElement("li");
      empty.className = "tool-file-empty";
      empty.textContent = "Extracted files will appear here.";
      list.append(empty);
      $("#unzip-download-all").disabled = true;
      return;
    }
    extractedFiles.forEach((file, index) => {
      const row = document.createElement("li");
      row.className = "tool-file-row";
      const name = document.createElement("span");
      name.textContent = file.name;
      const details = document.createElement("span");
      details.className = "tool-file-order-actions";
      const size = document.createElement("small");
      size.textContent = formatToolBytes(file.bytes.length);
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "↓";
      button.setAttribute("aria-label", "Download " + file.name);
      button.dataset.extractedIndex = String(index);
      details.append(size, button);
      row.append(name, details);
      list.append(row);
    });
    $("#unzip-download-all").disabled = false;
  }

  function extractZipFile(file) {
    const runToken = ++unzipRunToken;
    extractedFiles = [];
    renderExtractedFiles();
    if (!file) {
      $("#unzip-file-name").textContent = "No archive selected";
      $("#unzip-status").textContent = "Choose a ZIP file to view its contents.";
      return;
    }
    $("#unzip-file-name").textContent = file.name;
    if (!/\.zip$/i.test(file.name)) {
      $("#unzip-status").textContent = "Choose a file with a .zip extension.";
      return;
    }
    if (file.size > ZIP_MAX_ARCHIVE_BYTES) {
      $("#unzip-status").textContent = "ZIP files are limited to 100 MB.";
      return;
    }
    $("#unzip-status").textContent = "Checking ZIP contents…";
    file.arrayBuffer().then((buffer) => {
      if (runToken !== unzipRunToken) return;
      const bytes = new Uint8Array(buffer);
      const entries = inspectZipArchive(bytes);
      const names = new Set(entries.map((entry) => entry.name));
      $("#unzip-status").textContent = "Extracting " + entries.length + " files…";
      return new Promise((resolve, reject) => {
        if (typeof window.fflate?.unzip !== "function") return reject(new Error("The local ZIP tool could not be loaded."));
        window.fflate.unzip(bytes, { filter: (entry) => names.has(safeArchiveFileName(entry.name)) }, (error, output) => error ? reject(error) : resolve(output));
      }).then((output) => {
        if (runToken !== unzipRunToken) return;
        let totalBytes = 0;
        extractedFiles = entries.map((entry) => {
          const content = output[entry.name];
          if (Object.prototype.toString.call(content) !== "[object Uint8Array]" || content.length !== entry.originalSize) throw new Error("An extracted file did not match its ZIP directory size.");
          totalBytes += content.length;
          if (content.length > ZIP_MAX_ENTRY_BYTES || totalBytes > ZIP_MAX_TOTAL_BYTES) throw new Error("Extracted contents exceed this tool's size limits.");
          return { name: entry.name, bytes: content };
        });
        renderExtractedFiles();
        $("#unzip-status").textContent = extractedFiles.length + " files extracted · " + formatToolBytes(totalBytes) + " total";
      });
    }).catch((error) => {
      if (runToken !== unzipRunToken) return;
      extractedFiles = [];
      renderExtractedFiles();
      $("#unzip-status").textContent = error.message || "This ZIP file could not be extracted.";
    });
  }

  async function compressSelectedFile() {
    const file = $("#compress-file").files?.[0];
    if (!file) return;
    if (file.size > ZIP_MAX_ARCHIVE_BYTES) {
      $("#compress-status").textContent = "Files are limited to 100 MB.";
      return;
    }
    const button = $("#compress-run");
    button.disabled = true;
    $("#compress-status").textContent = "Compressing locally…";
    try {
      const level = { fast: 1, balanced: 6, maximum: 9 }[$("#compress-level").value] || 6;
      const bytes = new Uint8Array(await file.arrayBuffer());
      const output = await zipWithLevel({ [safeArchiveFileName(file.name) || "file"]: bytes }, level);
      const filename = file.name.replace(/[\\/]/g, "_") + ".zip";
      const reduction = file.size ? Math.round((1 - output.length / file.size) * 100) : 0;
      if (output.length >= file.size) {
        $("#compress-status").textContent = "This file is already compressed or did not shrink at this level. No larger ZIP was downloaded.";
        return;
      }
      $("#compress-status").textContent = "ZIP is " + reduction + "% smaller. Download started · " + formatToolBytes(output.length);
      downloadToolFile(output, filename, "application/zip");
    } catch (error) {
      $("#compress-status").textContent = error.message || "This file could not be compressed.";
    } finally {
      button.disabled = !$("#compress-file").files?.[0];
    }
  }

  let mergeQueue = [];
  function mergeQueueError() {
    if (mergeQueue.length < 2) return "Choose at least two documents.";
    if (mergeQueue.length > 20) return "Merge up to 20 documents at a time.";
    const allowed = /\.(docx|txt|md|markdown|html|htm|pdf)$/i;
    if (mergeQueue.some((file) => !allowed.test(file.name))) return "Merge supports DOCX, TXT, Markdown, HTML, and PDF files.";
    if (mergeQueue.some((file) => file.size > 20 * 1024 * 1024)) return "Each document must be 20 MB or smaller.";
    if (mergeQueue.reduce((total, file) => total + file.size, 0) > 80 * 1024 * 1024) return "Selected documents must total 80 MB or less.";
    return "";
  }

  async function mergeDocuments() {
    const validationError = mergeQueueError();
    if (validationError) { $("#merge-status").textContent = validationError; return; }
    const button = $("#merge-run");
    button.disabled = true;
    $("#merge-status").textContent = "Reading documents in the selected order…";
    const merged = document.createElement("div");
    const warnings = new Set();
    let totalExpandedBytes = 0;
    try {
      for (const file of mergeQueue) {
        const extension = file.name.split(".").pop().toLowerCase();
        if (file.size > 20 * 1024 * 1024) throw new Error(file.name + " exceeds the 20 MB per-document limit.");
        let html;
        if (extension === "docx") {
          const buffer = await file.arrayBuffer();
          const archive = inspectDocxArchive(buffer);
          totalExpandedBytes += Object.values(archive.partEntries).reduce((sum, part) => sum + part.expanded, 0);
          if (totalExpandedBytes > 250 * 1024 * 1024) throw new Error("The selected Word documents expand beyond the 250 MB safety limit.");
          if (!window.mammoth?.convertToHtml) throw new Error("The local Word import module did not load. Reload and try again.");
          const converted = await window.mammoth.convertToHtml({ arrayBuffer: buffer });
          const sanitized = sanitizeDocxHtml(converted.value);
          html = sanitized.html;
          if (sanitized.removed) warnings.add("Some unsupported or unsafe Word content was omitted.");
          if (converted.messages.some((message) => message.type === "warning")) warnings.add("Some Word compatibility details were simplified.");
          warnings.add("Word comments, tracked changes, page layout, and unsupported formatting may not be preserved.");
        } else if (extension === "pdf") {
          const extracted = await extractPdfText(file);
          html = conversionHTMLFromText(extracted.text);
          warnings.add("PDF selectable text was included; scanned page images and PDF layout are not retained.");
        } else {
          if (file.size > 12 * 1024 * 1024) throw new Error(file.name + " exceeds the 12 MB text and HTML limit.");
          const source = await file.text();
          if (extension === "html" || extension === "htm") {
            const sanitized = sanitizeDocxHtml(source, { fullPage: true });
            html = sanitized.html;
            if (sanitized.removed) warnings.add("Some unsupported or unsafe HTML content was omitted.");
          } else {
            html = conversionHTMLFromText(source);
            if (extension === "md" || extension === "markdown") warnings.add("Markdown is imported as plain text; its formatting is not rendered.");
          }
        }
        const section = document.createElement("section");
        const heading = document.createElement("h1");
        heading.textContent = file.name;
        section.append(heading);
        const parsed = new DOMParser().parseFromString("<main>" + html + "</main>", "text/html");
        const content = parsed.querySelector("main");
        if (content) section.append(...Array.from(content.childNodes).map((node) => document.importNode(node, true)));
        merged.append(section);
      }
      $("#merge-status").textContent = "Building the combined Word document…";
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const wordPackage = makeWordPackage(merged, {
        paper: defaultPageLayout.paper,
        orientation: defaultPageLayout.orientation,
        margins: defaultPageLayout.margins,
        pageNumbers: false,
        header: "",
        footer: "",
      });
      if (wordPackage.unsupported.length) warnings.add("The combined Word document omits unsupported content: " + wordPackage.unsupported.join(", ") + ".");
      const output = makeStoredZip(wordPackage.files);
      downloadToolFile(output, "merged-documents.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
      const warningText = warnings.size ? " " + Array.from(warnings).join(" ") : "";
      $("#merge-status").textContent = "Merge complete. Download started for " + mergeQueue.length + " documents." + warningText;
    } catch (error) {
      $("#merge-status").textContent = "Merge failed: " + (error.message || "The documents could not be merged.");
    } finally {
      button.disabled = Boolean(mergeQueueError());
    }
  }

  function renderMergeQueue() {
    const list = $("#merge-file-order");
    list.replaceChildren();
    if (!mergeQueue.length) {
      const empty = document.createElement("li");
      empty.className = "tool-file-empty";
      empty.textContent = "Files will appear here in merge order.";
      list.append(empty);
    }
    mergeQueue.forEach((file, index) => {
      const row = document.createElement("li");
      row.className = "tool-file-row";
      const name = document.createElement("span");
      name.textContent = file.name;
      const actions = document.createElement("span");
      actions.className = "tool-file-order-actions";
      for (const [action, label, disabled] of [["up", "Move up", index === 0], ["down", "Move down", index === mergeQueue.length - 1], ["remove", "Remove", false]]) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = action === "up" ? "↑" : action === "down" ? "↓" : "×";
        button.setAttribute("aria-label", label + " " + file.name);
        button.dataset.mergeAction = action;
        button.dataset.mergeIndex = String(index);
        button.disabled = disabled;
        actions.append(button);
      }
      row.append(name, actions);
      list.append(row);
    });
    const validationError = mergeQueueError();
    $("#merge-run").disabled = Boolean(validationError);
    $("#merge-status").textContent = validationError || (mergeQueue.length + " documents are ready in this order.");
  }
    $("#merge-files").addEventListener("change", (event) => { mergeQueue = Array.from(event.currentTarget.files || []); renderMergeQueue(); });
  $("#merge-run").addEventListener("click", mergeDocuments);
  $("#merge-file-order").addEventListener("click", (event) => {
    const button = event.target.closest("[data-merge-action]");
    if (!button) return;
    const index = Number(button.dataset.mergeIndex);
    const next = button.dataset.mergeAction === "up" ? index - 1 : button.dataset.mergeAction === "down" ? index + 1 : -1;
    if (button.dataset.mergeAction === "remove") mergeQueue.splice(index, 1);
    else if (next >= 0 && next < mergeQueue.length) [mergeQueue[index], mergeQueue[next]] = [mergeQueue[next], mergeQueue[index]];
    renderMergeQueue();
  });
  $("#compress-file").addEventListener("change", (event) => {
    const file = event.currentTarget.files?.[0];
    $("#compress-file-name").textContent = file?.name || "No file selected";
    $("#compress-file-size").textContent = file ? formatToolBytes(file.size) + " · Original preserved" : "Choose a file to begin.";
    $("#compress-run").disabled = !file || file.size > ZIP_MAX_ARCHIVE_BYTES;
    $("#compress-status").textContent = file ? "Ready to compress with the selected level." : "Choose a file to begin. Files up to 100 MB are supported.";
  });
  $("#compress-level").addEventListener("change", () => {
    if ($("#compress-file").files?.[0]) $("#compress-status").textContent = "Compression level set to " + $("#compress-level").selectedOptions[0].textContent + ".";
  });
  $("#compress-run").addEventListener("click", compressSelectedFile);
  $("#unzip-file").addEventListener("change", (event) => extractZipFile(event.currentTarget.files?.[0]));
  $("#unzip-file-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-extracted-index]");
    if (!button) return;
    const file = extractedFiles[Number(button.dataset.extractedIndex)];
    if (file) downloadToolFile(file.bytes, file.name);
  });
  $("#unzip-download-all").addEventListener("click", async () => {
    if (!extractedFiles.length) return;
    const button = $("#unzip-download-all");
    button.disabled = true;
    $("#unzip-status").textContent = "Preparing all extracted files…";
    try {
      const files = Object.fromEntries(extractedFiles.map((file) => [file.name, file.bytes]));
      const output = await zipWithLevel(files, 1);
      const sourceName = $("#unzip-file-name").textContent.replace(/.zip$/i, "");
      downloadToolFile(output, (sourceName || "extracted-files") + "-extracted.zip", "application/zip");
      $("#unzip-status").textContent = "Download started · " + formatToolBytes(output.length);
    } catch (error) {
      $("#unzip-status").textContent = error.message || "The extracted files could not be bundled.";
    } finally {
      button.disabled = extractedFiles.length === 0;
    }
  });
  $("#translate-file").addEventListener("change", async (event) => {
    const file = event.currentTarget.files?.[0];
    $("#translate-file-name").textContent = file?.name || "No document selected";
    $("#translate-file-type").textContent = file ? file.name.split(".").pop().toUpperCase() + " · Stored on this device" : "Choose a local document.";
    translationSourceText = "";
    translationOutputBlob = undefined;
    translationOutputName = "";
    if (file?.name.split(".").pop().toLowerCase() === "pdf") {
      $("#translate-status").textContent = "Extracting PDF text on this device…";
      try {
        const extracted = await extractPdfText(file);
        translationSourceText = extracted.text;
        $("#translate-status").textContent = "Selectable text extracted from " + extracted.pageCount + " PDF page" + (extracted.pageCount === 1 ? "" : "s") + " on this device. Choose a target language and Translate when ready.";
      } catch (error) {
        $("#translate-status").textContent = error.message || "Could not read text from this PDF.";
      }
    } else {
      $("#translate-status").textContent = translationProvider.endpoint ? "Document selected. Its text stays on this device until you choose Translate." : "Connect a LibreTranslate-compatible service to enable translation.";
    }
    updateTranslationControls();
  });
  $("#translate-connect").addEventListener("click", connectTranslationProvider);
  $("#translate-api-key").addEventListener("input", () => {
    translationProvider.apiKey = $("#translate-api-key").value.trim();
    const status = $("#translate-provider-status");
    if (translationProvider.endpoint && translationProvider.keyRequired) {
      status.textContent = translationProvider.apiKey
        ? "API key entered for this tab. Text is sent only when you select Translate."
        : "This service requires an API key to translate.";
    }
    updateTranslationControls();
  });
  $("#translate-source-language").addEventListener("change", () => { syncTranslationTargets(); updateTranslationControls(); });
  $("#translate-target-language").addEventListener("change", updateTranslationControls);
  $("#translate-output-format").addEventListener("change", () => { translationOutputBlob = undefined; translationOutputName = ""; $("#translate-status").textContent = "Output format changed. Translate again to prepare the selected format."; updateTranslationControls(); });
  $("#translate-run").addEventListener("click", runTranslation);
  $("#translate-download").addEventListener("click", () => {
    if (translationOutputBlob && translationOutputName) downloadToolFile(translationOutputBlob, translationOutputName, translationOutputBlob.type);
  });
  $("#close-templates").addEventListener("click", () => $("#template-dialog").close());
  $("#template-dialog").addEventListener("click", (event) => {
    const button = event.target.closest("[data-template]");
    if (!button || !documentTemplates[button.dataset.template]) return;
    $("#template-dialog").close();
    createDocument(documentTemplates[button.dataset.template]);
  });
  $("#build-overview").addEventListener("click", buildOverview);
  $("#table-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const rows = Number($("#table-rows").value);
    const columns = Number($("#table-columns").value);
    if (!Number.isInteger(rows) || !Number.isInteger(columns) || rows < 1 || rows > 50 || columns < 1 || columns > 20) { notify("Enter between 1–50 rows and 1–20 columns."); return; }
    const table = document.createElement("table");
    const head = document.createElement("thead");
    const headerRow = document.createElement("tr");
    for (let column = 0; column < columns; column++) { const cell = document.createElement("th"); cell.innerHTML = "<p><br></p>"; headerRow.append(cell); }
    head.append(headerRow);
    table.append(head);
    const body = document.createElement("tbody");
    for (let row = 1; row < rows; row++) {
      const record = document.createElement("tr");
      for (let column = 0; column < columns; column++) { const cell = document.createElement("td"); cell.innerHTML = "<p><br></p>"; record.append(cell); }
      body.append(record);
    }
    table.append(body);
    const selection = window.getSelection();
    const anchor = tableInsertionRange?.startContainer;
    const anchorElement = anchor?.nodeType === Node.ELEMENT_NODE ? anchor : anchor?.parentElement;
    const block = anchorElement?.closest("p,h1,h2,h3,blockquote,pre,li,table");
    if (block && editor.contains(block)) block.after(table);
    else editor.append(table);
    const trailingParagraph = document.createElement("p");
    trailingParagraph.innerHTML = "<br>";
    table.after(trailingParagraph);
    editor.focus();
    selection?.removeAllRanges();
    const caret = document.createRange();
    caret.setStart(trailingParagraph, 0);
    caret.collapse(true);
    selection?.addRange(caret);
    countWords();
    saveDocument();
    tableInsertionRange = undefined;
    tableInsertionRange = undefined;
    $("#table-dialog").close();
    notify("Inserted a " + rows + " × " + columns + " table. Type in a cell to fill it.");
  });
  $("#cancel-table").addEventListener("click", () => $("#table-dialog").close());
  $("#apply-page-header-footer").addEventListener("click", () => setPageHeaderFooter($("#page-header-text").value, $("#page-footer-text").value));
  $("#apply-custom-margins").addEventListener("click", applyCustomMargins);
  $("#autosave-toggle").addEventListener("change", (event) => { autosave = event.target.checked; localStorage.setItem("adigun-autosave", String(autosave)); if (autosave) saveDocument(); else setSaveStatus("Autosave off"); });
  $("#theme-toggle").addEventListener("change", (event) => setTheme(event.target.checked ? "dark" : "light"));
  $("#spellcheck-language").addEventListener("change", (event) => setSpellcheckLanguage(event.target.value));
  $("#spellcheck-language-indicator").addEventListener("click", () => openSettings());
  $("#clear-local-data").addEventListener("click", () => {
    if (!database) { notify("Local document storage is unavailable in this browser."); return; }
    $("#clear-local-data-dialog").showModal();
  });
  $("#cancel-clear-local-data").addEventListener("click", () => $("#clear-local-data-dialog").close());
  $("#cancel-clear-local-data-close").addEventListener("click", () => $("#clear-local-data-dialog").close());
  $("#confirm-clear-local-data").addEventListener("click", deleteLocalDocuments);
  function saveDefaultPageLayout() {
    defaultPageLayout.paper = $("#default-paper").value === "letter" ? "letter" : "a4";
    defaultPageLayout.orientation = $("#default-orientation").value === "landscape" ? "landscape" : "portrait";
    defaultPageLayout.margins = ["narrow", "wide"].includes($("#default-margins").value) ? $("#default-margins").value : "normal";
    localStorage.setItem("adigun-page-defaults", JSON.stringify(defaultPageLayout));
    notify("New document defaults saved.");
  }
  $("#default-paper").addEventListener("change", saveDefaultPageLayout);
  $("#default-orientation").addEventListener("change", saveDefaultPageLayout);
  $("#default-margins").addEventListener("change", saveDefaultPageLayout);
  $("#find-form").addEventListener("submit", (event) => { event.preventDefault(); navigateFindMatch(1); });
  $("#find-query").addEventListener("input", () => { refreshFindMatches(true); if (findMatches.length) showFindMatch(0); });
  $("#find-match-case").addEventListener("change", () => { refreshFindMatches(true); if (findMatches.length) showFindMatch(0); });
  $("#find-next").addEventListener("click", () => navigateFindMatch(1));
  $("#find-previous").addEventListener("click", () => navigateFindMatch(-1));
  $("#replace-current").addEventListener("click", () => {
    if (currentFindIndex < 0) return;
    const index = currentFindIndex;
    if (!replaceFindMatch(findMatches[index], $("#replace-query").value)) { notify("The selected match could not be replaced."); return; }
    refreshFindMatches(false);
    if (findMatches.length) showFindMatch(Math.min(index, findMatches.length - 1));
    $("#find-query").focus();
  });
  $("#replace-all").addEventListener("click", () => {
    if (appShell.classList.contains("reading-document") || !findMatches.length || findMatchTotal > FIND_MATCH_LIMIT) return;
    const matches = [...findMatches];
    const replacement = $("#replace-query").value;
    const dialog = $("#find-dialog");
    dialog.close();
    let replaced = 0;
    replacingAllMatches = true;
    try {
      for (let index = matches.length - 1; index >= 0; index--) if (replaceFindMatch(matches[index], replacement, false)) replaced++;
    } finally {
      replacingAllMatches = false;
      dialog.showModal();
    }
    refreshFindMatches(true);
    if (findMatches.length) showFindMatch(0);
    notify(`Replaced ${replaced} match${replaced === 1 ? "" : "es"}.`);
  });
  $("#close-find").addEventListener("click", () => $("#find-dialog").close());
  $("#find-dialog").addEventListener("close", clearFindHighlights);
  $("#comment-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const body = $("#comment-text").value.trim();
    if (!body) { notify("Write a comment before posting."); return; }
    if (!pendingReviewAnchor) { notify("Select text in the document before adding a comment."); $("#comment-dialog").close(); return; }
    if (reviewComments.length >= 500) { notify("This document has reached the 500 comment limit."); return; }
    reviewComments.push({ id: crypto.randomUUID(), ...pendingReviewAnchor, body: body.slice(0, 2000), author: "You", createdAt: Date.now(), resolved: false });
    pendingReviewAnchor = null;
    $("#comment-dialog").close();
    renderReviewComments();
    showReviewPanel(true);
    saveDocument();
    notify("Comment added and saved with this document.");
  });
  const closeCommentDialog = () => { pendingReviewAnchor = null; $("#comment-dialog").close(); };
  $("#cancel-comment").addEventListener("click", closeCommentDialog);
  $("#close-comment").addEventListener("click", closeCommentDialog);
  $("#comment-dialog").addEventListener("close", () => { pendingReviewAnchor = null; });
  $("#close-review-comments").addEventListener("click", () => showReviewPanel(false));
  $("#review-filter-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-review-filter]");
    if (!button) return;
    reviewFilter = button.dataset.reviewFilter;
    for (const item of $("#review-filter-list").querySelectorAll("[data-review-filter]")) item.setAttribute("aria-pressed", String(item === button));
    renderReviewComments();
  });
  $("#review-search").addEventListener("input", (event) => { reviewSearch = event.target.value; renderReviewComments(); });
  $("#tracked-revision-list").addEventListener("click", (event) => {
    const go = event.target.closest("[data-revision-go]");
    if (go) { goToTrackedRevision(go.dataset.revisionGo); return; }
    const button = event.target.closest("[data-revision-action]");
    if (button && ["accept", "reject"].includes(button.dataset.revisionAction)) resolveTrackedRevision(button.dataset.revisionId, button.dataset.revisionAction);
  });
  $("#tracked-revision-actions").addEventListener("click", (event) => {
    const button = event.target.closest("[data-revision-action]");
    if (!button) return;
    if (button.dataset.revisionAction === "accept-all") resolveAllTrackedRevisions(true);
    if (button.dataset.revisionAction === "reject-all") resolveAllTrackedRevisions(false);
  });
  $("#review-comment-list").addEventListener("click", (event) => {
    const go = event.target.closest("[data-comment-go]");
    if (go) { goToReviewComment(go.dataset.commentGo); return; }
    const resolve = event.target.closest("[data-comment-resolve]");
    if (!resolve) return;
    const comment = reviewComments.find((item) => item.id === resolve.dataset.commentResolve);
    if (!comment) return;
    comment.resolved = !comment.resolved;
    renderReviewComments();
    saveDocument();
    notify(comment.resolved ? "Comment resolved." : "Comment reopened.");
  });
  function handleKeyboardShortcut(event) {
    const nav = $("#workspace-nav");
    if (nav.classList.contains("mobile-open") && document.querySelector("dialog[open]")) return;
    if (event.key === "Tab" && nav.classList.contains("mobile-open")) {
      const controls = [...nav.querySelectorAll("button:not(:disabled), a[href], summary")]
        .filter((control) => control.tabIndex >= 0 && control.getClientRects().length);
      const first = controls[0];
      const last = controls.at(-1);
      const active = document.activeElement;
      if (first && (!controls.includes(active) || active === (event.shiftKey ? first : last))) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
      return;
    }
    if (event.key === "Escape" && $("#workspace-nav").classList.contains("mobile-open")) {
      setMobileMenu(false);
      $("#mobile-menu").focus();
      return;
    }
    if (event.key === "Escape" && formatPainter) {
      formatPainter = undefined;
      updateRibbonSelection();
    }
    const mod = event.ctrlKey || event.metaKey;
    if (!mod || event.altKey) return;
    const key = event.key.toLowerCase();
    if (appShell.classList.contains("reading-document")) {
      if (key === "f") { event.preventDefault(); openFindDialog(); }
      return;
    }
    if (key === "enter" && !event.shiftKey) {
      const selection = window.getSelection();
      if (editor.contentEditable === "true" && !$("#editor-card").classList.contains("landing") && selection?.rangeCount && editor.contains(selection.anchorNode)) {
        event.preventDefault();
        runTool("page-break");
      }
    }
    else if (key === "s") { event.preventDefault(); saveDocument(true); notify("Saved in this browser."); }
    else if (key === "f") { event.preventDefault(); openFindDialog(); }
    else if (key === "h") { event.preventDefault(); openFindDialog(true); }
  }
  document.addEventListener("keydown", handleKeyboardShortcut);
  const documentStage = $("#document-stage");
  let fileDragDepth = 0;
  function isFileDrag(event) {
    return Array.from(event.dataTransfer?.types || []).includes("Files");
  }
  documentStage.addEventListener("dragenter", (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    fileDragDepth++;
    $("#editor-card").classList.add("drop-active");
  });
  documentStage.addEventListener("dragover", (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  });
  documentStage.addEventListener("dragleave", (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    fileDragDepth = Math.max(0, fileDragDepth - 1);
    if (!fileDragDepth) $("#editor-card").classList.remove("drop-active");
  });
  documentStage.addEventListener("drop", (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    fileDragDepth = 0;
    $("#editor-card").classList.remove("drop-active");
    importFile(event.dataTransfer.files[0]);
  });

  document.addEventListener("selectionchange", updateRibbonSelection);
  for (const event of ["click", "keyup", "mouseup", "input", "focusin"]) editor.addEventListener(event, updateRibbonSelection);
  window.addEventListener("resize", () => {
    if (window.matchMedia("(min-width: 1051px)").matches) setMobileMenu(false);
    if (window.matchMedia("(max-width: 1050px)").matches && (!$("#review-comments").hidden || $("#document-outline").classList.contains("mobile-open"))) toggleAssistant(false);
    scheduleEditorPagination();
  }, { passive: true });
  const overview = $("#product-overview");
  const overviewMotion = $("#overview-preview-motion");
  if (overviewMotion) {
    overviewMotion.hidden = false;
    overviewMotion.addEventListener("click", () => {
      const paused = overview.classList.toggle("motion-paused");
      overviewMotion.setAttribute("aria-pressed", String(paused));
    });
  }
  const fileToolRoutes = new Set(["convert", "merge", "compress", "unzip", "translate"]);
  let workspaceReady = false;
  function activeFileTool(hash = location.hash) {
    const tool = hash === "#convert" ? "convert" : hash.startsWith("#studio/") ? hash.slice(8) : "";
    return fileToolRoutes.has(tool) ? tool : "";
  }
  function syncProductRoute(event) {
    if (!overview) return;
    const wasStudio = overview.hidden;
    const hash = location.hash;
    const tool = activeFileTool();
    const docs = hash === "#studio/docs";
    const studio = Boolean(tool) || docs || ["#studio", "#workspace"].includes(hash);
    overview.hidden = studio;
    document.body.classList.toggle("studio-route", studio);
    document.querySelector(".app-shell").hidden = !studio;
    if (!studio) setMobileMenu(false);
    if (!studio) {
      for (const link of overview.querySelectorAll(".overview-nav nav a")) {
        if (link.hash === (hash || "#overview")) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
    }
    if (tool && workspaceReady) document.querySelector(`.nav-item[data-view="${tool}"]`)?.click();
    if (!tool && studio && workspaceReady && event?.oldURL && activeFileTool(new URL(event.oldURL).hash)) showLanding();
    if (docs) queueMicrotask(async () => {
      await workspaceStartup;
      if (location.hash === "#studio/docs" && activeWorkspaceMode !== "document") await createDocument();
    });
    if (!studio && (hash === "#overview" || !hash)) {
      if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
      if (hash === "#overview") history.replaceState(history.state, "", location.pathname + location.search);
    }
    if (event && studio !== wasStudio && (studio || !hash || hash === "#overview")) {
      const focusTarget = studio ? $("#workspace") : $("#overview-heading");
      requestAnimationFrame(() => {
        if (overview.hidden === studio && !focusTarget.closest("[inert]")) focusTarget.focus({ preventScroll: true });
      });
    }
  }
  syncProductRoute();
  window.addEventListener("hashchange", syncProductRoute);
  renderRibbon(); setupAssistantDrag(); countWords();
  if (window.matchMedia("(max-width: 700px)").matches) toggleAssistant(false);
  const workspaceStartup = openDatabase().then(() => {
    setStorageAvailability(true);
    setSaveStatus("Saved");
    workspaceReady = true;
    if (activeFileTool()) syncProductRoute();
    else return restoreOpenDocumentTabs();
  }).catch(() => { setStorageAvailability(false); setSaveStatus("Local save unavailable"); notify("Local saving is unavailable in this browser."); showLanding(); });
})();




