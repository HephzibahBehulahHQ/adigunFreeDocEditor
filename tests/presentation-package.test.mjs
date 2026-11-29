import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { JSDOM } from "jsdom";

const window = {};
const context = vm.createContext({ window, URL, Uint8Array, Uint16Array, Uint32Array, Int32Array, TextEncoder, TextDecoder });
for (const file of ["assets/vendor/fflate.min.js", "presentation-package.js"]) {
  vm.runInContext(fs.readFileSync(new URL("../" + file, import.meta.url), "utf8"), context);
  if (file.endsWith("fflate.min.js")) window.fflate = context.fflate;
}
const parts = window.AdigunPresentation.createParts([
  { title: "First <slide>", lines: ["A & B", "Second line"], theme: "midnight", notes: "Private <notes>\nSpeaker & team" },
  { title: "Blank", lines: [], hidden: true, transition: { effect: "fade", duration: 1500, advance: 3000 },
    objects: [{ kind: "ellipse", x: 10, y: 20, width: 25, height: 18, rotation: 30, text: "Review", fill: "DAA9EF" }] },
]);
assert.match(window.fflate.strFromU8(parts["ppt/presentation.xml"]), /r:id="rId1".*r:id="rId2"/);
assert.match(window.fflate.strFromU8(parts["ppt/slides/slide1.xml"]), /First &lt;slide&gt;.*A &amp; B.*Second line/);
assert.match(window.fflate.strFromU8(parts["ppt/slides/slide1.xml"]), /<p:bg>.*srgbClr val="17213A".*srgbClr val="F3F5F9"/);
assert.match(window.fflate.strFromU8(parts["ppt/slides/slide2.xml"]), /name="Content".*<a:p>/);
assert.throws(() => window.AdigunPresentation.createParts(Array(81).fill({ title: "", lines: [] })), /limited to 80/);
const dom = new JSDOM();
try {
  const slides = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(parts), dom.window.DOMParser);
  const wipeDirections = [["wipeLeft", "l"], ["wipeRight", "r"], ["wipeUp", "u"], ["wipeDown", "d"]];
  const wipeParts = window.AdigunPresentation.createParts(wipeDirections.map(([effect]) => ({
    title: effect, lines: [], transition: { effect, duration: 1200, advance: 3500 },
  })));
  for (const [index, [, direction]] of wipeDirections.entries()) {
    assert.ok(window.fflate.strFromU8(wipeParts[`ppt/slides/slide${index + 1}.xml`]).includes(`<p:wipe dir="${direction}"/>`));
  }
  const reopenedWipes = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(wipeParts), dom.window.DOMParser);
  assert.deepEqual(JSON.parse(JSON.stringify(reopenedWipes.map(slide => slide.transition))),
    wipeDirections.map(([effect]) => ({ effect, duration: 1200, advance: 3500 })));
  const pushDirections = [["push", "l"], ["pushRight", "r"], ["pushUp", "u"], ["pushDown", "d"]];
  const pushParts = window.AdigunPresentation.createParts(pushDirections.map(([effect]) => ({
    title: effect, lines: [], transition: { effect, duration: 850, advance: 2600 },
  })));
  for (const [index, [, direction]] of pushDirections.entries()) {
    assert.match(window.fflate.strFromU8(pushParts[`ppt/slides/slide${index + 1}.xml`]), new RegExp(`<p:push dir="${direction}"/>`));
  }
  const reopenedPushes = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(pushParts), dom.window.DOMParser);
  assert.deepEqual(JSON.parse(JSON.stringify(reopenedPushes.map(slide => slide.transition))),
    pushDirections.map(([effect]) => ({ effect, duration: 850, advance: 2600 })));
  const timedTransition = { effect: "fade", duration: 875, advance: 2675, onClick: false };
  const timedParts = window.AdigunPresentation.createParts([{ title: "Timed", lines: [], transition: timedTransition }]);
  assert.match(window.fflate.strFromU8(timedParts["ppt/slides/slide1.xml"]), /advClick="0" advTm="2675" p14:dur="875"/);
  const [timedSlide] = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(timedParts), dom.window.DOMParser);
  assert.deepEqual({ ...timedSlide.transition }, timedTransition);
  assert.deepEqual(JSON.parse(JSON.stringify(slides)), [
    { title: "First <slide>", content: "A & B\nSecond line", theme: "midnight", notes: "Private <notes>\nSpeaker & team" },
    { title: "Blank", content: "", hidden: true, transition: { effect: "fade", duration: 1500, advance: 3000 },
      objects: [{ kind: "ellipse", x: 10, y: 20, width: 25, height: 18, rotation: 30, text: "Review", fill: "DAA9EF" }] },
  ]);
  const grouped = [
    { kind: "rectangle", x: 15, y: 12, width: 20, height: 12, text: "First", textSize: 26, textFont: "Verdana", textColor: "A02F64", textBold: true, textItalic: true, textAlign: "right", group: 2, link: "https://example.com/?a=1&b=2" },
    { kind: "text", x: 45, y: 40, width: 20, height: 12, text: "Outside" },
    { kind: "ellipse", x: 52, y: 13, width: 16, height: 14, rotation: 30, text: "Second", group: 2 },
  ];
  const groupedParts = window.AdigunPresentation.createParts([{ title: "Group test", lines: [], objects: grouped }]);
  const xml = window.fflate.strFromU8(groupedParts["ppt/slides/slide1.xml"]);
  assert.match(xml, /<p:grpSp><p:nvGrpSpPr><p:cNvPr id="31" name="Adigun group"/);
  assert.match(xml, /<a:hlinkClick r:id="rIdLink1"\/>/);
  assert.match(window.fflate.strFromU8(groupedParts["ppt/slides/_rels/slide1.xml.rels"]), /Target="https:\/\/example.com\/\?a=1&amp;b=2" TargetMode="External"/);
  const [reopened] = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(groupedParts), dom.window.DOMParser);
  assert.deepEqual(Array.from(reopened.objects, ({ text, x, group }) => [text, x, group]),
    [["Outside", 45, undefined], ["First", 15, 1], ["Second", 52, 1]]);
  assert.equal(reopened.objects[1].link, grouped[0].link);
  assert.equal(reopened.objects[1].textSize, 26);
  assert.equal(reopened.objects[1].textFont, "Verdana");
  assert.equal(reopened.objects[1].textColor, "A02F64");
  assert.match(xml, /<a:latin typeface="Verdana"\/>/);
  assert.equal(reopened.objects[1].textBold, true);
  assert.equal(reopened.objects[1].textItalic, true);
  assert.equal(reopened.objects[1].textAlign, "right");
  assert.match(xml, /algn="r"\/><a:r><a:rPr sz="2600"/);
  assert.match(xml, /<a:rPr sz="2600" b="1" i="1">/);
  const standardParts = window.AdigunPresentation.createParts([
    { title: "Standard deck", lines: [], objects: grouped, background: "#264866" },
  ], "standard");
  const standardPresentation = window.fflate.strFromU8(standardParts["ppt/presentation.xml"]);
  assert.match(standardPresentation, /<p:sldSz cx="9144000" cy="6858000" type="screen4x3"\/>/);
  const standardDeck = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(standardParts), dom.window.DOMParser);
  assert.equal(standardDeck.slideSize, "standard");
  assert.equal(standardDeck[0].background, "264866");
  assert.equal(slides.slideSize, "wide");
  const centeredParts = window.AdigunPresentation.createParts([{ title: "Cover", lines: ["Subtitle"], layout: "centered" }]);
  const centeredXml = window.fflate.strFromU8(centeredParts["ppt/slides/slide1.xml"]);
  assert.match(centeredXml, /name="Title".*?y="2400000".*?<a:pPr algn="ctr"\/>/);
  assert.match(centeredXml, /name="Content".*?y="3429000".*?<a:pPr algn="ctr"\/>/);
  const [cover] = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(centeredParts), dom.window.DOMParser);
  assert.deepEqual({ ...cover }, { title: "Cover", content: "Subtitle", layout: "centered" });
  const alignedParts = window.AdigunPresentation.createParts([{ title: "Cover", lines: ["One", "Two"], layout: "centered", bodyAlignment: "right", bodySize: 32, bodyBold: true, bodyItalic: true, bodyColor: "17419A", bodyFont: "Georgia" }]);
  const alignedXml = window.fflate.strFromU8(alignedParts["ppt/slides/slide1.xml"]);
  assert.equal([...alignedXml.matchAll(/<a:pPr algn="r"\/>/g)].length, 2);
  assert.equal([...alignedXml.matchAll(/sz="3200"/g)].length, 2);
  assert.equal([...alignedXml.matchAll(/sz="3200" b="1" i="1"/g)].length, 2);
  assert.equal([...alignedXml.matchAll(/<a:srgbClr val="17419A"\/>/g)].length, 2);
  const [aligned] = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(alignedParts), dom.window.DOMParser);
  assert.equal(aligned.bodyAlignment, "right");
  assert.equal(aligned.bodySize, 32);
  assert.equal(aligned.bodyBold, true);
  assert.equal(aligned.bodyItalic, true);
  assert.equal(aligned.bodyColor, "17419A");
  assert.equal([...alignedXml.matchAll(/<a:latin typeface="Georgia"\/>/g)].length, 2);
  assert.equal(aligned.bodyFont, "Georgia");
  assert.equal(aligned.layout, "centered");
  const customSize = "5486400x8229600";
  const customParts = window.AdigunPresentation.createParts([{ title: "Portrait deck", lines: [], objects: grouped }], customSize);
  const customDeck = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(customParts), dom.window.DOMParser);
  assert.equal(customDeck.slideSize, customSize);
  assert.match(window.fflate.strFromU8(customParts["ppt/presentation.xml"]), /<p:sldSz cx="5486400" cy="8229600" type="custom"\/>/);
  const portraitXml = window.fflate.strFromU8(customParts["ppt/slides/slide1.xml"]);
  assert.match(portraitXml, /name="Title".*?<a:off x="360000" y="420000"\/><a:ext cx="4725000" cy="1080000"\/>/);
  assert.match(portraitXml, /name="Content".*?<a:off x="405000" y="1740000"\/><a:ext cx="4635000" cy="6000000"\/>/);
  assert.deepEqual(JSON.parse(JSON.stringify(customDeck[0].objects)), JSON.parse(JSON.stringify(reopened.objects)));
  assert.equal(window.AdigunPresentation.getSlideDimensions("0x99999999").type, "screen16x9");
  assert.deepEqual(JSON.parse(JSON.stringify(standardDeck[0].objects)), JSON.parse(JSON.stringify(reopened.objects)));
  for (const unsafe of ["javascript:alert(1)", "file:///secret", "https://user:secret@example.com"]) {
    assert.equal(window.AdigunPresentation.normalizeObjectLink(unsafe), "");
  }
  groupedParts["ppt/slides/slide1.xml"] = window.fflate.strToU8(xml.replace(
    '<a:off x="1828800" y="822960"/><a:ext', '<a:off x="2438400" y="822960"/><a:ext',
  ));
  const [moved] = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(groupedParts), dom.window.DOMParser);
  assert.deepEqual(Array.from(moved.objects, ({ x }) => x), [45, 20, 57]);
  const animations = [
    { effect: "pulse", target: "content", start: "auto", duration: 1.4, delay: 0.2 },
    { effect: "fade", target: "both", start: "auto", duration: 0.65, delay: 0.25 },
    { effect: "exit", target: "object:0", start: "auto", duration: 1.4, delay: 0.3 },
    { effect: "fade", target: "object:2", start: "manual", duration: 0.8, delay: 1.2 },
    { effect: "rise", target: "title", start: "manual", duration: 0.5, delay: 0 },
    { effect: "drift", target: "both", start: "manual", duration: 2, delay: 0.4 },
  ];
  const animatedParts = window.AdigunPresentation.createParts([{ title: "Sequence", lines: ["Details"], objects: grouped, animations }]);
  const animated = new dom.window.DOMParser().parseFromString(window.fflate.strFromU8(animatedParts["ppt/slides/slide1.xml"]), "application/xml");
  const ids = [...animated.getElementsByTagNameNS("*", "cTn")].map((part) => part.getAttribute("id"));
  assert.equal(ids.length, new Set(ids).size);
  assert.deepEqual([...animated.getElementsByTagNameNS("*", "animEffect")].map((node) => [
    node.getAttribute("transition"), node.getElementsByTagNameNS("*", "spTgt")[0].getAttribute("spid"),
  ]), [["in", "2"], ["in", "3"], ["out", "4"], ["in", "6"]]);
  const [rise] = animated.getElementsByTagNameNS("*", "anim");
  assert.equal(rise.getElementsByTagNameNS("*", "spTgt")[0].getAttribute("spid"), "2");
  assert.equal(rise.parentElement.parentElement.getAttribute("presetSubtype"), "4");
  assert.deepEqual([...rise.getElementsByTagNameNS("*", "strVal")].map((node) => node.getAttribute("val")),
    ["1+#ppt_h/2", "#ppt_y"]);
  const [pulse] = animated.getElementsByTagNameNS("*", "animScale");
  const [pulseTime] = pulse.getElementsByTagNameNS("*", "cTn");
  const [scaleBy] = pulse.getElementsByTagNameNS("*", "by");
  assert.equal(pulse.parentElement.parentElement.getAttribute("presetClass"), "emph");
  assert.equal(pulseTime.getAttribute("dur"), "700");
  assert.equal(pulseTime.getAttribute("autoRev"), "1");
  assert.deepEqual([scaleBy.getAttribute("x"), scaleBy.getAttribute("y")], ["104000", "104000"]);
  const paths = [...animated.getElementsByTagNameNS("*", "animMotion")];
  assert.deepEqual(paths.map((path) => path.getAttribute("path")), ["M 0 0 L 0.025 0 L 0 0 E", "M 0 0 L 0.025 0 L 0 0 E"]);
  assert.deepEqual(paths.map((path) => path.getElementsByTagNameNS("*", "spTgt")[0].getAttribute("spid")), ["2", "3"]);
  const [animatedSlide] = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(animatedParts), dom.window.DOMParser);
  assert.deepEqual(JSON.parse(JSON.stringify(animatedSlide.animations)), [
    animations[0], animations[1], { ...animations[2], target: "object:1" }, animations[3], animations[4], animations[5],
  ]);
  const slidePart = "ppt/slides/slide1.xml";
  const malformedTiming = window.fflate.strFromU8(animatedParts[slidePart]).replace('delay="1200"', 'delay="invalid"');
  const [recoveredSlide] = window.AdigunPresentation.importTextSlides(window.fflate.zipSync({
    ...animatedParts, [slidePart]: window.fflate.strToU8(malformedTiming),
  }), dom.window.DOMParser);
  assert.equal(recoveredSlide.animations[3].delay, 0);
  assert.equal(recoveredSlide.animations[5].delay, animations[5].delay);
  const tableCells = [["Product", "Units"], ["B & C", "3"], ["D", ""]];
  const tableParts = window.AdigunPresentation.createParts([{ title: "Table", lines: [], objects: [
    { kind: "table", width: 48, height: 30, cells: tableCells },
  ] }]);
  const tableXml = window.fflate.strFromU8(tableParts["ppt/slides/slide1.xml"]);
  assert.match(tableXml, /<p:graphicFrame>.*<a:tbl><a:tblPr\/><a:tblGrid>/);
  const [tableSlide] = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(tableParts), dom.window.DOMParser);
  assert.deepEqual(JSON.parse(JSON.stringify(tableSlide.objects[0].cells)), tableCells);
  assert.equal(tableSlide.objects[0].fill, "D9D1FC");
  const chartCells = [["North & West", "12"], ["South", "-4"], ["East", ""]];
  const chartParts = window.AdigunPresentation.createParts([{ title: "Chart", lines: [], objects: [
    { kind: "chart", x: 10, y: 30, width: 65, height: 50, cells: chartCells },
  ] }], "standard");
  const chart = window.fflate.strFromU8(chartParts["ppt/charts/slide1-chart1.xml"]);
  assert.match(chart, /<c:barDir val="col"\/>/);
  assert.match(chart, /<c:externalData r:id="rId1">/);
  assert.ok(chartParts["ppt/embeddings/slide1-chart1.xlsx"]);
  const [chartSlide] = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(chartParts), dom.window.DOMParser);
  const { x, y, width, height } = chartSlide.objects[0];
  assert.deepEqual([x, y, width, height], [10, 30, 65, 50]);
  assert.deepEqual(JSON.parse(JSON.stringify(chartSlide.objects[0].cells)), chartCells);
} finally {
  dom.window.close();
}
console.log("Presentation package preserves slide order and text, including blank slides.");

