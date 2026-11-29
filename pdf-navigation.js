import { openPdfRaster, renderPdfPage } from "./pdf-render.js";
import { parsePages } from "./pdf-pages.js";

export function bindPdfNavigation(sources, preview, currentSourcePreview) {
  const $ = (id) => document.getElementById(id);
  const panel = $("pdf-navigation");
  const paneWidth = $("pdf-navigation-width");
  const widthPreference = "adigun-pdf-navigation-width";
  function applyPaneWidth() {
    panel.closest(".pdf-layout").style.setProperty("--pdf-navigation-width", `${paneWidth.valueAsNumber}px`);
  }
  try {
    const savedWidth = Number(window.localStorage.getItem(widthPreference));
    if (savedWidth >= Number(paneWidth.min) && savedWidth <= Number(paneWidth.max)) paneWidth.valueAsNumber = savedWidth;
  } catch { /* Use the default width if browser storage is unavailable. */ }
  applyPaneWidth();
  paneWidth.addEventListener("input", applyPaneWidth);
  paneWidth.addEventListener("change", () => {
    try { window.localStorage.setItem(widthPreference, paneWidth.value); }
    catch { /* The pane still resizes for this visit. */ }
  });
  const source = $("pdf-navigation-source");
  const thumbnails = $("pdf-thumbnails");
  const bookmarks = $("pdf-bookmarks");
  const results = $("pdf-search-results");
  const status = $("pdf-navigation-status");
  const pageForms = [$("pdf-jump"), $("pdf-reader-jump")];
  const firstPage = $("pdf-first-page");
  const lastPage = $("pdf-last-page");
  firstPage.addEventListener("click", () => jumpToBoundary(0));
  lastPage.addEventListener("click", () => jumpToBoundary(session?.document?.numPages - 1));
  function jumpToBoundary(index) {
    if (!session?.document) return;
    showPage(index);
    pageForms[0].elements.page.focus({ preventScroll: true });
  }
  const search = $("pdf-search");
  const stopSearch = $("pdf-search-stop");
  const previousMatch = $("pdf-search-prev");
  const nextMatch = $("pdf-search-next");
  const toggle = $("pdf-navigation-toggle");
  const reader = $("pdf-reader");
  const scroll = $("pdf-reader-scroll");
  const zoom = $("pdf-reader-zoom");
  const hand = $("pdf-reader-hand");
  const layout = $("pdf-reader-layout");
  const browserPreview = $("pdf-preview");
  let session;
  let generation = 0;
  const jobs = new Map();
  let continuousObserver;
  let scrollFrame;
  let drag;

  function clearSearchResults() {
    results.replaceChildren();
    previousMatch.disabled = nextMatch.disabled = true;
  }
  stopSearch.addEventListener("click", () => {
    if (!session?.searching) return;
    session.stopSearch = true;
    stopSearch.disabled = true;
    status.textContent = "Stopping PDF search…";
  });
  function moveSearchResult(direction) {
    if (!session?.document) return;
    const rows = [...results.children];
    if (!rows.length) return;
    const current = rows.findIndex(row => Number(row.dataset.index) === session.index);
    const next = current < 0 ? (direction > 0 ? 0 : rows.length - 1) : (current + direction + rows.length) % rows.length;
    const destination = rows[next];
    showPage(Number(destination.dataset.index));
    destination.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }
  previousMatch.addEventListener("click", () => moveSearchResult(-1));
  nextMatch.addEventListener("click", () => moveSearchResult(1));

  scroll.addEventListener("keydown", (event) => {
    if (event.target !== scroll || event.defaultPrevented || event.altKey || event.shiftKey || !session?.document) return;
    if (event.ctrlKey || event.metaKey) {
      if (event.key !== "Home" && event.key !== "End") return;
      event.preventDefault();
      showPage(event.key === "Home" ? 0 : session.document.numPages - 1);
      return;
    }
    if (layout.value === "continuous" || !scroll.firstElementChild?.style.height) return;
    const direction = event.key === "PageDown" ? 1 : event.key === "PageUp" ? -1 : 0;
    if (!direction) return;
    const atEdge = direction < 0 ? scroll.scrollTop <= 1 : scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 1;
    const index = session.index + direction;
    if (!atEdge || index < 0 || index >= session.document.numPages) return;
    event.preventDefault();
    showPage(index, direction < 0);
  });

  function showReaderStatus() {
    if (reader.hidden || !session?.document) return;
    $("pdf-view-status").textContent = `Page ${session.index + 1} of ${session.document.numPages} · ${layout.selectedOptions[0].textContent} · ${zoom.selectedOptions[0].textContent}`;
  }

  hand.addEventListener("click", () => {
    const enabled = scroll.classList.toggle("pdf-reader-hand");
    hand.setAttribute("aria-pressed", String(enabled));
  });
  scroll.addEventListener("pointerdown", (event) => {
    if (!scroll.classList.contains("pdf-reader-hand") || !event.isPrimary || event.button !== 0) return;
    if (scroll.scrollHeight <= scroll.clientHeight && scroll.scrollWidth <= scroll.clientWidth) return;
    const box = scroll.getBoundingClientRect();
    if (event.clientX >= box.left + scroll.clientLeft + scroll.clientWidth ||
        event.clientY >= box.top + scroll.clientTop + scroll.clientHeight) return;
    event.preventDefault();
    scroll.focus({ preventScroll: true });
    scroll.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: scroll.scrollLeft, top: scroll.scrollTop };
    scroll.classList.add("pdf-reader-dragging");
  });
  scroll.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    scroll.scrollTo(drag.left + drag.x - event.clientX, drag.top + drag.y - event.clientY);
  });
  scroll.addEventListener("lostpointercapture", (event) => {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    scroll.classList.remove("pdf-reader-dragging");
  });

  function cancelPageRender(surface) {
    const job = jobs.get(surface);
    jobs.delete(surface);
    job?.canvasTask?.cancel();
    job?.textTask?.cancel();
  }

  function clearPages() {
    continuousObserver?.disconnect();
    continuousObserver = undefined;
    cancelAnimationFrame(scrollFrame);
    scrollFrame = undefined;
    for (const surface of jobs.keys()) cancelPageRender(surface);
    scroll.replaceChildren();
  }

  function stop() {
    stopSearch.hidden = true;
    firstPage.disabled = lastPage.disabled = true;
    generation++;
    clearPages();
    if (!session) return;
    session.observer?.disconnect();
    void session.task.destroy().catch(() => {});
    session = undefined;
  }

  function pageScale(width, height) {
    const widthScale = Math.max(0.15, (scroll.clientWidth - 28) / width);
    const heightScale = Math.max(0.15, (scroll.clientHeight - 28) / height);
    return zoom.value === "fit" ? Math.min(widthScale, heightScale) :
      zoom.value === "width" ? widthScale : Number(zoom.value);
  }

  function setSurfaceSize(surface, width, height) {
    surface.style.width = width + "px";
    surface.style.height = height + "px";
  }

  async function drawPage(view, index, pageSurface, startAtBottom = false) {
    const job = {};
    jobs.set(pageSurface, job);
    const active = () => jobs.get(pageSurface) === job;
    try {
      const page = await view.document.getPage(index + 1);
      if (!active()) return;
      const rotation = (page.rotate + (view.rotation ?? 0)) % 360;
      const original = page.getViewport({ scale: 1, rotation });
      view.pageSizes.set(index, { width: original.width, height: original.height });
      const scale = pageScale(original.width, original.height);
      const viewport = page.getViewport({ scale, rotation });
      setSurfaceSize(pageSurface, viewport.width, viewport.height);
      if (startAtBottom) scroll.scrollTop = scroll.scrollHeight;
      pageSurface.style.setProperty("--scale-factor", viewport.scale);
      const canvas = document.createElement("canvas");
      const density = Math.min(window.devicePixelRatio || 1, 3000 / Math.max(viewport.width, viewport.height));
      canvas.width = Math.max(1, Math.floor(viewport.width * density));
      canvas.height = Math.max(1, Math.floor(viewport.height * density));
      canvas.setAttribute("aria-hidden", "true");
      const textLayer = document.createElement("div");
      textLayer.className = "pdf-reader-text";
      job.canvasTask = page.render({ canvasContext: canvas.getContext("2d"), viewport, transform: [density, 0, 0, density, 0, 0], background: "white" });
      await job.canvasTask.promise;
      if (!active()) return;
      pageSurface.replaceChildren(canvas, textLayer);
      job.textTask = window.pdfjsLib.renderTextLayer({ textContentSource: page.streamTextContent(), container: textLayer, viewport });
      await job.textTask.promise;
    } catch (error) {
      if (active()) status.textContent = error.message || "The page could not be displayed.";
    }
  }

  function updatePageIndex(index) {
    thumbnails.children[session.index]?.firstElementChild.removeAttribute("aria-current");
    thumbnails.children[index]?.firstElementChild.setAttribute("aria-current", "page");
    for (const form of pageForms) form.elements.page.value = index + 1;
    session.index = index;
    for (const row of results.children) {
      if (Number(row.dataset.index) === index) row.firstElementChild.setAttribute("aria-current", "page");
      else row.firstElementChild.removeAttribute("aria-current");
    }
    $("pdf-reader-page").textContent = `of ${session.document.numPages}`;
    $("pdf-reader-prev").disabled = index === 0;
    firstPage.disabled = index === 0;
    lastPage.disabled = index === session.document.numPages - 1;
    $("pdf-reader-next").disabled = index + 1 >= session.document.numPages;
    showReaderStatus();
  }

  function buildReader(view, startAtBottom = false) {
    clearPages();
    const continuous = layout.value === "continuous";
    scroll.classList.toggle("pdf-reader-continuous", continuous);
    if (!continuous) {
      const surface = document.createElement("div");
      surface.className = "pdf-reader-page";
      scroll.append(surface);
      scroll.scrollTo(0, 0);
      void drawPage(view, view.index, surface, startAtBottom);
      return;
    }
    const fallback = view.pageSizes.get(view.index) ?? (view.rotation % 180 ? { width: 792, height: 612 } : { width: 612, height: 792 });
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < view.document.numPages; index++) {
      const surface = document.createElement("div");
      surface.className = "pdf-reader-page";
      surface.dataset.index = index;
      surface.setAttribute("role", "group");
      surface.setAttribute("aria-label", `Page ${index + 1}`);
      const { width, height } = view.pageSizes.get(index) ?? fallback;
      const scale = pageScale(width, height);
      setSurfaceSize(surface, width * scale, height * scale);
      fragment.append(surface);
    }
    scroll.append(fragment);
    const observer = new IntersectionObserver((entries) => {
      if (observer !== continuousObserver || session !== view) return;
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting && !jobs.has(target)) void drawPage(view, Number(target.dataset.index), target);
        if (!isIntersecting && jobs.has(target)) {
          cancelPageRender(target);
          target.replaceChildren();
        }
      }
    }, { root: scroll, rootMargin: "75% 0px" });
    continuousObserver = observer;
    for (const surface of scroll.children) observer.observe(surface);
    goToSurface(view.index);
  }

  function goToSurface(index) {
    const surface = scroll.children[index];
    if (!surface) return;
    const inset = Math.max(14, (scroll.clientHeight - surface.offsetHeight) / 2);
    scroll.scrollTo(0, surface.offsetTop - inset);
  }

  scroll.addEventListener("scroll", () => {
    if (!continuousObserver || scrollFrame !== undefined) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = undefined;
      if (!continuousObserver || !session?.document || !scroll.children.length) return;
      const center = scroll.scrollTop + scroll.clientHeight / 2;
      let first = 0;
      let last = scroll.children.length - 1;
      while (first < last) {
        const middle = Math.floor((first + last) / 2);
        const page = scroll.children[middle];
        if (page.offsetTop + page.offsetHeight < center) first = middle + 1;
        else last = middle;
      }
      if (first !== session.index) updatePageIndex(first);
    });
  }, { passive: true });

  function showPage(index, startAtBottom = false) {
    if (!session?.document || !Number.isInteger(index) || index < 0 || index >= session.document.numPages) return;
    updatePageIndex(index);
    const thumbnail = thumbnails.children[index]?.getBoundingClientRect();
    if (thumbnail && thumbnails.clientHeight) {
      const top = thumbnails.getBoundingClientRect().top + thumbnails.clientTop;
      const bottom = top + thumbnails.clientHeight;
      if (thumbnail.top < top) thumbnails.scrollTop += thumbnail.top - top;
      else if (thumbnail.bottom > bottom) thumbnails.scrollTop += thumbnail.bottom - bottom;
    }
    preview(session.item.file, index + 1);
    browserPreview.hidden = true;
    reader.hidden = false;
    showReaderStatus();
    if (continuousObserver) goToSurface(index);
    else buildReader(session, startAtBottom);
  }

  function pageLink(text, index) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button button-outline";
    button.textContent = text;
    button.addEventListener("click", () => showPage(index));
    return button;
  }

  async function listBookmarks(view) {
    const outline = await view.document.getOutline();
    if (!outline || session !== view) return;
    const pending = [...outline].reverse();
    for (let count = 0; count < 200 && pending.length && session === view; count++) {
      const item = pending.pop();
      pending.push(...item.items.slice(0, 200).reverse());
      const dest = typeof item.dest === "string" ? await view.document.getDestination(item.dest) : item.dest;
      if (!dest?.length) continue;
      try {
        const index = Number.isInteger(dest[0]) ? dest[0] : await view.document.getPageIndex(dest[0]);
        if (session !== view || index < 0 || index >= view.document.numPages) continue;
        const row = document.createElement("li");
        row.append(pageLink(item.title || `Page ${index + 1}`, index));
        bookmarks.append(row);
      } catch { /* Skip a bookmark with an invalid page target. */ }
    }
    $("pdf-bookmark-section").hidden = !bookmarks.children.length;
  }

  async function load(initialPage = 1) {
    stop();
    const request = generation;
    thumbnails.replaceChildren();
    bookmarks.replaceChildren();
    clearSearchResults();
    $("pdf-bookmark-section").hidden = true;
    for (const form of pageForms) form.querySelector("button").disabled = true;
    search.querySelector("button").disabled = true;
    const item = sources[source.value];
    if (!item) { status.textContent = "Open a PDF to navigate its pages."; return; }
    status.textContent = "Opening page navigation…";
    try {
      const bytes = new Uint8Array(await item.file.arrayBuffer());
      if (request !== generation || panel.hidden || sources[source.value] !== item) return;
      const view = { item, task: openPdfRaster(bytes), rotation: 0, pageSizes: new Map() };
      session = view;
      view.document = await view.task.promise;
      if (session !== view) return;
      for (const form of pageForms) form.elements.page.max = view.document.numPages;
      for (const form of pageForms) form.querySelector("button").disabled = false;
      search.querySelector("button").disabled = false;
      const list = document.createDocumentFragment();
      for (let index = 0; index < view.document.numPages; index++) {
        const row = document.createElement("li");
        row.dataset.index = index;
        const button = pageLink(`Page ${index + 1}`, index);
        const canvas = document.createElement("canvas");
        canvas.width = 75;
        canvas.height = 96;
        canvas.setAttribute("aria-hidden", "true");
        button.prepend(canvas);
        row.append(button);
        list.append(row);
      }
      thumbnails.append(list);
      view.observer = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          if (session !== view || !isIntersecting) continue;
          view.observer.unobserve(target);
          void renderPdfPage(view.document, Number(target.dataset.index), target.querySelector("canvas"), 0, 155)
            .catch(() => { target.querySelector("canvas").hidden = true; });
        }
      }, { root: thumbnails });
      for (const row of thumbnails.children) view.observer.observe(row);
      showPage(initialPage >= 1 && initialPage <= view.document.numPages ? initialPage - 1 : 0);
      status.textContent = `${view.document.numPages} ${view.document.numPages === 1 ? "page" : "pages"}`;
      void listBookmarks(view).catch(() => {});
    } catch (error) {
      if (request === generation && !panel.hidden) status.textContent = error.message || "Page navigation could not open this PDF.";
    }
  }

  function close() {
    if (!reader.hidden) {
      if (continuousObserver && session?.document) preview(session.item.file, session.index + 1);
      browserPreview.hidden = !browserPreview.hasAttribute("src");
    }
    reader.hidden = true;
    $("pdf-view-status").textContent = browserPreview.hidden ? "No PDF open" : "Browser preview";
    panel.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    stop();
  }
  function updateSourceOptions(index) {
    source.replaceChildren(...sources.map((item, index) => new Option(item.file.name, index)));
    source.selectedIndex = index;
  }
  toggle.addEventListener("click", () => {
    if (!panel.hidden) { close(); return; }
    const current = currentSourcePreview();
    updateSourceOptions(current.index);
    panel.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    void load(current.page);
    source.focus();
  });
  $("pdf-navigation-close").addEventListener("click", () => { close(); toggle.focus(); });
  source.addEventListener("change", () => void load());
  $("pdf-reader-prev").addEventListener("click", () => { if (session?.document) showPage(session.index - 1); });
  $("pdf-reader-next").addEventListener("click", () => { if (session?.document) showPage(session.index + 1); });
  $("pdf-reader-rotate").addEventListener("click", () => {
    if (!session?.document) return;
    session.rotation = (session.rotation + 90) % 360;
    session.pageSizes.clear();
    buildReader(session);
  });
  const printStyle = document.createElement("style");
  printStyle.media = "print";
  document.head.append(printStyle);
  const printPage = document.createElement("img");
  printPage.className = "pdf-print-page";
  printPage.alt = "";
  document.body.append(printPage);
  function clearPrintPage() {
    if (printPage.hasAttribute("src")) URL.revokeObjectURL(printPage.src);
    printPage.removeAttribute("src");
    delete document.body.dataset.pdfPrintPage;
  }
  window.addEventListener("afterprint", clearPrintPage);
  async function outputReaderPage(event, print = false) {
    if (!session?.document) return;
    const { document: pdf, item, index, rotation } = session;
    const button = event.currentTarget;
    const canvas = document.createElement("canvas");
    button.disabled = true;
    try {
      const size = await renderPdfPage(pdf, index, canvas, rotation);
      const image = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!image) throw new Error("The page image could not be created.");
      const url = URL.createObjectURL(image);
      if (print) {
        clearPrintPage();
        printStyle.textContent = `@page adigun-pdf-reader { size: ${size.width}pt ${size.height}pt; margin: 0; }
          .pdf-print-page { max-height: ${Math.max(1, size.height - 1)}pt; }`;
        printPage.src = url;
        await printPage.decode();
        document.body.dataset.pdfPrintPage = "true";
        window.print();
        return;
      }
      const link = document.createElement("a");
      link.href = url;
      link.download = `${item.file.name.replace(/\.pdf$/i, "")}-page-${index + 1}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = `Page ${index + 1} downloaded as PNG.`;
    } catch {
      if (print) clearPrintPage();
      status.textContent = print ? "The page could not be printed." : "The page could not be downloaded as PNG.";
    } finally {
      canvas.width = canvas.height = 0;
      button.disabled = false;
    }
  }
  $("pdf-reader-png").addEventListener("click", (event) => void outputReaderPage(event));
  $("pdf-reader-print").addEventListener("click", (event) => void outputReaderPage(event, true));
  for (const control of [zoom, layout]) {
    control.addEventListener("change", () => {
      if (session?.document) buildReader(session);
      showReaderStatus();
    });
  }
  new ResizeObserver(() => {
    if (!reader.hidden && session?.document && ["fit", "width"].includes(zoom.value)) buildReader(session);
  }).observe(scroll);
  for (const form of pageForms) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const field = form.elements.page;
      if (!field.reportValidity()) {
        field.focus();
        return;
      }
      showPage(field.valueAsNumber - 1);
    });
  }
  search.addEventListener("submit", async (event) => {
    event.preventDefault();
    const view = session;
    const query = search.elements.query.value.trim().replace(/\s+/g, " ");
    if (!view?.document || view.searching || !query) return;
    let pageIndexes;
    try {
      pageIndexes = parsePages(search.elements.pages.value, view.document.numPages).sort((left, right) => left - right);
    } catch (error) {
      status.textContent = error.message;
      search.elements.pages.focus();
      return;
    }
    const run = search.querySelector("button");
    const matchCase = search.elements.matchCase.checked;
    const literal = query.replace(/[.*+?^{}()|[\]\\]/g, character => "\\" + character);
    const wordCharacter = "[\\p{L}\\p{M}\\p{N}\\p{Pc}]";
    const expression = search.elements.wholeWords.checked
      ? `(?<!${wordCharacter})${literal}(?!${wordCharacter})` : literal;
    const pattern = new RegExp(expression, matchCase ? "gu" : "giu");
    run.disabled = true;
    view.searching = true;
    view.stopSearch = false;
    stopSearch.hidden = stopSearch.disabled = false;
    clearSearchResults();
    try {
      let matchedPages = 0;
      let totalMatches = 0;
      let unreadablePages = 0;
      for (const [position, index] of pageIndexes.entries()) {
        if (session !== view) return;
        status.textContent = `Searching page ${index + 1} (${position + 1} of ${pageIndexes.length})…`;
        let data;
        try {
          const page = await view.document.getPage(index + 1);
          data = await page.getTextContent();
        } catch (error) {
          if (session !== view) return;
          if (view.stopSearch) break;
          unreadablePages++;
          continue;
        }
        if (session !== view) return;
        if (view.stopSearch) break;
        const text = data.items.map((item) => item.str ?? "").join(" ").replace(/\s+/g, " ");
        const occurrences = text.matchAll(pattern);
        const match = occurrences.next().value;
        if (!match) continue;
        let pageMatches = 1;
        const moreMatches = [];
        for (const occurrence of occurrences) {
          pageMatches++;
          if (moreMatches.length < 9) moreMatches.push(occurrence);
        }
        const row = document.createElement("li");
        row.dataset.index = index;
        const start = match.index;
        const end = start + match[0].length;
        const result = pageLink(`Page ${index + 1} · ${pageMatches} ${pageMatches === 1 ? "match" : "matches"} · ${start > 24 ? "…" : ""}${text.slice(Math.max(0, start - 24), start)}`, index);
        const highlight = document.createElement("mark");
        highlight.textContent = match[0];
        result.append(highlight, text.slice(end, end + 36) + (end + 36 < text.length ? "…" : ""));
        row.append(result);
        if (moreMatches.length) {
          const details = document.createElement("details");
          const heading = document.createElement("summary");
          heading.textContent = pageMatches > 10 ? "Show 9 more matches (first 10 shown)" :
            `Show ${pageMatches - 1} more ${pageMatches === 2 ? "match" : "matches"}`;
          const snippets = document.createElement("ol");
          for (const occurrence of moreMatches) {
            const snippet = document.createElement("li");
            const start = occurrence.index;
            const end = start + occurrence[0].length;
            const hit = document.createElement("strong");
            hit.textContent = occurrence[0];
            snippet.append(text.slice(Math.max(0, start - 24), start), hit, text.slice(end, end + 36));
            snippets.append(snippet);
          }
          details.append(heading, snippets);
          row.append(details);
        }
        if (index === view.index) row.firstElementChild.setAttribute("aria-current", "page");
        results.append(row);
        matchedPages++;
        totalMatches += pageMatches;
      }
      const summary = totalMatches
        ? `${totalMatches} ${totalMatches === 1 ? "match" : "matches"} on ${matchedPages} ${matchedPages === 1 ? "page" : "pages"}.`
        : "No matches in the PDF text layer.";
      const outcome = view.stopSearch
        ? "Search stopped. " + (totalMatches ? summary : "No matches found before stopping.")
        : summary;
      status.textContent = unreadablePages
        ? outcome + ` Could not search ${unreadablePages} ${unreadablePages === 1 ? "page" : "pages"}.`
        : outcome;
      previousMatch.disabled = nextMatch.disabled = !matchedPages;
    } catch (error) {
      if (session === view) status.textContent = error.message || "PDF text search failed.";
    } finally {
      if (session === view) {
        view.searching = false;
        run.disabled = false;
        if (document.activeElement === stopSearch) run.focus();
        stopSearch.hidden = true;
      }
    }
  });
  function currentPage() {
    if (!reader.hidden && session?.document) return { file: session.item.file, page: session.index + 1 };
    return null;
  }
  function syncSourceOrder() {
    if (panel.hidden) return;
    const index = sources.indexOf(session?.item);
    if (index < 0) { close(); return; }
    updateSourceOptions(index);
  }
  return { close, currentPage, syncSourceOrder };
}
