(() => {
  const $ = (id) => document.getElementById(id);
  const storageKey = "adigun-slides-v1";
  const maxSlides = 40;
  const defaultDeckName = "Untitled presentation";
  const blank = () => ({ title: "", content: "" });
  const newDeck = () => ({ name: defaultDeckName, size: "wide", active: 0, slides: [blank()] });
  const slideShow = $("slide-show");
  const animationDialog = $("slide-animation-dialog");
  const animationForm = animationDialog.querySelector("form");
  const animationPanel = $("slide-animation-panel");
  const animationList = $("slide-animation-list");
  const transitionDialog = $("slide-transition-dialog");
  const transitionForm = transitionDialog.querySelector("form");
  const { normalizeTransition, transitionFrames, normalizeObjects, normalizeObjectLink, normalizeSlideBackground, normalizeBodySize, slidePalette, tableLimit, tableCellLimit, imageLimit, imageData } = window.AdigunPresentation;
  const effects = {
    fade: [{ opacity: 0 }, { opacity: 1 }],
    rise: [{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "translateY(0)" }],
    pulse: [{ transform: "scale(1)" }, { transform: "scale(1.04)" }, { transform: "scale(1)" }],
    exit: [{ opacity: 1 }, { opacity: 0 }],
    drift: [{ transform: "translateX(0)" }, { transform: "translateX(24px)" }, { transform: "translateX(0)" }],
  };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const playing = new Map();
  const effectTimers = new Set();
  let manualEffect = 0;
  let editingEffect;
  let transitioning;
  let advanceTimer;
  let deck = newDeck();
  let presentedSlide = 0;
  let draggedSlide = null;
  let selectedObject = null;
  const selectedObjects = new Set();
  let objectClipboard;
  const editPaper = $("slide-edit-paper");
  const editViewport = $("slide-edit-viewport");
  const slideLayout = $("slide-layout");
  const sorterToggle = $("slide-sorter-toggle");
  const thumbnailsToggle = $("slide-thumbnails-toggle");
  const thumbnailWidth = $("slide-thumbnail-width");
  const thumbnailPreferenceKey = "adigun-slide-thumbnails";
  function applyThumbnailWidth() {
    slideLayout.style.setProperty("--slide-thumbnail-width", `${thumbnailWidth.valueAsNumber}px`);
  }
  function saveThumbnailPreference() {
    try {
      localStorage.setItem(thumbnailPreferenceKey, JSON.stringify({
        width: thumbnailWidth.valueAsNumber,
        collapsed: slideLayout.hasAttribute("data-thumbnails-hidden"),
      }));
    } catch { /* The controls still work when browser storage is unavailable. */ }
  }
  try {
    const preference = JSON.parse(localStorage.getItem(thumbnailPreferenceKey));
    if (Number.isFinite(preference?.width)) thumbnailWidth.valueAsNumber = preference.width;
    slideLayout.toggleAttribute("data-thumbnails-hidden", preference?.collapsed === true);
  } catch { /* Use the default layout for invalid or unavailable preferences. */ }
  applyThumbnailWidth();
  thumbnailWidth.addEventListener("input", applyThumbnailWidth);
  thumbnailWidth.addEventListener("change", saveThumbnailPreference);
  function syncThumbnails() {
    const sorter = slideLayout.hasAttribute("data-sorter");
    const expanded = sorter || !slideLayout.hasAttribute("data-thumbnails-hidden");
    thumbnailsToggle.hidden = sorter;
    thumbnailsToggle.setAttribute("aria-expanded", String(expanded));
    thumbnailsToggle.textContent = expanded ? "Hide thumbnails" : "Show thumbnails";
    $("slide-list").hidden = !expanded;
  }
  thumbnailsToggle.addEventListener("click", () => {
    slideLayout.toggleAttribute("data-thumbnails-hidden");
    syncThumbnails();
    saveThumbnailPreference();
  });
  syncThumbnails();
  const statusView = $("slide-status-view");
  const statusNotes = $("slide-status-notes");
  const notesPanel = $("slide-notes-panel");
  const ribbonZoom = $("slide-zoom");
  const statusZoom = $("slide-status-zoom");
  statusZoom.replaceChildren(...[...ribbonZoom.options].map((option) => option.cloneNode(true)));
  statusZoom.value = ribbonZoom.value;
  function showSorter(open) {
    slideLayout.toggleAttribute("data-sorter", open);
    syncThumbnails();
    sorterToggle.setAttribute("aria-pressed", String(open));
    statusView.setAttribute("aria-pressed", String(open));
    statusView.textContent = open ? "Edit slides" : "Slide sorter";
    statusNotes.disabled = statusZoom.disabled = ribbonZoom.disabled = open;
    $("slide-sorter-actions").hidden = !open;
    $("slide-work-area").hidden = open;
    renderList();
    if (open) $("slide-list").children[deck.active].firstElementChild.focus();
    else $("slide-title").focus();
  }
  for (const toggle of [sorterToggle, statusView]) {
    toggle.addEventListener("click", () => showSorter(!slideLayout.hasAttribute("data-sorter")));
  }
  statusNotes.addEventListener("click", () => {
    notesPanel.open = !notesPanel.open;
    if (notesPanel.open) $("slide-notes").focus();
  });
  notesPanel.addEventListener("toggle", () => statusNotes.setAttribute("aria-expanded", String(notesPanel.open)));
  $("slide-sorter-edit").addEventListener("click", () => showSorter(false));
  $("slide-sorter-earlier").addEventListener("click", () => $("slide-earlier").click());
  $("slide-sorter-later").addEventListener("click", () => $("slide-later").click());
  function setSlideZoom(zoom) {
    ribbonZoom.value = statusZoom.value = zoom;
    if (zoom === "fit") {
      editPaper.removeAttribute("data-zoom");
      editPaper.style.removeProperty("--slide-edit-zoom");
      editViewport.scrollTo({ top: 0, left: 0 });
    } else {
      editPaper.setAttribute("data-zoom", "");
      editPaper.style.setProperty("--slide-edit-zoom", zoom);
    }
  }
  for (const control of [ribbonZoom, statusZoom]) {
    control.addEventListener("change", (event) => setSlideZoom(event.currentTarget.value));
  }
  for (const [id, attribute] of [["slide-grid", "data-grid"], ["slide-guides", "data-guides"], ["slide-snap-grid", "data-snap-grid"]]) {
    const button = $(id);
    button.addEventListener("click", () => {
      const active = editPaper.toggleAttribute(attribute);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function normalizeAnimation(animation) {
    const { effect, target, start, duration, delay } = animation || {};
    return {
      effect: Object.hasOwn(effects, effect) ? effect : "none",
      target: typeof target === "string" && (/^object:(?:[0-9]|1[0-9]|2[0-4])$/.test(target) || ["title", "content"].includes(target)) ? target : "both",
      start: start === "manual" ? start : "auto",
      duration: Number.isFinite(duration) && duration >= 0.1 && duration <= 5 ? duration : 0.6,
      delay: Number.isFinite(delay) && delay >= 0 && delay <= 10 ? delay : 0,
    };
  }

  function status(message) { $("slides-save").textContent = message; }
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(stored?.slides) && stored.slides.length) {
      const slides = stored.slides.slice(0, maxSlides).map((slide) => ({
        title: typeof slide?.title === "string" ? slide.title.slice(0, 120) : "",
        content: typeof slide?.content === "string" ? slide.content.slice(0, 1500) : "",
        layout: slide?.layout === "centered" ? "centered" : undefined,
        bodyAlignment: ["left", "center", "right"].includes(slide?.bodyAlignment) ? slide.bodyAlignment : undefined,
        bodySize: normalizeBodySize(slide?.bodySize),
        bodyFont: window.AdigunPresentation.normalizeBodyFont(slide?.bodyFont),
        bodyBold: slide?.bodyBold === true,
        bodyItalic: slide?.bodyItalic === true,
        bodyColor: normalizeSlideBackground(slide?.bodyColor),
        theme: Object.hasOwn(window.AdigunPresentation.themes, slide?.theme) ? slide.theme : "paper",
        background: normalizeSlideBackground(slide?.background),
        animations: (Array.isArray(slide?.animations) ? slide.animations : [slide?.animation]).slice(0, 16)
          .map(normalizeAnimation).filter((effect) => effect.effect !== "none"),
        hidden: slide?.hidden === true,
        notes: typeof slide?.notes === "string" ? slide.notes.slice(0, 4000) : "",
        comments: Array.isArray(slide?.comments) ? slide.comments.filter((comment) => typeof comment === "string").slice(0, 50).map((comment) => comment.slice(0, 1000)) : [],
        transition: normalizeTransition(slide?.transition),
        objects: normalizeObjects(slide?.objects),
      }));
      const active = Number.isInteger(stored.active) ? Math.max(0, Math.min(stored.active, slides.length - 1)) : 0;
      deck = { name: typeof stored.name === "string" ? stored.name.slice(0, 100) : deck.name,
        size: stored.size === "standard" || window.AdigunPresentation.getSlideDimensions(stored.size).type === "custom" ? stored.size : "wide", active, slides };
    }
  } catch { status("The saved presentation could not be read."); }

  const undoHistory = [];
  const redoHistory = [];
  let lastSnapshot = snapshot();
  let lastTyping;

  function snapshot() {
    const content = JSON.stringify({ name: deck.name, size: deck.size, slides: deck.slides },
      (key, value) => key === "animations" && Array.isArray(value) && !value.length ? undefined : value);
    return { content, active: deck.active };
  }

  function remember(history, state) {
    history.push(state);
    while (history.length > 20 || history.reduce((size, entry) => size + entry.content.length, 0) > 6_000_000) history.shift();
  }

  function updateHistoryControls() {
    $("slide-undo").disabled = !undoHistory.length;
    $("slide-redo").disabled = !redoHistory.length;
  }

  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(deck));
      status("Saved on this device");
    } catch { status("Local saving is unavailable. Download a PowerPoint copy."); }
  }

  function save(typingField) {
    const next = snapshot();
    if (next.content !== lastSnapshot.content) {
      const thumbnail = $("slide-list").children[deck.active]?.querySelector(".slide-thumbnail");
      if (thumbnail) drawThumbnailObjects(thumbnail, deck.slides[deck.active].objects);
      const now = performance.now();
      const consecutive = typingField && lastTyping?.field === typingField && lastTyping.slide === deck.active && now - lastTyping.time < 750;
      if (!consecutive) remember(undoHistory, lastSnapshot);
      redoHistory.length = 0;
      lastTyping = typingField ? { field: typingField, slide: deck.active, time: now } : undefined;
    } else if (!typingField) lastTyping = undefined;
    lastSnapshot = next;
    updateHistoryControls();
    persist();
  }

  function restoreHistory(from, to) {
    const state = from.pop();
    if (!state) return;
    const restoreThumbnailFocus = $("slide-list").contains(document.activeElement);
    remember(to, lastSnapshot);
    deck = { ...JSON.parse(state.content), active: state.active };
    lastSnapshot = state;
    lastTyping = undefined;
    animationTargetObject = undefined;
    render();
    updateHistoryControls();
    persist();
    if (restoreThumbnailFocus) $("slide-list").children[deck.active].firstElementChild.focus();
  }

  $("slide-undo").addEventListener("click", () => restoreHistory(undoHistory, redoHistory));
  $("slide-redo").addEventListener("click", () => restoreHistory(redoHistory, undoHistory));
  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.altKey || !(event.ctrlKey || event.metaKey) || document.querySelector("dialog:modal")) return;
    const key = event.key.toLowerCase();
    if (key === "f" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      $("slide-find").click();
      return;
    }
    if (event.target.closest?.("input, textarea, select, [contenteditable=true]")) return;
    if (!event.shiftKey && !window.getSelection()?.toString() && event.target.closest?.("#slide-edit-viewport")) {
      const command = { c: "copy", x: "cut", v: "paste" }[key];
      const button = command && $("slide-" + command + "-objects");
      if (button && !button.disabled) {
        event.preventDefault();
        button.click();
        return;
      }
    }
    if (key !== "z" && key !== "y") return;
    event.preventDefault();
    $(key === "y" || event.shiftKey ? "slide-redo" : "slide-undo").click();
  });

  function drawThumbnailObjects(thumbnail, objects) {
    thumbnail.querySelector(".slide-object-layer")?.remove();
    if (!objects?.length) return;
    const layer = document.createElement("span");
    layer.className = "slide-object-layer";
    drawObjects(layer, objects, false, true);
    thumbnail.append(layer);
  }

  function renderList() {
    $("slide-list").replaceChildren(...deck.slides.map((slide, index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button button-outline";
      const label = (index + 1) + ". " + (slide.title.trim() || "Untitled slide") + (slide.hidden ? " (hidden)" : "");
      const thumbnail = document.createElement("span");
      const heading = document.createElement("strong");
      const summary = document.createElement("span");
      thumbnail.className = "slide-thumbnail";
      thumbnail.setAttribute("aria-hidden", "true");
      heading.textContent = slide.title;
      summary.textContent = slide.content;
      thumbnail.append(heading, summary);
      drawThumbnailObjects(thumbnail, slide.objects);
      applyTheme(thumbnail, slide);
      const caption = document.createElement("span");
      caption.textContent = label;
      button.append(thumbnail, caption);
      button.setAttribute("aria-pressed", String(index === deck.active));
      button.setAttribute("aria-keyshortcuts", "Alt+ArrowUp Alt+ArrowDown");
      button.title = "Move slide with Alt+Up or Alt+Down";
      button.addEventListener("click", () => {
        deck.active = index;
        save();
        render();
        $("slide-list").children[index].firstElementChild.focus();
      });
      button.addEventListener("keydown", (event) => {
        if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
            !["ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        moveSlideTo(index, index + (event.key === "ArrowUp" ? -1 : 1));
      });
      item.draggable = true;
      item.addEventListener("dragstart", (event) => {
        draggedSlide = index;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(index + 1));
      });
      item.addEventListener("dragend", () => { draggedSlide = null; });
      item.addEventListener("dragover", (event) => {
        if (draggedSlide === null || draggedSlide === index) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
      });
      item.addEventListener("drop", (event) => {
        if (draggedSlide === null || draggedSlide === index) return;
        event.preventDefault();
        const from = draggedSlide;
        draggedSlide = null;
        moveSlideTo(from, index);
      });
      item.append(button);
      return item;
    }));
  }

  function render() {
    const { width, height, type } = window.AdigunPresentation.getSlideDimensions(deck.size);
    const custom = type === "custom";
    document.body.dataset.slideSize = custom ? "custom" : deck.size;
    document.body.style.setProperty("--slide-aspect", `${width} / ${height}`);
    document.body.style.setProperty("--slide-ratio", String(width / height));
    const picker = $("slide-size");
    picker.querySelector("[data-imported-size]")?.remove();
    if (custom) {
      const option = new Option(`Imported (${(width / 914400).toFixed(2)} × ${(height / 914400).toFixed(2)} in)`, deck.size);
      option.dataset.importedSize = "";
      picker.add(option);
    }
    picker.value = deck.size;
    selectedObject = null;
    selectedObjects.clear();
    const slide = deck.slides[deck.active];
    $("slide-layout-picker").value = slide.layout || "";
    $("slide-layout-reset").disabled = !slide.layout;
    $("slide-body-alignment").value = slide.bodyAlignment || "";
    $("slide-body-size").value = slide.bodySize ?? "";
    $("slide-body-font").value = slide.bodyFont || "";
    $("slide-body-color").value = "#" + (slide.bodyColor || slidePalette(slide.theme, slide.background).text);
    $("slide-body-color-reset").disabled = !slide.bodyColor;
    for (const button of document.querySelectorAll("[data-body-emphasis]")) {
      button.setAttribute("aria-pressed", String(Boolean(slide[button.dataset.bodyEmphasis])));
    }
    $("deck-title").value = deck.name;
    $("slide-title").value = slide.title;
    $("slide-content").value = slide.content;
    $("slide-notes").value = slide.notes || "";
    applyTheme($("slide-title").closest(".slides-paper"), slide);
    $("slide-background").value = "#" + slidePalette(slide.theme, slide.background).background;
    $("slide-theme-all").disabled = deck.slides.length < 2 || deck.slides.every(item =>
      (item.theme || "paper") === (slide.theme || "paper") && (item.background || "") === (slide.background || ""));
    for (const button of document.querySelectorAll("[data-slide-theme]")) {
      button.setAttribute("aria-pressed", String(!slide.background && button.dataset.slideTheme === (slide.theme || "paper")));
    }
    $("slide-add").disabled = deck.slides.length >= maxSlides;
    $("slide-duplicate").disabled = deck.slides.length >= maxSlides;
    $("slide-remove").disabled = deck.slides.length === 1;
    $("slide-earlier").disabled = deck.active === 0;
    $("slide-later").disabled = deck.active === deck.slides.length - 1;
    $("slide-sorter-earlier").disabled = $("slide-earlier").disabled;
    $("slide-sorter-later").disabled = $("slide-later").disabled;
    $("slide-hide").textContent = slide.hidden ? "Show slide" : "Hide slide";
    $("slide-hide").setAttribute("aria-pressed", String(Boolean(slide.hidden)));
    const allHidden = deck.slides.every((item) => item.hidden);
    $("slide-present").disabled = allHidden;
    $("slide-present-start").disabled = allHidden;
    $("slide-print-deck").disabled = allHidden;
    $("slide-print-notes").disabled = !deck.slides.some(slide => !slide.hidden && slide.notes?.trim());
    const visibility = allHidden ? " · Show a slide to start the slideshow" : slide.hidden ? " · Hidden in slideshow" : "";
    $("slide-status-index").textContent = `Slide ${deck.active + 1} of ${deck.slides.length}${visibility}`;
    renderList();
    renderObjects();
    renderEffectList();
  }

  function applyTheme(paper, slide) {
    paper.classList.toggle("slide-centered-title", slide.layout === "centered");
    paper.style.setProperty("--slide-body-alignment", slide.bodyAlignment || (slide.layout === "centered" ? "center" : "left"));
    if (slide.bodySize) paper.style.setProperty("--slide-body-size", `${slide.bodySize}pt`);
    else paper.style.removeProperty("--slide-body-size");
    if (slide.bodyFont) paper.style.setProperty("--slide-body-font", `"${slide.bodyFont}"`);
    else paper.style.removeProperty("--slide-body-font");
    paper.toggleAttribute("data-body-bold", Boolean(slide.bodyBold));
    paper.toggleAttribute("data-body-italic", Boolean(slide.bodyItalic));
    if (slide.bodyColor) paper.style.setProperty("--slide-body-color", `#${slide.bodyColor}`);
    else paper.style.removeProperty("--slide-body-color");
    const palette = slidePalette(slide.theme, slide.background);
    paper.style.setProperty("--slide-background", "#" + palette.background);
    paper.style.setProperty("--slide-text", "#" + palette.text);
  }
  function setSlideLayout(layout) {
    deck.slides[deck.active].layout = layout || undefined;
    save();
    render();
  }
  $("slide-layout-picker").addEventListener("change", event => setSlideLayout(event.currentTarget.value));
  $("slide-layout-reset").addEventListener("click", () => setSlideLayout(""));
  $("slide-body-alignment").addEventListener("change", event => {
    const slide = deck.slides[deck.active];
    slide.bodyAlignment = event.currentTarget.value || undefined;
    save();
    render();
  });
  $("slide-body-size").addEventListener("change", event => {
    const field = event.currentTarget;
    if (!field.reportValidity()) return;
    deck.slides[deck.active].bodySize = normalizeBodySize(field.valueAsNumber);
    save();
    render();
  });
  for (const button of document.querySelectorAll("[data-body-emphasis]")) {
    button.addEventListener("click", () => {
      const slide = deck.slides[deck.active];
      const property = button.dataset.bodyEmphasis;
      slide[property] = !slide[property];
      save();
      render();
    });
  }
  function setBodyColor(value) {
    deck.slides[deck.active].bodyColor = normalizeSlideBackground(value);
    save();
    render();
  }
  $("slide-body-color").addEventListener("change", event => setBodyColor(event.currentTarget.value));
  $("slide-body-color-reset").addEventListener("click", () => setBodyColor(""));
  $("slide-body-font").addEventListener("change", event => {
    deck.slides[deck.active].bodyFont = window.AdigunPresentation.normalizeBodyFont(event.currentTarget.value);
    save();
    render();
  });

  for (const button of document.querySelectorAll("[data-slide-theme]")) {
    button.addEventListener("click", () => {
      deck.slides[deck.active].theme = button.dataset.slideTheme;
      delete deck.slides[deck.active].background;
      save();
      render();
    });
  }
  $("slide-theme-all").addEventListener("click", () => {
    const { theme, background } = deck.slides[deck.active];
    for (const slide of deck.slides) {
      slide.theme = theme;
      slide.background = background;
    }
    save();
    render();
    status("Theme and background applied to all slides.");
  });
  $("slide-background").addEventListener("change", (event) => {
    deck.slides[deck.active].background = normalizeSlideBackground(event.currentTarget.value);
    save();
    render();
  });

  function addSlide(slide) {
    deck.slides.splice(++deck.active, 0, slide);
    save();
    render();
    if (slideLayout.hasAttribute("data-sorter")) $("slide-list").children[deck.active].firstElementChild.focus();
    else $("slide-title").focus();
  }

  function moveSlideTo(oldIndex, nextIndex) {
    if (nextIndex < 0 || nextIndex >= deck.slides.length || oldIndex === nextIndex) return;
    const [slide] = deck.slides.splice(oldIndex, 1);
    deck.slides.splice(nextIndex, 0, slide);
    deck.active = nextIndex;
    save();
    render();
    $("slide-list").children[nextIndex].firstElementChild.focus();
    status(`Slide moved to position ${nextIndex + 1}.`);
  }

  $("deck-title").addEventListener("input", (event) => { deck.name = event.target.value; save("deck-title"); });
  $("slide-title").addEventListener("input", (event) => { deck.slides[deck.active].title = event.target.value; save("slide-title"); renderList(); });
  $("slide-content").addEventListener("input", (event) => { deck.slides[deck.active].content = event.target.value; save("slide-content"); renderList(); });
  $("slide-notes").addEventListener("input", (event) => {
    deck.slides[deck.active].notes = event.target.value;
    $("slide-print-notes").disabled = !deck.slides.some(slide => !slide.hidden && slide.notes?.trim());
    save("slide-notes");
  });
  $("slide-add").addEventListener("click", () => addSlide(blank()));
  $("slide-duplicate").addEventListener("click", () => addSlide(structuredClone(deck.slides[deck.active])));
  $("slide-earlier").addEventListener("click", () => moveSlideTo(deck.active, deck.active - 1));
  $("slide-later").addEventListener("click", () => moveSlideTo(deck.active, deck.active + 1));
  $("slide-hide").addEventListener("click", () => {
    deck.slides[deck.active].hidden = !deck.slides[deck.active].hidden;
    save();
    render();
  });
  $("slide-remove").addEventListener("click", () => {
    if (!window.confirm("Delete this slide from the presentation?")) return;
    deck.slides.splice(deck.active, 1);
    deck.active = Math.min(deck.active, deck.slides.length - 1);
    save();
    render();
    $("slide-title").focus();
  });

  const objectPanel = $("slide-object-panel");
  const objectForm = $("slide-object-form");
  const objectLayer = $("slide-object-layer");
  const tableFields = $("slide-table-fields");
  const tableCells = $("slide-table-cells");

  function renderTableFields(rows, columns, existing, chart = false) {
    tableCells.style.setProperty("--table-columns", columns);
    tableCells.replaceChildren(...Array.from({ length: rows * columns }, (_, index) => {
      const row = Math.floor(index / columns);
      const column = index % columns;
      const input = document.createElement("input");
      input.type = chart && column === 1 ? "number" : "text";
      if (input.type === "number") input.step = "any";
      input.maxLength = tableCellLimit;
      input.dataset.row = row;
      input.dataset.column = column;
      input.setAttribute("aria-label", chart ? `${column ? "Value" : "Category"} ${row + 1}` : `Row ${row + 1}, column ${column + 1}`);
      input.value = existing[row]?.[column] ?? "";
      return input;
    }));
  }

  function readTableFields() {
    const result = [];
    for (const field of tableCells.querySelectorAll("input")) {
      (result[field.dataset.row] ??= [])[field.dataset.column] = field.value;
    }
    return result;
  }

  for (const dimension of ["tableRows", "tableColumns"]) {
    objectForm.elements[dimension].addEventListener("change", () => {
      const rows = objectForm.elements.tableRows.valueAsNumber;
      const columns = objectForm.elements.tableColumns.valueAsNumber;
      if ([rows, columns].every((value) => Number.isInteger(value) && value >= 1 && value <= tableLimit)) {
        renderTableFields(rows, columns, readTableFields(), objectForm.elements.tableColumns.disabled);
      }
    });
  }

  function placeObject(node, object) {
    for (const [key, value] of Object.entries({ left: object.x, top: object.y, width: object.width, height: object.height })) {
      node.style[key] = value + "%";
    }
    node.style.transform = `rotate(${object.rotation}deg)`;
    if (object.textSize) node.style.fontSize = `${object.textSize}pt`;
    if (object.textFont) node.style.fontFamily = `"${object.textFont}"`;
    if (object.textColor) node.style.color = `#${object.textColor}`;
    if (object.textBold) node.style.fontWeight = "700";
    if (object.textItalic) node.style.fontStyle = "italic";
    if (object.textAlign) {
      node.style.textAlign = object.textAlign;
      node.style.justifyItems = "stretch";
    }
  }

  function drawColumnChart(node, cells) {
    const values = cells.map(([, value]) => Number(value) || 0);
    const maximum = Math.max(0, ...values);
    const minimum = Math.min(0, ...values);
    const scale = Math.max(Math.abs(maximum), Math.abs(minimum)) || 1;
    const range = maximum / scale - minimum / scale || 1;
    const zero = -minimum / scale / range * 100;
    node.style.setProperty("--chart-columns", cells.length);
    node.style.setProperty("--chart-zero", `${zero}%`);
    for (const [index, [label, value]] of cells.entries()) {
      const column = document.createElement("span");
      column.className = "slide-chart-column";
      column.title = `${label}: ${value}`;
      const plot = document.createElement("span");
      plot.className = "slide-chart-plot";
      const bar = document.createElement("span");
      bar.className = "slide-chart-bar";
      const number = values[index];
      const height = Math.abs(number / scale) / range * 100;
      bar.style.height = `${height}%`;
      bar.style.bottom = `${number < 0 ? zero - height : zero}%`;
      const baseline = document.createElement("span");
      baseline.className = "slide-chart-baseline";
      baseline.setAttribute("aria-hidden", "true");
      plot.append(bar, baseline);
      const caption = document.createElement("span");
      caption.className = "slide-chart-caption";
      caption.textContent = label;
      column.append(plot, caption);
      node.append(column);
    }
  }

  function drawObjects(layer, objects = [], editable = false, preview = false) {
    layer.replaceChildren(...objects.map((object, index) => {
      const link = editable || preview ? "" : normalizeObjectLink(object.link);
      const node = document.createElement(editable ? "button" : link ? "a" : "div");
      node.className = `slide-object slide-object-${object.kind}`;
      if (object.kind === "image") {
        const image = document.createElement("img");
        image.src = object.src;
        image.alt = object.text;
        image.draggable = false;
        if (preview) image.loading = "lazy";
        node.append(image);
      } else if (object.kind === "table") {
        node.style.setProperty("--table-columns", object.cells[0].length);
        node.style.setProperty("--table-rows", object.cells.length);
        for (const [rowIndex, row] of object.cells.entries()) {
          for (const value of row) {
            const cell = document.createElement("span");
            if (rowIndex === 0) cell.className = "slide-table-header";
            cell.textContent = value;
            node.append(cell);
          }
        }
      } else if (object.kind === "chart") drawColumnChart(node, object.cells);
      else node.textContent = object.text;
      node.style.setProperty("--object-fill", "#" + object.fill);
      placeObject(node, object);
      if (link) {
        node.href = link;
        node.target = "_blank";
        node.rel = "noopener noreferrer";
        if (!object.text.trim()) node.setAttribute("aria-label", `Open ${new URL(link).hostname} (new tab)`);
      }
      if (editable) {
        node.type = "button";
        node.setAttribute("aria-label", `${object.kind === "text" ? "Text box" : object.kind} ${index + 1}${object.text ? ": " + object.text : ""}`);
        node.setAttribute("aria-pressed", String(selectedObjects.has(index)));
        node.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown ArrowLeft ArrowRight Shift+Enter");
        node.addEventListener("click", (event) => selectObject(index, true, event.shiftKey));
        node.addEventListener("keydown", (event) => {
          if (event.key !== "Enter" || !event.shiftKey) return;
          event.preventDefault();
          selectObject(index, true, true);
        });
        node.addEventListener("pointerdown", (event) => {
          if (event.button !== 0 || event.shiftKey) return;
          const bounds = layer.getBoundingClientRect();
          const { clientX, clientY } = event;
          const members = groupMembers(objects, index);
          let moves = null;
          node.setPointerCapture(event.pointerId);
          const pointerMove = (position) => {
            if (!bounds.width || !bounds.height) return;
            let left = (position.clientX - clientX) * 100 / bounds.width;
            let top = (position.clientY - clientY) * 100 / bounds.height;
            if (editPaper.hasAttribute("data-snap-grid") && !position.altKey) {
              left = Math.round((object.x + left) / 5) * 5 - object.x;
              top = Math.round((object.y + top) / 5) * 5 - object.y;
            }
            moves = moveMembers(objects, members, left, top);
            for (const [member, move] of moves) placeObject(layer.children[member], move);
            if (index === selectedObject && layer.lastElementChild?.classList.contains("slide-resize-frame")) {
              placeObject(layer.lastElementChild, moves.get(index));
            }
          };
          const finish = (position) => {
            node.removeEventListener("pointermove", pointerMove);
            node.removeEventListener("pointerup", finish);
            node.removeEventListener("pointercancel", finish);
            if (position.type === "pointerup" && moves) {
              for (const [member, move] of moves) objects[member] = move;
              save();
              selectObject(index, true);
            } else {
              for (const member of members) placeObject(layer.children[member], objects[member]);
              if (index === selectedObject && layer.lastElementChild?.classList.contains("slide-resize-frame")) {
                placeObject(layer.lastElementChild, object);
              }
            }
          };
          node.addEventListener("pointermove", pointerMove);
          node.addEventListener("pointerup", finish);
          node.addEventListener("pointercancel", finish);
        });
      }
      return node;
    }));
  }

  function groupMembers(objects, index) {
    const group = objects[index]?.group;
    return group ? objects.flatMap((object, position) => object.group === group ? [position] : []) : [index];
  }

  function moveMembers(objects, members, dx, dy) {
    const selection = members.map((index) => objects[index]);
    const limit = (offset, position, size) => Math.min(
      Math.min(...selection.map((object) => 100 - object[position] - object[size])),
      Math.max(-Math.min(...selection.map((object) => object[position])), Math.round(offset * 10) / 10),
    );
    const x = limit(dx, "x", "width");
    const y = limit(dy, "y", "height");
    return new Map(members.map((index) => {
      const object = objects[index];
      const [moved] = normalizeObjects([{ ...object, x: object.x + x, y: object.y + y }]);
      return [index, moved];
    }));
  }

  function addResizeHandle(objects, index) {
    const object = objects[index];
    const node = objectLayer.children[index];
    const frame = document.createElement("div");
    frame.className = "slide-resize-frame";
    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "slide-resize-handle";
    handle.setAttribute("aria-label", "Resize selected object");
    handle.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown ArrowLeft ArrowRight");
    handle.title = "Drag to resize or use the arrow keys";
    frame.append(handle);
    placeObject(frame, object);
    objectLayer.append(frame);

    const angle = object.rotation * Math.PI / 180;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    function resized(width, height, bounds) {
      const [size] = normalizeObjects([{ ...object, width, height }]);
      const horizontal = (size.width - object.width) * bounds.width / 200;
      const vertical = (size.height - object.height) * bounds.height / 200;
      // Keep the opposite corner fixed while the object's rotated center moves.
      const x = object.x + (horizontal * cosine - vertical * sine - horizontal) * 100 / bounds.width;
      const y = object.y + (horizontal * sine + vertical * cosine - vertical) * 100 / bounds.height;
      const [result] = normalizeObjects([{ ...size, x, y }]);
      return result;
    }
    function commit(result) {
      if (result.width === object.width && result.height === object.height) return;
      objects[index] = result;
      save();
      renderObjects();
      objectLayer.querySelector(".slide-resize-handle")?.focus();
    }
    handle.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      const bounds = objectLayer.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const { clientX, clientY } = event;
      let preview = object;
      handle.setPointerCapture(event.pointerId);
      const move = (position) => {
        const dx = position.clientX - clientX;
        const dy = position.clientY - clientY;
        preview = resized(
          object.width + (dx * cosine + dy * sine) * 100 / bounds.width,
          object.height + (-dx * sine + dy * cosine) * 100 / bounds.height,
          bounds,
        );
        placeObject(node, preview);
        placeObject(frame, preview);
      };
      const finish = (position) => {
        handle.removeEventListener("pointermove", move);
        handle.removeEventListener("pointerup", finish);
        handle.removeEventListener("lostpointercapture", finish);
        if (position.type === "pointerup") commit(preview);
        else {
          placeObject(node, object);
          placeObject(frame, object);
        }
      };
      handle.addEventListener("pointermove", move);
      handle.addEventListener("pointerup", finish);
      handle.addEventListener("lostpointercapture", finish);
    });
    handle.addEventListener("keydown", (event) => {
      const sizes = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (!Object.hasOwn(sizes, event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const bounds = objectLayer.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const [width, height] = sizes[event.key];
      const step = event.shiftKey ? 5 : 1;
      commit(resized(object.width + width * step, object.height + height * step, bounds));
    });
  }

  function renderObjects() {
    const objects = deck.slides[deck.active].objects ?? [];
    $("slide-copy-objects").disabled = $("slide-cut-objects").disabled = !selectedObjects.size;
    $("slide-paste-objects").disabled = !objectClipboard;
    const object = objects[selectedObject];
    const multiple = selectedObjects.size > 1;
    objectPanel.hidden = !object;
    objectForm.hidden = multiple;
    $("slide-object-alignment").hidden = !object;
    const grouped = multiple && [...selectedObjects].some((index) => objects[index]?.group);
    $("slide-object-heading").textContent = grouped ? "Grouped objects" : multiple ? "Align objects" : "Object properties";
    drawObjects(objectLayer, objects, true);
    $("slide-object-selection-count").textContent = multiple ? `${selectedObjects.size} objects selected` : "Align to slide";
    $("slide-align-to-canvas-option").hidden = !multiple || grouped;
    if (!multiple) $("slide-align-to-canvas").checked = false;
    $("slide-group-objects").hidden = !multiple || grouped || [...selectedObjects].some((index) => ["table", "chart"].includes(objects[index]?.kind));
    $("slide-ungroup-objects").hidden = !grouped;
    for (const control of document.querySelectorAll("[data-align-objects]")) {
      const distribute = control.dataset.alignObjects.startsWith("distribute");
      control.hidden = distribute && !multiple;
      control.disabled = grouped || (distribute && selectedObjects.size < 3);
    }
    if (!object || multiple) return;
    addResizeHandle(objects, selectedObject);
    for (const key of ["text", "x", "y", "width", "height", "rotation"]) objectForm.elements[key].value = object[key];
    objectForm.elements.link.value = object.link || "";
    objectForm.elements.link.setCustomValidity("");
    objectForm.elements.fill.value = "#" + object.fill;
    objectForm.elements.fill.disabled = ["text", "image"].includes(object.kind);
    const chart = object.kind === "chart";
    const hasCells = chart || object.kind === "table";
    objectForm.elements.text.closest("label").hidden = hasCells;
    for (const key of ["textSize", "textFont", "textBold", "textItalic", "textAlign"]) {
      const field = objectForm.elements[key];
      field.disabled = hasCells || object.kind === "image";
      field.closest("label").hidden = field.disabled;
      if (field.type === "checkbox") field.checked = Boolean(object[key]);
      else field.value = object[key] ?? "";
    }
    const { textColor, customTextColor } = objectForm.elements;
    customTextColor.disabled = hasCells || object.kind === "image";
    customTextColor.closest("label").hidden = customTextColor.disabled;
    textColor.closest("label").hidden = customTextColor.disabled;
    customTextColor.checked = Boolean(object.textColor);
    textColor.disabled = !customTextColor.checked || customTextColor.disabled;
    const defaultColor = object.kind === "text" ? slidePalette(deck.slides[deck.active].theme, deck.slides[deck.active].background).text : "182035";
    textColor.value = "#" + (object.textColor || defaultColor);
    objectForm.elements.rotation.disabled = hasCells;
    tableFields.hidden = tableFields.disabled = !hasCells;
    objectForm.elements.tableColumns.closest("label").hidden = chart;
    objectForm.elements.tableColumns.disabled = chart;
    if (hasCells) {
      $("slide-data-legend").textContent = chart ? "Chart data" : "Table cells";
      objectForm.elements.tableRows.value = object.cells.length;
      objectForm.elements.tableColumns.value = object.cells[0].length;
      renderTableFields(object.cells.length, object.cells[0].length, object.cells, chart);
    }
    $("slide-object-text-label").textContent = object.kind === "image" ? "Alternative text" : "Text";
    $("slide-object-front").disabled = selectedObject === objects.length - 1;
    $("slide-object-back").disabled = selectedObject === 0;
    $("slide-object-duplicate").disabled = objects.length >= 25;
  }

  function selectObject(index, focus = false, extend = false) {
    if (index !== null) animationPanel.hidden = true;
    if (!extend) selectedObjects.clear();
    if (index !== null) {
      const objects = deck.slides[deck.active].objects ?? [];
      const remove = extend && selectedObjects.has(index);
      for (const member of groupMembers(objects, index)) {
        if (remove) selectedObjects.delete(member);
        else selectedObjects.add(member);
      }
    }
    selectedObject = selectedObjects.has(index) ? index : [...selectedObjects].at(-1) ?? null;
    renderObjects();
    if (focus) objectLayer.children[index]?.focus();
  }

  function objectAxis(object, horizontal, aspect) {
    const radians = object.rotation * Math.PI / 180;
    const cosine = Math.abs(Math.cos(radians));
    const sine = Math.abs(Math.sin(radians));
    const center = horizontal ? object.x + object.width / 2 : object.y + object.height / 2;
    const size = horizontal ? object.width * cosine + object.height * sine / aspect :
      object.height * cosine + object.width * sine * aspect;
    return { center, start: center - size / 2, end: center + size / 2 };
  }

  for (const control of document.querySelectorAll("[data-align-objects]")) {
    control.addEventListener("click", () => {
      if (!selectedObjects.size) return;
      const mode = control.dataset.alignObjects;
      const distribute = mode.startsWith("distribute");
      if (distribute && selectedObjects.size < 3) return;
      const horizontal = ["left", "center", "right", "distribute-x"].includes(mode);
      const key = horizontal ? "x" : "y";
      const bounds = objectLayer.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const objects = deck.slides[deck.active].objects;
      const entries = [...selectedObjects].map((index) => ({
        index, axis: objectAxis(objects[index], horizontal, bounds.width / bounds.height),
      }));
      const alignToCanvas = entries.length === 1 || $("slide-align-to-canvas").checked;
      const first = alignToCanvas ? 0 : Math.min(...entries.map(({ axis }) => axis.start));
      const last = alignToCanvas ? 100 : Math.max(...entries.map(({ axis }) => axis.end));
      const edge = ["left", "top"].includes(mode) ? "start" : ["right", "bottom"].includes(mode) ? "end" : "center";
      const coordinate = { start: first, end: last, center: (first + last) / 2 }[edge];
      const objectSize = ({ axis }) => axis.end - axis.start;
      const space = last - first - entries.reduce((total, entry) => total + objectSize(entry), 0);
      if (distribute && space < -0.001) {
        status("Move the outer objects farther apart before distributing this selection.");
        return;
      }
      if (distribute) entries.sort((one, two) => one.axis.start - two.axis.start);
      let nextStart = first;
      const changes = entries.map(({ index, axis }) => {
        const offset = distribute ? nextStart - axis.start : coordinate - axis[edge];
        if (distribute) nextStart += axis.end - axis.start + space / (entries.length - 1);
        const requested = objects[index][key] + offset;
        const [item] = normalizeObjects([{ ...objects[index], [key]: requested }]);
        return { index, item, requested };
      });
      if (changes.some(({ item, requested }) => Math.abs(item[key] - requested) > 0.051)) {
        status("These objects cannot align there within the slide. Move or resize one and try again.");
        return;
      }
      for (const { index, item } of changes) objects[index] = item;
      save();
      renderObjects();
    });
  }
  $("slide-alignment-close").addEventListener("click", () => {
    const index = selectedObject;
    selectObject(null);
    objectLayer.children[index]?.focus();
  });
  $("slide-group-objects").addEventListener("click", () => {
    if (selectedObjects.size < 2) return;
    const slide = deck.slides[deck.active];
    const before = [...slide.objects];
    const members = before.filter((_, index) => selectedObjects.has(index));
    if (members.some((object) => object.group || ["table", "chart"].includes(object.kind))) return;
    const used = new Set(before.map((object) => object.group));
    const group = Array.from({ length: 25 }, (_, index) => index + 1).find((id) => !used.has(id));
    for (const object of members) object.group = group;
    const last = Math.max(...selectedObjects);
    slide.objects = before.flatMap((object, index) =>
      index === last ? members : selectedObjects.has(index) ? [] : [object]);
    remapEffects(slide, before);
    save();
    selectObject(slide.objects.indexOf(members.at(-1)), true);
  });
  $("slide-ungroup-objects").addEventListener("click", () => {
    const objects = deck.slides[deck.active].objects;
    for (const index of selectedObjects) delete objects[index].group;
    save();
    renderObjects();
    $("slide-group-objects").focus();
  });

  objectLayer.addEventListener("keydown", (event) => {
    const offsets = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (!Object.hasOwn(offsets, event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    const index = Array.prototype.indexOf.call(objectLayer.children, event.target);
    const objects = deck.slides[deck.active].objects;
    const object = objects?.[index];
    if (!object) return;
    event.preventDefault();
    const [horizontal, vertical] = offsets[event.key];
    const step = event.shiftKey ? 5 : 1;
    const moves = moveMembers(objects, groupMembers(objects, index), horizontal * step, vertical * step);
    if (moves.get(index).x === object.x && moves.get(index).y === object.y) return;
    for (const [member, moved] of moves) objects[member] = moved;
    save();
    selectObject(index, true);
  });

  for (const button of document.querySelectorAll("[data-slide-object]")) {
    button.addEventListener("click", () => {
      const slide = deck.slides[deck.active];
      const objects = slide.objects ??= [];
      if (objects.length >= 25) { status("A slide can contain up to 25 objects."); return; }
      const kind = button.dataset.slideObject;
      const [object] = normalizeObjects([{ kind, text: kind === "text" ? "Text box" : "",
        ...(kind === "table" && { width: 48, height: 22, y: 35 }),
        ...(kind === "chart" && { width: 50, height: 40, y: 35, fill: "6450C8" }) }]);
      objects.push(object);
      save();
      selectObject(objects.length - 1);
      button.closest("details").open = false;
      if (kind === "table" || kind === "chart") tableCells.querySelector("input")?.focus();
      else objectForm.elements.text.focus();
    });
  }
  $("slide-image-open").addEventListener("click", () => $("slide-image-file").click());
  $("slide-image-file").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > imageLimit) { status("Choose a PNG or JPEG under 550 KB."); return; }
    const slide = deck.slides[deck.active];
    if (slide.objects?.length >= 25) { status("A slide can contain up to 25 objects."); return; }
    try {
      const src = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener("load", () => resolve(reader.result), { once: true });
        reader.addEventListener("error", () => reject(reader.error), { once: true });
        reader.readAsDataURL(file);
      });
      if (!imageData(src)) throw new Error("Choose a valid PNG or JPEG.");
      const image = new Image();
      image.src = src;
      await image.decode();
      if (slide !== deck.slides[deck.active]) { status("Select the same slide before adding the picture."); return; }
      const objects = slide.objects ??= [];
      if (objects.length >= 25) { status("A slide can contain up to 25 objects."); return; }
      const ratio = image.naturalWidth / image.naturalHeight;
      const width = Math.max(8, Math.min(38, 60 * ratio * 9 / 16));
      const height = Math.min(60, width * 16 / (9 * ratio));
      const [object] = normalizeObjects([{ kind: "image", src, width, height, x: 48, y: 29, text: "" }]);
      objects.push(object);
      save();
      selectObject(objects.length - 1);
      $("slide-image-open").closest("details").open = false;
      objectForm.elements.text.focus();
    } catch (error) { status(error.message || "The image could not be opened."); }
  });
  objectForm.elements.link.addEventListener("input", (event) => event.target.setCustomValidity(""));
  objectForm.elements.customTextColor.addEventListener("change", event => {
    objectForm.elements.textColor.disabled = !event.currentTarget.checked;
  });
  objectForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const objects = deck.slides[deck.active].objects;
    const changes = Object.fromEntries(["x", "y", "width", "height", "rotation"].map((key) => [key, objectForm.elements[key].valueAsNumber]));
    const { fill, text, link, textSize, textFont, textColor, customTextColor, textBold, textItalic, textAlign } = objectForm.elements;
    const address = normalizeObjectLink(link.value);
    if (link.value.trim() && !address) {
      link.setCustomValidity("Enter a complete HTTP or HTTPS URL without credentials.");
      link.reportValidity();
      return;
    }
    const object = objects[selectedObject];
    const previousCells = ["table", "chart"].includes(object.kind) ? readTableFields() : null;
    const cells = previousCells && Array.from({ length: objectForm.elements.tableRows.valueAsNumber }, (_, row) =>
      Array.from({ length: objectForm.elements.tableColumns.valueAsNumber }, (_, column) => previousCells[row]?.[column] ?? ""));
    [objects[selectedObject]] = normalizeObjects([{ ...object, ...changes, fill: fill.value.slice(1), text: text.value,
      textSize: textSize.valueAsNumber, textFont: textFont.value, textColor: customTextColor.checked ? textColor.value : "",
      textBold: textBold.checked, textItalic: textItalic.checked, textAlign: textAlign.value, link: address, cells }]);
    save();
    renderObjects();
  });
  function rearrangeObject(front) {
    const slide = deck.slides[deck.active];
    const objects = slide.objects;
    const before = [...objects];
    const [object] = objects.splice(selectedObject, 1);
    if (front) objects.push(object);
    else objects.unshift(object);
    remapEffects(slide, before);
    save();
    selectObject(front ? objects.length - 1 : 0, true);
  }
  $("slide-object-front").addEventListener("click", () => rearrangeObject(true));
  $("slide-object-back").addEventListener("click", () => rearrangeObject(false));
  $("slide-object-duplicate").addEventListener("click", () => {
    const slide = deck.slides[deck.active];
    const objects = slide.objects;
    const object = objects?.[selectedObject];
    if (!object || objects.length >= 25) return;
    const x = object.x + (object.x + object.width + 3 > 100 ? -3 : 3);
    const y = object.y + (object.y + object.height + 3 > 100 ? -3 : 3);
    const [copy] = normalizeObjects([{ ...object, x, y }]);
    const effects = activeEffects();
    const copies = effects.filter(effect => effect.target === `object:${selectedObject}`);
    if (effects.length + copies.length > 16) { status("A slide can contain up to 16 animation effects."); return; }
    const target = `object:${objects.length}`;
    objects.push(copy);
    effects.push(...copies.map(effect => ({ ...effect, target })));
    save();
    selectObject(objects.length - 1, true);
  });
  $("slide-object-delete").addEventListener("click", () => {
    const slide = deck.slides[deck.active];
    const before = [...slide.objects];
    slide.objects.splice(selectedObject, 1);
    remapEffects(slide, before);
    save();
    selectObject(null);
    document.querySelector("[data-slide-object]").closest("details").querySelector("summary").focus();
  });
  $("slide-object-close").addEventListener("click", () => {
    const index = selectedObject;
    selectObject(null);
    objectLayer.children[index]?.focus();
  });

  function remapEffects(slide, before) {
    slide.animations = (slide.animations || []).flatMap((effect) => {
      if (!effect.target.startsWith("object:")) return [effect];
      const index = slide.objects.indexOf(before[Number(effect.target.slice(7))]);
      return index < 0 ? [] : [{ ...effect, target: "object:" + index }];
    });
  }

  function copySlideObjects(cut) {
    const slide = deck.slides[deck.active];
    const indices = [...selectedObjects].sort((left, right) => left - right);
    if (!indices.length) return;
    const mapped = new Map(indices.map((index, offset) => [index, offset]));
    const effects = (slide.animations ?? []).flatMap((effect) => {
      if (!effect.target.startsWith("object:")) return [];
      const offset = mapped.get(Number(effect.target.slice(7)));
      return offset === undefined ? [] : [{ ...effect, target: "object:" + offset }];
    });
    objectClipboard = { objects: structuredClone(indices.map((index) => slide.objects[index])), effects };
    if (cut) {
      const before = slide.objects;
      slide.objects = before.filter((_, index) => !mapped.has(index));
      remapEffects(slide, before);
      save();
      selectObject(null);
      editViewport.focus();
    } else $("slide-paste-objects").disabled = false;
    status(cut ? "Objects cut. Choose a slide and paste them." : "Objects copied. Choose a slide and paste them.");
  }

  $("slide-copy-objects").addEventListener("click", () => copySlideObjects(false));
  $("slide-cut-objects").addEventListener("click", () => copySlideObjects(true));
  $("slide-paste-objects").addEventListener("click", () => {
    if (!objectClipboard) return;
    const slide = deck.slides[deck.active];
    const destination = slide.objects ??= [];
    const { objects, effects } = objectClipboard;
    if (destination.length + objects.length > 25) { status("A slide can contain up to 25 objects."); return; }
    if ((slide.animations?.length ?? 0) + effects.length > 16) { status("A slide can contain up to 16 animation effects."); return; }
    const used = new Set(destination.map((object) => object.group).filter(Boolean));
    const groups = new Map();
    const first = destination.length;
    const dx = Math.max(0, Math.min(3, ...objects.map((object) => 100 - object.x - object.width)));
    const dy = Math.max(0, Math.min(3, ...objects.map((object) => 100 - object.y - object.height)));
    for (const copy of structuredClone(objects)) {
      copy.x += dx;
      copy.y += dy;
      if (copy.group) {
        if (!groups.has(copy.group)) {
          const next = Array.from({ length: 25 }, (_, index) => index + 1).find((id) => !used.has(id));
          groups.set(copy.group, next);
          used.add(next);
        }
        copy.group = groups.get(copy.group);
      }
      destination.push(copy);
    }
    (slide.animations ??= []).push(...effects.map((effect) => ({ ...effect, target: "object:" + (first + Number(effect.target.slice(7))) })));
    save();
    selectObject(first, true);
  });
  function targetOptions(slide) {
    return [["both", "Title and text"], ["title", "Title"], ["content", "Text"],
      ...(slide.objects || []).map((object, index) => ["object:" + index, `${object.kind} ${index + 1}${object.text ? " · " + object.text.slice(0, 40) : ""}`])];
  }
  function activeEffects() { return deck.slides[deck.active].animations ??= []; }
  let animationTargetObject;
  function openEffect(index) {
    editingEffect = index;
    const slide = deck.slides[deck.active];
    const animation = normalizeAnimation(activeEffects()[index]);
    if (index === undefined && animationTargetObject) {
      const objectIndex = (slide.objects ?? []).indexOf(animationTargetObject);
      if (objectIndex >= 0) animation.target = "object:" + objectIndex;
    }
    animationForm.elements.target.replaceChildren(...targetOptions(slide).map(([value, name]) => new Option(name, value)));
    for (const [field, value] of Object.entries(animation)) animationForm.elements[field].value = value;
    if (!animationForm.elements.target.value) animationForm.elements.target.value = "both";
    renderEffectPreview();
    animationDialog.showModal();
  }
  function renderEffectList() {
    const list = activeEffects();
    const names = new Map(targetOptions(deck.slides[deck.active]));
    $("slide-animation-empty").hidden = list.length > 0;
    $("slide-animation-add").disabled = list.length >= 16;
    const sequence = { auto: 0, manual: 0 };
    animationList.replaceChildren(...list.map((effect, index) => {
      const li = document.createElement("li");
      const title = document.createElement("span");
      const label = [...animationForm.elements.effect.options].find((option) => option.value === effect.effect)?.textContent;
      const timing = effect.delay ? `${effect.duration}s with ${effect.delay}s delay` : `${effect.duration}s`;
      const trigger = effect.start === "auto" ? "Automatic" : "Manual";
      title.textContent = `${trigger} ${++sequence[effect.start]} · ${label} · ${names.get(effect.target) || "Object"} · ${timing}`;
      const commands = document.createElement("div");
      commands.className = "slides-actions";
      function action(text, callback, disabled = false) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button button-outline";
        button.disabled = disabled;
        button.textContent = text;
        button.setAttribute("aria-label", `${text} effect ${index + 1}`);
        button.addEventListener("click", callback);
        commands.append(button);
      }
      function update(change, focus) {
        change();
        save();
        renderEffectList();
        (animationList.children[focus]?.querySelector("button") ?? $("slide-animation-add")).focus();
      }
      function swap(other) { [list[index], list[other]] = [list[other], list[index]]; }
      action("Edit", () => openEffect(index));
      action("Up", () => update(() => swap(index - 1), index - 1), index === 0);
      action("Down", () => update(() => swap(index + 1), index + 1), index === list.length - 1);
      action("Remove", () => update(() => list.splice(index, 1), index));
      li.append(title, commands);
      return li;
    }));
  }
  $("slide-animate").addEventListener("click", () => {
    animationTargetObject = selectedObjects.size === 1 ? deck.slides[deck.active].objects?.[selectedObject] : undefined;
    selectObject(null);
    animationPanel.hidden = false;
    renderEffectList();
    if (!activeEffects().length) openEffect();
    else $("slide-animation-add").focus();
  });
  $("slide-animation-add").addEventListener("click", () => openEffect());
  $("slide-animation-close").addEventListener("click", () => {
    animationPanel.hidden = true;
    $("slide-animate").focus();
  });
  animationDialog.querySelector("[data-close]").addEventListener("click", () => animationDialog.close());
  const effectPreview = animationDialog.querySelector(".slide-effect-preview");
  function renderEffectPreview() {
    effectPreview.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    const slide = deck.slides[deck.active];
    effectPreview.querySelector("[data-preview-title]").textContent = slide.title;
    effectPreview.querySelector("[data-preview-content]").textContent = slide.content;
    drawObjects(effectPreview.querySelector("[data-preview-objects]"), slide.objects, false, true);
    applyTheme(effectPreview, slide);
  }
  animationDialog.addEventListener("close", () => effectPreview.getAnimations({ subtree: true }).forEach(animation => animation.cancel()));
  animationDialog.querySelector("[data-preview]").addEventListener("click", () => {
    if (!animationForm.reportValidity() || reducedMotion.matches) return;
    renderEffectPreview();
    const { effect, target, duration, delay } = animationForm.elements;
    if (!effects[effect.value]) return;
    const objects = effectPreview.querySelector("[data-preview-objects]");
    const targets = target.value === "both" ? [...effectPreview.querySelectorAll("[data-preview-title], [data-preview-content]")] :
      target.value.startsWith("object:") ? [objects.children[Number(target.value.slice(7))]] :
      [effectPreview.querySelector(target.value === "title" ? "[data-preview-title]" : "[data-preview-content]")];
    for (const node of targets.filter(Boolean)) playObjectEffect(node, effect.value, duration.valueAsNumber, delay.valueAsNumber);
  });
  animationForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const { effect, target, start, duration, delay } = animationForm.elements;
    const config = normalizeAnimation({
      effect: effect.value, target: target.value, start: start.value,
      duration: duration.valueAsNumber, delay: delay.valueAsNumber,
    });
    const list = activeEffects();
    if (editingEffect !== undefined) {
      if (config.effect === "none") list.splice(editingEffect, 1);
      else list[editingEffect] = config;
    } else if (config.effect !== "none") list.push(config);
    save();
    renderEffectList();
    animationDialog.close();
  });

  function editedTransition() {
    const { effect, duration, advance, onClick } = transitionForm.elements;
    return normalizeTransition({
      effect: effect.value,
      duration: Math.round(duration.valueAsNumber * 1000),
      advance: Math.round(advance.valueAsNumber * 1000),
      onClick: onClick.checked,
    });
  }
  function playTransition(node, config) {
    node.getAnimations().forEach((animation) => animation.cancel());
    if (!reducedMotion.matches && transitionFrames[config.effect]) {
      return node.animate(transitionFrames[config.effect], { duration: config.duration, easing: "ease-out" });
    }
  }
  $("slide-transition").addEventListener("click", () => {
    const { effect, duration, advance, onClick, all, targets } = transitionForm.elements;
    const config = normalizeTransition(deck.slides[deck.active].transition);
    effect.value = config.effect;
    duration.value = config.duration / 1000;
    advance.value = config.advance / 1000;
    onClick.checked = config.onClick !== false;
    all.checked = false;
    targets.value = "";
    targets.disabled = false;
    targets.setCustomValidity("");
    transitionDialog.showModal();
  });
  transitionDialog.querySelector("[data-preview]").addEventListener("click", () => {
    if (transitionForm.reportValidity()) playTransition(transitionDialog.querySelector(".transition-preview div"), editedTransition());
  });
  transitionDialog.querySelector("[data-close]").addEventListener("click", () => transitionDialog.close());
  const { all: allTransitionSlides, targets: transitionTargets } = transitionForm.elements;
  allTransitionSlides.addEventListener("change", () => { transitionTargets.disabled = allTransitionSlides.checked; });
  transitionTargets.addEventListener("input", () => transitionTargets.setCustomValidity(""));
  transitionForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = transitionTargets.value.trim();
    let slides = allTransitionSlides.checked ? deck.slides : [deck.slides[deck.active]];
    if (!allTransitionSlides.checked && input) {
      const indices = new Set();
      for (const part of input.split(",")) {
        const range = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(part.trim());
        const first = Number(range?.[1]);
        const last = Number(range?.[2] ?? range?.[1]);
        if (!range || first < 1 || last < first || last > deck.slides.length) {
          transitionTargets.setCustomValidity(`Enter slide numbers or ranges from 1 to ${deck.slides.length}.`);
          transitionTargets.reportValidity();
          return;
        }
        for (let index = first - 1; index < last; index++) indices.add(index);
      }
      slides = [...indices].map(index => deck.slides[index]);
    }
    const config = editedTransition();
    for (const slide of slides) slide.transition = config;
    save();
    transitionDialog.close();
    status(allTransitionSlides.checked ? "Transition applied to all slides." :
      input ? `Transition applied to ${slides.length} selected ${slides.length === 1 ? "slide" : "slides"}.` :
        "Transition applied to the current slide.");
  });

  function stopAnimation() {
    for (const timer of effectTimers) window.clearTimeout(timer);
    effectTimers.clear();
    for (const animation of playing.values()) animation.cancel();
    playing.clear();
  }

  function animateEffect({ effect, target, duration, delay }) {
    if (effect === "none" || reducedMotion.matches) return;
    const targets = target === "both" ? [$("present-title"), $("present-content")] : target.startsWith("object:")
      ? [$("present-object-layer").children[Number(target.slice(7))]] : [$("present-" + target)];
    for (const element of targets.filter((element) => element && (element.textContent || element.children.length || target.startsWith("object:")))) {
      playing.get(element)?.cancel();
      playing.set(element, playObjectEffect(element, effect, duration, delay));
    }
  }
  function playObjectEffect(element, effect, duration, delay) {
    const frames = element.style.transform
      ? effects[effect].map((frame) => frame.transform ? { ...frame, transform: element.style.transform + " " + frame.transform } : frame)
      : effects[effect];
    return element.animate(frames, { duration: duration * 1000, delay: delay * 1000, easing: "ease-in-out", fill: "both" });
  }
  function currentEffects(trigger) {
    return (deck.slides[presentedSlide].animations ?? []).filter((effect) => effect.start === trigger);
  }
  function automaticEffects() {
    let elapsed = 0;
    for (const config of currentEffects("auto")) {
      if (!elapsed) animateEffect(config);
      else {
        const timer = window.setTimeout(() => { effectTimers.delete(timer); animateEffect(config); }, elapsed);
        effectTimers.add(timer);
      }
      elapsed += (config.delay + config.duration) * 1000;
    }
  }
  function playAnimation() {
    const queue = currentEffects("manual");
    if (!queue.length) { stopAnimation(); automaticEffects(); return; }
    if (manualEffect === queue.length) {
      stopAnimation();
      manualEffect = 0;
      automaticEffects();
    }
    animateEffect(queue[manualEffect++]);
    $("present-play").textContent = manualEffect === queue.length ? "Replay effects" : "Play next effect";
  }

  function renderPresentation() {
    stopAnimation();
    manualEffect = 0;
    window.clearTimeout(advanceTimer);
    transitioning?.cancel();
    const slide = deck.slides[presentedSlide];
    $("present-title").textContent = slide.title;
    $("present-content").textContent = slide.content;
    drawObjects($("present-object-layer"), slide.objects);
    $("present-notes").textContent = slide.notes || "";
    $("present-notes-toggle").hidden = !slide.notes;
    setPresenterNotes(false);
    applyTheme($("present-title").closest(".slides-paper"), slide);
    $("present-count").textContent = `${presentedSlide + 1} / ${deck.slides.length}`;
    $("present-prev").disabled = visibleSlide(presentedSlide - 1, -1) < 0;
    $("present-next").disabled = visibleSlide(presentedSlide + 1, 1) < 0;
    const config = normalizeTransition(slide.transition);
    transitioning = playTransition($("present-title").closest(".slides-paper"), config);
    if (config.advance && !$("present-next").disabled) {
      advanceTimer = window.setTimeout(() => $("present-next").click(), config.advance);
    }
    const manual = currentEffects("manual");
    $("present-play").hidden = !slide.animations?.length || reducedMotion.matches;
    $("present-play").textContent = manual.length ? "Play effect" : "Replay effects";
    if (!reducedMotion.matches) automaticEffects();
    const focused = document.activeElement;
    if (!slideShow.contains(focused) || focused.disabled || focused.closest("[hidden]")) {
      $("present-title").closest(".slides-paper").focus({ preventScroll: true });
    }
  }
  function visibleSlide(index, direction) {
    for (let candidate = index; candidate >= 0 && candidate < deck.slides.length; candidate += direction) {
      if (!deck.slides[candidate].hidden) return candidate;
    }
    return -1;
  }
  const presentFrom = (index) => {
    const next = visibleSlide(index, 1);
    presentedSlide = next < 0 ? visibleSlide(index, -1) : next;
    if (presentedSlide < 0) return;
    slideShow.showModal();
    renderPresentation();
  };
  $("present-play").addEventListener("click", playAnimation);
  function setPresenterNotes(open) {
    $("present-notes").hidden = !open;
    $("present-notes-toggle").setAttribute("aria-expanded", String(open));
    $("present-notes-toggle").textContent = open ? "Hide speaker notes" : "Show speaker notes";
  }
  $("present-notes-toggle").addEventListener("click", () => setPresenterNotes($("present-notes").hidden));
  slideShow.addEventListener("close", () => {
    stopAnimation();
    window.clearTimeout(advanceTimer);
    transitioning?.cancel();
  });
  reducedMotion.addEventListener("change", () => { if (slideShow.open) renderPresentation(); });
  $("slide-present").addEventListener("click", () => presentFrom(deck.active));
  $("slide-present-start").addEventListener("click", () => presentFrom(0));
  $("present-close").addEventListener("click", () => slideShow.close());
  $("present-prev").addEventListener("click", () => { presentedSlide = visibleSlide(presentedSlide - 1, -1); renderPresentation(); });
  $("present-next").addEventListener("click", () => { presentedSlide = visibleSlide(presentedSlide + 1, 1); renderPresentation(); });
  $("present-title").closest(".slides-paper").addEventListener("click", (event) => {
    if (event.target.closest("a, button") || window.getSelection()?.toString()) return;
    if (!reducedMotion.matches && manualEffect < currentEffects("manual").length) {
      playAnimation();
    } else if (deck.slides[presentedSlide].transition?.onClick !== false) {
      $("present-next").click();
    }
  });
  slideShow.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === " " && event.target === $("present-title").closest(".slides-paper")) {
      event.preventDefault();
      if (event.repeat) return;
      if (!reducedMotion.matches && manualEffect < currentEffects("manual").length) playAnimation();
      else $("present-next").click();
      return;
    }
    const destinations = {
      ArrowLeft: [presentedSlide - 1, -1], PageUp: [presentedSlide - 1, -1],
      ArrowRight: [presentedSlide + 1, 1], PageDown: [presentedSlide + 1, 1],
      Home: [0, 1], End: [deck.slides.length - 1, -1],
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    const next = visibleSlide(...destinations[event.key]);
    if (next < 0 || next === presentedSlide) return;
    presentedSlide = next;
    renderPresentation();
  });

  const commentsDialog = $("slide-comments-dialog");
  const commentsForm = commentsDialog.querySelector("form");
  const commentInput = commentsForm.elements.comment;
  const commentSubmit = commentsForm.querySelector("[type=submit]");
  function renderSlideComments() {
    const slide = deck.slides[deck.active];
    const comments = slide.comments ?? [];
    commentsDialog.querySelector("ol").replaceChildren(...comments.map((comment, index) => {
      const item = document.createElement("li");
      const text = document.createElement("p");
      text.textContent = comment;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button button-outline";
      remove.textContent = "Delete comment";
      remove.setAttribute("aria-label", `Delete comment ${index + 1}`);
      remove.addEventListener("click", () => {
        comments.splice(index, 1);
        save();
        renderSlideComments();
        commentInput.focus();
      });
      item.append(text, remove);
      return item;
    }));
    commentSubmit.disabled = comments.length >= 50;
  }
  $("slide-comments").addEventListener("click", () => {
    commentsForm.reset();
    renderSlideComments();
    commentsDialog.showModal();
    commentInput.focus();
  });
  commentsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = commentInput.value.trim();
    const slide = deck.slides[deck.active];
    const comments = slide.comments ??= [];
    if (!text || comments.length >= 50) return;
    comments.push(text);
    commentInput.value = "";
    save();
    renderSlideComments();
    commentInput.focus();
  });
  commentsDialog.querySelector("[data-close]").addEventListener("click", () => commentsDialog.close());
  $("slide-size").addEventListener("change", (event) => {
    deck.size = event.currentTarget.value;
    save();
    render();
  });
  function isBlankDeck() {
    if (deck.name !== defaultDeckName || deck.size !== "wide" || deck.slides.length !== 1) return false;
    const [slide] = deck.slides;
    const transition = normalizeTransition(slide.transition);
    return !(slide.title || slide.content || slide.notes || slide.comments?.length || slide.objects?.length ||
      slide.animations?.length || slide.hidden || slide.background || slide.layout || slide.bodyAlignment || slide.bodySize || slide.bodyBold || slide.bodyItalic || slide.bodyColor || slide.bodyFont || (slide.theme && slide.theme !== "paper") ||
      transition.effect !== "none" || transition.advance);
  }
  $("slide-import").addEventListener("click", () => $("slide-file").click());
  const findDialog = $("slide-find-dialog");
  const findQuery = findDialog.querySelector("input");
  const findResults = findDialog.querySelector("ol");
  function findSlides() {
    const query = findQuery.value.trim();
    const pattern = query ? new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "iu") : null;
    const results = [];
    if (query) deck.slides.forEach((slide, index) => {
      const text = [
        { value: slide.title, field: "slide-title" },
        { value: slide.content, field: "slide-content" },
        { value: slide.notes, field: "slide-notes" },
      ];
      for (const [objectIndex, object] of (slide.objects ?? []).entries()) {
        text.push({ value: object.text, objectIndex });
        for (const [row, values] of (object.cells ?? []).entries()) {
          for (const [column, value] of values.entries()) text.push({ value, objectIndex, row, column });
        }
      }
      const match = text.find(({ value }) => value && pattern.test(value));
      if (!match) return;
      const { value } = match;
      const { index: offset, 0: matchedText } = pattern.exec(value);
      const matchEnd = offset + matchedText.length;
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button button-outline";
      button.textContent = `Slide ${index + 1}${slide.hidden ? " (hidden)" : ""} · ${slide.title || "Untitled"}`;
      button.addEventListener("click", () => {
        deck.active = index;
        save();
        render();
        findDialog.close();
        if (slideLayout.hasAttribute("data-sorter")) showSorter(false);
        if (match.field) {
          if (match.field === "slide-notes") notesPanel.open = true;
          const field = $(match.field);
          field.focus();
          field.setSelectionRange(offset, matchEnd);
        } else {
          selectObject(match.objectIndex, true);
          if (match.row !== undefined) {
            const field = tableCells.querySelector(`input[data-row="${match.row}"][data-column="${match.column}"]`);
            field?.focus();
            field?.setSelectionRange(offset, matchEnd);
          }
        }
      });
      item.append(button);
      const snippet = document.createElement("p");
      const start = Math.max(0, offset - 24);
      const end = Math.min(value.length, matchEnd + 36);
      const highlight = document.createElement("mark");
      highlight.textContent = matchedText;
      snippet.append((start ? "…" : "") + value.slice(start, offset), highlight,
        value.slice(matchEnd, end) + (end < value.length ? "…" : ""));
      item.append(snippet);
      results.push(item);
    });
    findResults.replaceChildren(...results);
    findDialog.querySelector("[role=status]").textContent = query ? `${results.length} matching ${results.length === 1 ? "slide" : "slides"}` : "";
  }
  findQuery.addEventListener("input", findSlides);
  findQuery.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.isComposing) return;
    event.preventDefault();
    findResults.querySelector("button")?.click();
  });
  findDialog.querySelector("form").addEventListener("submit", event => {
    event.preventDefault();
    findResults.querySelector("button")?.click();
  });
  findDialog.querySelector("[data-close]").addEventListener("click", () => findDialog.close());
  $("slide-find").addEventListener("click", () => {
    findSlides();
    findDialog.showModal();
    findQuery.focus();
    findQuery.select();
  });
  $("slide-save-deck").addEventListener("click", () => save());
  $("slide-new-deck").addEventListener("click", () => {
    if (!isBlankDeck() && !window.confirm("Start a new presentation? Download a PowerPoint copy first if you want to keep this one.")) return;
    deck = newDeck();
    save();
    render();
    $("deck-title").focus();
  });
  let printMode = "deck";
  function buildPrintDeck() {
    const printLayout = $("slide-print-layout");
    if (printMode === "notes") {
      printLayout.replaceChildren(...deck.slides.flatMap((slide, index) => {
        if (slide.hidden || !slide.notes?.trim()) return [];
        const page = document.createElement("section");
        page.className = "slide-print-notes";
        const title = document.createElement("h2");
        title.textContent = `Slide ${index + 1}: ${slide.title.trim() || "Untitled slide"}`;
        const notes = document.createElement("p");
        notes.textContent = slide.notes;
        page.append(title, notes);
        return [page];
      }));
      return;
    }
    const { width, height, type } = window.AdigunPresentation.getSlideDimensions(deck.size);
    const pageStyle = document.createElement("style");
    if (type === "custom") {
      const w = width / 914400;
      const h = height / 914400;
      pageStyle.textContent = `@media print {
        @page adigun-slide-custom { size: ${w}in ${h}in; margin: 0 }
        .slide-print-layout .slides-paper { page: adigun-slide-custom; width: ${w - 0.01}in; height: ${h - 0.01}in; padding: ${Math.min(0.6, w / 12, h / 12)}in }
      }`;
    }
    const printableSlides = printMode === "current" ? [deck.slides[deck.active]] : deck.slides.filter(slide => !slide.hidden);
    printLayout.replaceChildren(pageStyle, ...printableSlides.map(buildStaticSlide));
  }
  function buildStaticSlide(slide) {
    const paper = document.createElement("section");
    paper.className = "slides-paper";
    const heading = document.createElement("h2");
    heading.textContent = slide.title;
    const text = document.createElement("div");
    text.className = "slide-print-content";
    text.textContent = slide.content;
    const objects = document.createElement("div");
    objects.className = "slide-object-layer";
    drawObjects(objects, slide.objects);
    applyTheme(paper, slide);
    paper.append(heading, text, objects);
    return paper;
  }
  async function downloadSlideImage() {
    const button = $("slide-export-image");
    button.disabled = true;
    const { width, height } = window.AdigunPresentation.getSlideDimensions(deck.size);
    const scale = Math.min(1600 / width, 1600 / height);
    const pixelsWide = Math.round(width * scale);
    const pixelsHigh = Math.round(height * scale);
    const paper = buildStaticSlide(deck.slides[deck.active]);
    const filename = (deck.name.trim().replace(/[\\/:*?"<>|]/g, "-") || "Untitled presentation") + `-slide-${deck.active + 1}.png`;
    paper.classList.add("slide-image-export");
    paper.style.width = pixelsWide + "px";
    paper.style.height = pixelsHigh + "px";
    paper.style.padding = Math.round(Math.min(pixelsWide, pixelsHigh) * .08) + "px";
    paper.setAttribute("aria-hidden", "true");
    try {
      document.body.append(paper);
      await Promise.all([document.fonts?.ready, ...Array.from(paper.querySelectorAll("img"), image => image.decode())]);
      const copy = paper.cloneNode(true);
      const originals = [paper, ...paper.querySelectorAll("*")];
      const copies = [copy, ...copy.querySelectorAll("*")];
      const properties = ["display", "position", "top", "right", "bottom", "left", "width", "height", "min-width", "min-height", "box-sizing",
        "overflow", "overflow-wrap", "padding", "margin", "border", "border-radius", "background-color", "color",
        "font-family", "font-size", "font-weight", "font-style", "line-height", "text-align", "text-decoration", "white-space",
        "text-overflow", "grid-template-rows", "grid-template-columns", "place-items", "justify-items",
        "transform", "object-fit"];
      for (const [index, element] of originals.entries()) {
        const style = getComputedStyle(element);
        for (const property of properties) copies[index].style.setProperty(property, style.getPropertyValue(property));
      }
      copy.style.position = "relative";
      copy.style.inset = "auto";
      copy.style.width = pixelsWide + "px";
      copy.style.height = pixelsHigh + "px";
      const markup = new XMLSerializer().serializeToString(copy);
      const image = new Image();
      image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${pixelsWide}" height="${pixelsHigh}"><foreignObject width="100%" height="100%">${markup}</foreignObject></svg>`,
      );
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0);
      // Every slide has an opaque background, including slides without content.
      if (context.getImageData(0, 0, 1, 1).data[3] === 0) throw new Error("The browser did not render the slide background.");
      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("PNG encoding failed.");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      status(`Download started for ${filename}`);
    } catch {
      status("The slide could not be downloaded as a PNG in this browser.");
    } finally {
      paper.remove();
      button.disabled = false;
    }
  }
  $("slide-export-image").addEventListener("click", downloadSlideImage);
  window.addEventListener("beforeprint", buildPrintDeck);
  $("slide-print-deck").addEventListener("click", () => window.print());
  function printSlides(mode) {
    printMode = mode;
    try { window.print(); }
    finally { printMode = "deck"; }
  }
  $("slide-print-current").addEventListener("click", () => printSlides("current"));
  $("slide-print-notes").addEventListener("click", () => printSlides("notes"));
  $("slide-file").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (/\.ppt$/i.test(file.name)) { status("Save this legacy PowerPoint presentation as PPTX, then open it in Slides."); return; }
    if (file.size > 8 * 1024 * 1024) { status("Choose a PPTX file under 8 MB."); return; }
    try {
      const slides = window.AdigunPresentation.importTextSlides(new Uint8Array(await file.arrayBuffer()));
      const empty = isBlankDeck();
      const existing = empty ? [] : deck.slides;
      if (existing.length + slides.length > maxSlides) { status("This import would exceed the 40-slide limit."); return; }
      deck = { name: empty ? file.name.replace(/\.pptx$/i, "").slice(0, 100) : deck.name,
        size: empty ? slides.slideSize : deck.size, active: existing.length, slides: [...existing, ...slides] };
      save();
      render();
      status(!empty && slides.slideSize !== deck.size
        ? "Slides imported using the current deck size."
        : "Slide text, supported pictures and speaker notes imported. Advanced formatting may differ.");
    } catch (error) {
      status(error.message || "This PowerPoint file could not be opened.");
    }
  });

  $("slide-export").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const hasComments = deck.slides.some((slide) => slide.comments?.length);
      const slides = deck.slides.map((slide) => ({ ...slide, lines: slide.content.split("\n") }));
      const blob = await window.AdigunPresentation.createBlob(slides, deck.size);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const filename = deck.name.trim().replace(/[\\/:*?"<>|]/g, "-") || "Untitled presentation";
      link.download = filename + ".pptx";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status(hasComments ? "PowerPoint exported. Comments remain on this device." : "PowerPoint exported");
    } catch {
      status("The PowerPoint file could not be exported.");
    } finally { button.disabled = false; }
  });
  render();
})();