const layout = new JSDOM(fs.readFileSync(new URL("../slides.html", import.meta.url), "utf8"), {
  url: "https://example.test/", runScripts: "outside-only",
});
try {
  const browser = layout.window;
  browser.matchMedia = () => ({ matches: false, addEventListener() {} });
  browser.HTMLElement.prototype.setPointerCapture = () => {};
  browser.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  browser.HTMLDialogElement.prototype.close = function () { this.open = false; };
  let played = 0;
  browser.HTMLElement.prototype.getAnimations = () => [];
  browser.HTMLElement.prototype.animate = () => { played++; return { cancel() {} }; };
  browser.localStorage.setItem("adigun-slide-thumbnails", '{"width":240,"collapsed":true}');
  for (const file of ["presentation-package.js", "slides.js"]) {
    browser.eval(fs.readFileSync(new URL("../" + file, import.meta.url), "utf8"));
  }
  const query = (selector) => browser.document.querySelector(selector);
  const layoutPicker = query("#slide-layout-picker");
  layoutPicker.value = "centered";
  layoutPicker.dispatchEvent(new browser.Event("change"));
  assert.ok(query("#slide-list .slide-thumbnail").classList.contains("slide-centered-title"));
  const slideBackground = query("#slide-background");
  slideBackground.value = "#254770";
  slideBackground.dispatchEvent(new browser.Event("change"));
  assert.equal(query("#slide-list .slide-thumbnail").style.getPropertyValue("--slide-background").toLowerCase(), "#254770");
  query("#slide-undo").click();
  query("#slide-undo").click();
  assert.equal(query("#slide-list").hidden, true);
  assert.equal(query("#slide-layout").style.getPropertyValue("--slide-thumbnail-width"), "240px");
  query("#slide-thumbnails-toggle").click();
  const slidePicker = query("#slide-file");
  const beforeLegacyImport = browser.localStorage.getItem("adigun-slides-v1");
  Object.defineProperty(slidePicker, "files", { value: [new browser.File([], "Presentation.PPT")] });
  slidePicker.dispatchEvent(new browser.Event("change"));
  assert.match(query("#slides-save").textContent, /legacy PowerPoint presentation as PPTX/);
  assert.equal(browser.localStorage.getItem("adigun-slides-v1"), beforeLegacyImport);
  for (const [id, attribute] of [["slide-grid", "data-grid"], ["slide-guides", "data-guides"], ["slide-snap-grid", "data-snap-grid"]]) {
    const button = query("#" + id);
    button.click();
    assert.equal(button.getAttribute("aria-pressed"), "true");
    assert.ok(query("#slide-edit-paper").hasAttribute(attribute));
  }

  query("[data-slide-object=rectangle]").click();
  const layer = query("#slide-object-layer");
  layer.getBoundingClientRect = () => ({ width: 1000, height: 600 });
  const drag = (altKey) => {
    const target = layer.querySelector(".slide-object");
    for (const [type, clientX, clientY] of [["pointerdown", 0, 0], ["pointermove", 63, 39], ["pointerup", 63, 39]]) {
      target.dispatchEvent(new browser.MouseEvent(type, { clientX, clientY, altKey }));
    }
    return JSON.parse(browser.localStorage.getItem("adigun-slides-v1")).slides[0].objects[0];
  };
  const snapped = drag(false);
  assert.equal(snapped.x % 5, 0);
  assert.equal(snapped.y % 5, 0);
  assert.notEqual(drag(true).x % 5, 0);
  query("#slide-object-layer .slide-object").click();
  assert.equal(query("#slide-object-alignment").hidden, false);
  assert.equal(query('[data-align-objects="distribute-x"]').hidden, true);
  query('[data-align-objects="center"]').click();
  query('[data-align-objects="middle"]').click();
  const centeredObject = JSON.parse(browser.localStorage.getItem("adigun-slides-v1")).slides[0].objects[0];
  assert.equal(centeredObject.x + centeredObject.width / 2, 50);
  assert.equal(centeredObject.y + centeredObject.height / 2, 50);
  const centeredParts = window.AdigunPresentation.createParts([
    { title: "Centered object", lines: [], objects: [centeredObject] },
  ]);
  const [reopenedCentered] = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(centeredParts), browser.DOMParser);
  const reopenedObject = reopenedCentered.objects[0];
  assert.equal(reopenedObject.x + reopenedObject.width / 2, 50);
  assert.equal(reopenedObject.y + reopenedObject.height / 2, 50);
  query("#slide-undo").click();
  query("#slide-undo").click();
  query("#slide-object-layer .slide-object").click();
  const printObjectForm = query("#slide-object-form");
  printObjectForm.elements.text.value = "Reference link";
  printObjectForm.elements.link.value = "https://example.com/reference";
  printObjectForm.elements.textSize.value = "22";
  printObjectForm.dispatchEvent(new browser.Event("submit", { cancelable: true }));
  assert.equal(query("#slide-list .slide-thumbnail .slide-object").textContent, "Reference link");
  assert.equal(query("#slide-list .slide-thumbnail a"), null);
  query("#slide-add").click();
  const thumbnailsToggle = query("#slide-thumbnails-toggle");
  const thumbnailWidth = query("#slide-thumbnail-width");
  thumbnailWidth.value = "280";
  thumbnailWidth.dispatchEvent(new browser.Event("input"));
  thumbnailWidth.dispatchEvent(new browser.Event("change"));
  assert.equal(query("#slide-layout").style.getPropertyValue("--slide-thumbnail-width"), "280px");
  thumbnailsToggle.click();
  assert.deepEqual(JSON.parse(browser.localStorage.getItem("adigun-slide-thumbnails")), { width: 280, collapsed: true });
  assert.equal(thumbnailsToggle.getAttribute("aria-expanded"), "false");
  assert.equal(query("#slide-list").hidden, true);
  query("#slide-sorter-toggle").click();
  assert.equal(query("#slide-list").hidden, false);
  assert.ok(query("#slide-work-area").hidden);
  assert.equal(browser.document.querySelectorAll("#slide-list li").length, 2);
  assert.ok(query("#slide-list .slide-thumbnail .slide-object"));
  const moveThumbnail = (key) => browser.document.activeElement.dispatchEvent(
    new browser.KeyboardEvent("keydown", { key, altKey: true, bubbles: true, cancelable: true }),
  );
  assert.equal(browser.document.activeElement, query("#slide-list li:nth-child(2) button"));
  moveThumbnail("ArrowUp");
  const reordered = JSON.parse(browser.localStorage.getItem("adigun-slides-v1"));
  assert.equal(reordered.active, 0);
  assert.equal(reordered.slides[1].objects.length, 1);
  assert.equal(browser.document.activeElement, query("#slide-list li:first-child button"));
  assert.match(query("#slides-save").textContent, /Slide moved to position 1/);
  moveThumbnail("ArrowUp");
  assert.deepEqual(JSON.parse(browser.localStorage.getItem("adigun-slides-v1")), reordered);
  query("#slide-undo").click();
  const restored = JSON.parse(browser.localStorage.getItem("adigun-slides-v1"));
  assert.equal(restored.active, 1);
  assert.equal(restored.slides[0].objects.length, 1);
  assert.equal(browser.document.activeElement, query("#slide-list li:nth-child(2) button"));
  query("#slide-redo").click();
  const reapplied = JSON.parse(browser.localStorage.getItem("adigun-slides-v1"));
  assert.equal(reapplied.active, 0);
  assert.equal(browser.document.activeElement, query("#slide-list li:first-child button"));
  assert.deepEqual(reapplied.slides.map(slide => slide.objects ?? []), reordered.slides.map(slide => slide.objects ?? []));
  query("#slide-sorter-edit").click();
  assert.equal(query("#slide-list").hidden, true);
  thumbnailsToggle.click();
  assert.equal(query("#slide-list").hidden, false);
  assert.equal(query("#slide-work-area").hidden, false);
  assert.equal(browser.document.activeElement.id, "slide-title");

  const title = query("#slide-title");
  title.value = "Animated title";
  title.dispatchEvent(new browser.Event("input"));
  browser.print = () => browser.dispatchEvent(new browser.Event("beforeprint"));
  query("#slide-print-current").click();
  assert.deepEqual([...browser.document.querySelectorAll("#slide-print-layout section h2")].map(node => node.textContent), ["Animated title"]);
  query("#slide-print-deck").click();
  assert.equal(browser.document.querySelectorAll("#slide-print-layout section").length, 2);
  const printableLink = query("#slide-print-layout a.slide-object");
  assert.equal(printableLink?.href, "https://example.com/reference");
  assert.equal(printableLink.textContent, "Reference link");
  assert.equal(printableLink.style.fontSize, "22pt");
  const notesPrint = query("#slide-print-notes");
  assert.equal(notesPrint.disabled, true);
  const notesField = query("#slide-notes");
  notesField.value = "Review the timeline.\nInvite questions.";
  notesField.dispatchEvent(new browser.Event("input"));
  assert.equal(notesPrint.disabled, false);
  notesPrint.click();
  assert.equal(query(".slide-print-notes h2").textContent, "Slide 1: Animated title");
  assert.equal(query(".slide-print-notes p").textContent, notesField.value);
  assert.equal(query("#slide-print-layout .slides-paper"), null);
  query("#slide-hide").click();
  assert.equal(notesPrint.disabled, true);
  query("#slide-hide").click();
  assert.equal(notesPrint.disabled, false);
  query("#slide-print-deck").click();
  assert.equal(query(".slide-print-notes"), null);
  assert.equal(browser.document.querySelectorAll("#slide-print-layout .slides-paper").length, 2);
  notesField.value = "";
  notesField.dispatchEvent(new browser.Event("input"));
  query("#slide-animate").click();
  assert.equal(query("#slide-animation-empty").hidden, false);
  query("#slide-animation-add").click();
  const form = query("#slide-animation-dialog form");
  form.elements.effect.value = "fade";
  form.elements.target.value = "title";
  form.elements.start.value = "manual";
  form.dispatchEvent(new browser.Event("submit", { cancelable: true }));
  assert.equal(query("#slide-animation-empty").hidden, true);
  assert.match(query("#slide-animation-list li").textContent, /^Manual 1 · Fade in · Title/);
  const body = query("#slide-content");
  body.value = "Animated body";
  body.dispatchEvent(new browser.Event("input"));
  query("#slide-animation-add").click();
  form.elements.effect.value = "rise";
  form.elements.target.value = "content";
  form.elements.start.value = "auto";
  form.dispatchEvent(new browser.Event("submit", { cancelable: true }));
  query("#slide-present-start").click();
  const paper = query("#slide-show .slides-paper");
  const space = (repeat = false) => paper.dispatchEvent(new browser.KeyboardEvent("keydown", { key: " ", repeat, bubbles: true, cancelable: true }));
  space();
  assert.equal(played, 2);
  query("#present-play").click();
  assert.equal(played, 4, "Replay restarts automatic and manual effects");
  assert.equal(query("#present-count").textContent, "1 / 2");
  space(true);
  assert.equal(query("#present-count").textContent, "1 / 2");
  space();
  assert.equal(query("#present-count").textContent, "2 / 2");
  paper.dispatchEvent(new browser.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
  const play = query("#present-play");
  play.focus();
  assert.equal(browser.document.activeElement, play);
  play.dispatchEvent(new browser.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  assert.equal(play.hidden, true);
  assert.equal(browser.document.activeElement, paper);
  query("#present-close").click();
  query("#slide-hide").click();
  query("#slide-list li:nth-child(2) button").click();
  query("#slide-hide").click();
  assert.equal(query("#slide-present-start").disabled, true);
  assert.match(query("#slide-status-index").textContent, /Show a slide to start the slideshow/);
  query("#slide-hide").click();
  assert.equal(query("#slide-present-start").disabled, false);
  query("#slide-object-layer .slide-object").click();
  query("#slide-animation-add").click();
  form.elements.effect.value = "pulse";
  form.elements.target.value = "object:0";
  form.dispatchEvent(new browser.Event("submit", { cancelable: true }));
  query("#slide-object-duplicate").click();
  const duplicated = JSON.parse(browser.localStorage.getItem("adigun-slides-v1")).slides[1];
  assert.equal(duplicated.objects.length, 2);
  assert.deepEqual(duplicated.animations.map(({ target, effect }) => [target, effect]),
    [["object:0", "pulse"], ["object:1", "pulse"]]);
  const pair = query("#slide-object-layer").querySelectorAll(".slide-object");
  pair[0].click();
  pair[1].dispatchEvent(new browser.MouseEvent("click", { shiftKey: true }));
  assert.equal(query("#slide-align-to-canvas-option").hidden, false);
  query("#slide-align-to-canvas").checked = true;
  query('[data-align-objects="center"]').click();
  const centeredPair = JSON.parse(browser.localStorage.getItem("adigun-slides-v1")).slides[1].objects;
  assert.deepEqual(centeredPair.map(object => object.x + object.width / 2), [50, 50]);
  query("#slide-object-layer .slide-object").click();
  query("#slide-object-duplicate").click();
  const triple = layer.querySelectorAll(".slide-object");
  triple[0].click();
  triple[1].dispatchEvent(new browser.MouseEvent("click", { shiftKey: true }));
  triple[2].dispatchEvent(new browser.MouseEvent("click", { shiftKey: true }));
  query("#slide-align-to-canvas").checked = true;
  query('[data-align-objects="distribute-x"]').click();
  const distributed = JSON.parse(browser.localStorage.getItem("adigun-slides-v1")).slides[1];
  const distributionParts = window.AdigunPresentation.createParts([{ ...distributed, lines: distributed.content.split("\n") }]);
  const [reopenedDistribution] = window.AdigunPresentation.importTextSlides(
    window.fflate.zipSync(distributionParts), browser.DOMParser,
  );
  const [left, middle, right] = reopenedDistribution.objects.sort((a, b) => a.x - b.x);
  assert.equal(left.x, 0);
  assert.equal(right.x + right.width, 100);
  assert.ok(Math.abs((middle.x - left.x - left.width) - (right.x - middle.x - middle.width)) < 0.11);
  query("#slide-undo").click();
  query("#slide-undo").click();
  query("#slide-object-layer .slide-object").click();
  for (let count = 2; count < 16; count++) query("#slide-object-duplicate").click();
  query("#slide-object-duplicate").click();
  const full = JSON.parse(browser.localStorage.getItem("adigun-slides-v1")).slides[1];
  assert.equal(full.animations.length, 16);
  assert.equal(full.objects.length, 16, "duplication must not silently drop an object's animation");
  assert.match(query("#slides-save").textContent, /up to 16 animation effects/);
  query("#slide-transition").click();
  const transitionForm = query("#slide-transition-dialog form");
  transitionForm.elements.effect.value = "fade";
  const beforeTransition = browser.localStorage.getItem("adigun-slides-v1");
  transitionForm.elements.targets.value = "1, 999";
  transitionForm.dispatchEvent(new browser.Event("submit", { cancelable: true }));
  assert.equal(browser.localStorage.getItem("adigun-slides-v1"), beforeTransition);
  transitionForm.elements.targets.value = "1–1, 1";
  transitionForm.elements.targets.dispatchEvent(new browser.Event("input"));
  transitionForm.dispatchEvent(new browser.Event("submit", { cancelable: true }));
  const transitioned = JSON.parse(browser.localStorage.getItem("adigun-slides-v1"));
  assert.equal(transitioned.slides[0].transition.effect, "fade");
  assert.deepEqual(transitioned.slides[1].transition, JSON.parse(beforeTransition).slides[1].transition);
  const transitionParts = window.AdigunPresentation.createParts(
    transitioned.slides.map(slide => ({ ...slide, lines: slide.content.split("\n") })), transitioned.size,
  );
  const reopenedTransitions = window.AdigunPresentation.importTextSlides(
    window.fflate.zipSync(transitionParts), browser.DOMParser,
  );
  assert.equal(reopenedTransitions[0].transition.effect, "fade");
  assert.equal(reopenedTransitions[1].transition, undefined);
  query("#slide-undo").click();
  assert.equal(browser.localStorage.getItem("adigun-slides-v1"), beforeTransition);
  query("#slide-redo").click();
  assert.deepEqual(JSON.parse(browser.localStorage.getItem("adigun-slides-v1")), transitioned);
  let imageMarkup;
  let imageDownload;
  browser.Image = class {
    naturalWidth = 1;
    naturalHeight = 1;
    async decode() {
      if (this.src.startsWith("data:image/svg+xml")) imageMarkup = decodeURIComponent(this.src.split(",")[1]);
    }
  };
  let backgroundAlpha = 255;
  browser.HTMLCanvasElement.prototype.getContext = () => ({
    drawImage() {},
    getImageData: () => ({ data: [0, 0, 0, backgroundAlpha] }),
  });
  browser.HTMLCanvasElement.prototype.toBlob = function (callback, mime) {
    assert.equal(mime, "image/png");
    assert.equal(this.width, 1600);
    assert.equal(this.height, 900);
    callback(new browser.Blob([], { type: mime }));
  };
  browser.URL.createObjectURL = () => "blob:https://example.test/slide";
  browser.URL.revokeObjectURL = () => {};
  browser.HTMLAnchorElement.prototype.click = function () { imageDownload = this.download; };
  query("[data-slide-object=chart]").click();
  assert.ok(query("#slide-object-layer .slide-chart-baseline"));
  const category = "Unique chart search target";
  query('#slide-object-form input[aria-label="Category 1"]').value = category;
  query("#slide-object-form").dispatchEvent(new browser.Event("submit", { cancelable: true }));
  query("#slide-find").click();
  const findSlideQuery = query("#slide-find-dialog input");
  findSlideQuery.value = category;
  findSlideQuery.dispatchEvent(new browser.Event("input"));
  assert.equal(query("#slide-find-dialog li mark").textContent, category);
  query("#slide-find-dialog li button").click();
  assert.equal(query("#slide-find-dialog").open, false);
  assert.equal(query("#slide-object-layer .slide-object-chart").getAttribute("aria-pressed"), "true");
  const categoryField = query('#slide-object-form input[aria-label="Category 1"]');
  assert.equal(browser.document.activeElement, categoryField);
  assert.equal(categoryField.value.slice(categoryField.selectionStart, categoryField.selectionEnd), category);
  categoryField.value = "Updated category after search";
  query("#slide-object-form").dispatchEvent(new browser.Event("submit", { cancelable: true }));
  const updatedDeck = JSON.parse(browser.localStorage.getItem("adigun-slides-v1"));
  const updatedParts = window.AdigunPresentation.createParts(
    updatedDeck.slides.map(slide => ({ ...slide, lines: slide.content.split("\n") })), updatedDeck.size,
  );
  const reopenedDeck = window.AdigunPresentation.importTextSlides(window.fflate.zipSync(updatedParts), browser.DOMParser);
  const reopenedChart = reopenedDeck[updatedDeck.active].objects.find(object => object.kind === "chart");
  assert.equal(reopenedChart.cells[0][0], "Updated category after search");
  const speakerNotes = query("#slide-notes");
  speakerNotes.value = "Discuss Q4 (draft) tomorrow.";
  speakerNotes.dispatchEvent(new browser.Event("input"));
  query("#slide-notes-panel").open = false;
  const findShortcut = new browser.KeyboardEvent("keydown", { key: "f", ctrlKey: true, bubbles: true, cancelable: true });
  query("#slide-title").dispatchEvent(findShortcut);
  assert.equal(findShortcut.defaultPrevented, true);
  assert.equal(query("#slide-find-dialog").open, true);
  findSlideQuery.value = "q4 (draft)";
  findSlideQuery.dispatchEvent(new browser.Event("input"));
  query("#slide-find-dialog li button").click();
  assert.equal(query("#slide-notes-panel").open, true);
  assert.equal(browser.document.activeElement, speakerNotes);
  assert.equal(speakerNotes.value.slice(speakerNotes.selectionStart, speakerNotes.selectionEnd), "Q4 (draft)");
  const filePicker = query("#slide-image-file");
  const pixelPng = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jFfsAAAAASUVORK5CYII=";
  const pixelBytes = Uint8Array.from(Buffer.from(pixelPng, "base64"));
  Object.defineProperty(filePicker, "files", {
    value: [new browser.File([pixelBytes], "pixel.png", { type: "image/png" })],
  });
  filePicker.dispatchEvent(new browser.Event("change"));
  for (let attempt = 0; !query("#slide-object-layer img") && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.ok(query("#slide-object-layer img"));
  let finishPictureDecode;
  browser.HTMLImageElement.prototype.decode = () => new Promise(resolve => { finishPictureDecode = resolve; });
  query("#slide-export-image").click();
  assert.equal(typeof finishPictureDecode, "function");
  assert.equal(imageMarkup, undefined);
  assert.equal(imageDownload, undefined);
  finishPictureDecode();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(imageDownload, "Untitled presentation-slide-2.png");
  assert.match(imageMarkup, /<foreignObject/);
  assert.match(imageMarkup, /slide-chart-baseline/);
  assert.ok(imageMarkup.includes("data:image/png;base64," + pixelPng));
  assert.equal(query(".slide-image-export"), null);
  backgroundAlpha = 0;
  imageDownload = undefined;
  query("#slide-export-image").click();
  finishPictureDecode();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(imageDownload, undefined);
  assert.equal(query(".slide-image-export"), null);
  assert.equal(query("#slide-export-image").disabled, false);
  assert.match(query("#slides-save").textContent, /could not be downloaded as a PNG/);
} finally {
  layout.window.close();
}
console.log("Slides layout controls, drag snapping and Alt override passed.");
