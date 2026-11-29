(() => {
  function xmlText(value) {
    return Array.from(String(value || "")).filter((character) => {
      const code = character.codePointAt(0);
      return code === 9 || code === 10 || code === 13 || code >= 32;
    }).join("").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  const themes = Object.freeze({ paper: Object.freeze({ background: "FFFFFF", text: "182035" }), violet: Object.freeze({ background: "EEE7FC", text: "30204B" }), midnight: Object.freeze({ background: "17213A", text: "F3F5F9" }) });
  function normalizeSlideBackground(value) {
    return typeof value === "string" && /^#?[0-9a-f]{6}$/i.test(value) ? value.replace(/^#/, "").toUpperCase() : "";
  }
  function slidePalette(theme, color) {
    const background = normalizeSlideBackground(color);
    if (!background) return Object.hasOwn(themes, theme) ? themes[theme] : themes.paper;
    const [r, g, b] = background.match(/../g).map((channel) => {
      const value = parseInt(channel, 16) / 255;
      return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    });
    return { background, text: .2126 * r + .7152 * g + .0722 * b > .179 ? "000000" : "FFFFFF" };
  }
  const transitionFrames = {
    fade: [{ opacity: 0 }, { opacity: 1 }],
    push: [{ transform: "translateX(14%)", opacity: 0.45 }, { transform: "translateX(0)", opacity: 1 }],
    pushRight: [{ transform: "translateX(-14%)", opacity: 0.45 }, { transform: "translateX(0)", opacity: 1 }],
    pushUp: [{ transform: "translateY(14%)", opacity: 0.45 }, { transform: "translateY(0)", opacity: 1 }],
    pushDown: [{ transform: "translateY(-14%)", opacity: 0.45 }, { transform: "translateY(0)", opacity: 1 }],
    wipeLeft: [{ clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0)" }],
    wipeRight: [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }],
    wipeUp: [{ clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0)" }],
    wipeDown: [{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }],
  };
  const wipeEffects = { l: "wipeLeft", r: "wipeRight", u: "wipeUp", d: "wipeDown" };
  const pushEffects = { l: "push", r: "pushRight", u: "pushUp", d: "pushDown" };
  const powerpoint2010 = "http://schemas.microsoft.com/office/powerpoint/2010/main";
  const markupCompatibility = "http://schemas.openxmlformats.org/markup-compatibility/2006";
  const slideWidth = 12192000;
  const slideHeight = 6858000;
  const slideSizes = { wide: { width: slideWidth, height: slideHeight, type: "screen16x9" }, standard: { width: 9144000, height: slideHeight, type: "screen4x3" } };
  const paragraphAlignments = { left: "l", center: "ctr", right: "r" };
  const normalizeBodySize = value => Number.isInteger(value) && value >= 8 && value <= 72 ? value : undefined;
  const normalizeBodyFont = value => ["Arial", "Calibri", "Georgia", "Times New Roman", "Verdana"].includes(value) ? value : undefined;
  function getSlideDimensions(size) {
    if (Object.hasOwn(slideSizes, size)) return slideSizes[size];
    const match = typeof size === "string" && /^(\d{6,8})x(\d{6,8})$/.exec(size);
    if (match) {
      const [width, height] = match.slice(1).map(Number);
      if ([width, height].every(value => value >= 914400 && value <= 51206400)) return { width, height, type: "custom" };
    }
    return slideSizes.wide;
  }
  const objectKinds = ["text", "rectangle", "ellipse", "image", "table", "chart"];
  const tableLimit = 8;
  const tableCellLimit = 200;
  const tableUri = "http://schemas.openxmlformats.org/drawingml/2006/table";
  const chartUri = "http://schemas.openxmlformats.org/drawingml/2006/chart";
  const officeRelationships = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const packageRelationships = "http://schemas.openxmlformats.org/package/2006/relationships";
  const imagePattern = /^data:image\/(png|jpeg);base64,([a-z0-9+/]+={0,2})$/i;
  const imageLimit = 550 * 1024;
  function imageData(source) {
    if (typeof source !== "string" || source.length > Math.ceil(imageLimit * 4 / 3) + 32) return null;
    const match = imagePattern.exec(source);
    if (!match) return null;
    try {
      const bytes = Uint8Array.from(atob(match[2]), (character) => character.charCodeAt(0));
      const png = match[1].toLowerCase() === "png";
      const valid = png ? [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => byte === bytes[index]) :
        bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
      return valid && bytes.length <= imageLimit ? { bytes, extension: png ? "png" : "jpg" } : null;
    } catch { return null; }
  }

  function objectDimension(value, minimum, maximum, fallback) {
    return Number.isFinite(value) ? Math.min(maximum, Math.max(minimum, Math.round(value * 10) / 10)) : fallback;
  }
  function normalizeObjectLink(value) {
    if (typeof value !== "string" || value.length > 2048 || !/^https?:\/\//i.test(value.trim())) return "";
    try {
      const url = new URL(value);
      return url.username || url.password || url.href.length > 2048 ? "" : url.href;
    } catch { return ""; }
  }

  function normalizeTableCells(value) {
    const rows = Array.isArray(value) && value.length ? value.slice(0, tableLimit) : [["", ""], ["", ""]];
    const columns = Math.max(1, ...rows.map((row) => Array.isArray(row) ? Math.min(row.length, tableLimit) : 0));
    return rows.map((row) => Array.from({ length: columns }, (_, index) =>
      typeof row?.[index] === "string" ? row[index].slice(0, tableCellLimit) : ""));
  }
  function normalizeChartCells(value) {
    const rows = Array.isArray(value) && value.length ? value.slice(0, tableLimit) : [["A", "4"], ["B", "7"], ["C", "5"]];
    return rows.map((row) => {
      const label = typeof row?.[0] === "string" ? row[0].slice(0, 60) : "";
      const input = String(row?.[1] ?? "").trim();
      return [label, input && Number.isFinite(Number(input)) ? String(Number(input)) : ""];
    });
  }

  function normalizeObjects(value) {
    if (!Array.isArray(value)) return [];
    return value.filter((object) => objectKinds.includes(object?.kind) &&
      (object.kind !== "image" || typeof object.src === "string" && imagePattern.test(object.src) && object.src.length <= Math.ceil(imageLimit * 4 / 3) + 32)).slice(0, 25).map((object) => {
      const width = objectDimension(object.width, 8, 100, 28);
      const height = objectDimension(object.height, 8, 100, 18);
      const normalized = {
        kind: object.kind,
        x: objectDimension(object.x, 0, 100 - width, Math.min(12, 100 - width)),
        y: objectDimension(object.y, 0, 100 - height, Math.min(65, 100 - height)),
        width,
        height,
        rotation: ["table", "chart"].includes(object.kind) ? 0 : objectDimension(object.rotation, -180, 180, 0),
        text: typeof object.text === "string" ? object.text.slice(0, 500) : "",
        fill: object.kind !== "text" && /^[a-f0-9]{6}$/i.test(object.fill ?? "") ? object.fill.toUpperCase() : "D9D1FC",
      };
      if (object.kind === "image") normalized.src = object.src;
      if (object.kind === "table") normalized.cells = normalizeTableCells(object.cells);
      if (object.kind === "chart") normalized.cells = normalizeChartCells(object.cells);
      const textSize = normalizeBodySize(object.textSize);
      const textFont = normalizeBodyFont(object.textFont);
      if (["text", "rectangle", "ellipse"].includes(object.kind)) {
        if (textSize) normalized.textSize = textSize;
        if (textFont) normalized.textFont = textFont;
        const textColor = normalizeSlideBackground(object.textColor);
        if (textColor) normalized.textColor = textColor;
        if (object.textBold === true) normalized.textBold = true;
        if (object.textItalic === true) normalized.textItalic = true;
        if (["left", "right"].includes(object.textAlign)) normalized.textAlign = object.textAlign;
      }
      const link = normalizeObjectLink(object.link);
      if (link) normalized.link = link;
      if (!["table", "chart"].includes(object.kind) && Number.isInteger(object.group) && object.group >= 1 && object.group <= 25) normalized.group = object.group;
      return normalized;
    });
  }
  function groupXml(members, id, { width: slideWidth, height: slideHeight }) {
    const left = Math.min(...members.map(({ object }) => object.x));
    const top = Math.min(...members.map(({ object }) => object.y));
    const right = Math.max(...members.map(({ object }) => object.x + object.width));
    const bottom = Math.max(...members.map(({ object }) => object.y + object.height));
    const origin = `x="${Math.round(slideWidth * left / 100)}" y="${Math.round(slideHeight * top / 100)}"`;
    const extent = `cx="${Math.round(slideWidth * (right - left) / 100)}" cy="${Math.round(slideHeight * (bottom - top) / 100)}"`;
    return `<p:grpSp><p:nvGrpSpPr><p:cNvPr id="${id}" name="Adigun group"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off ${origin}/><a:ext ${extent}/><a:chOff ${origin}/><a:chExt ${extent}/></a:xfrm></p:grpSpPr>
      ${members.map(({ markup }) => markup).join("")}</p:grpSp>`;
  }
  function objectTransform(object, { width: slideWidth, height: slideHeight }) {
    const unitX = (value) => Math.round(slideWidth * value / 100);
    const unitY = (value) => Math.round(slideHeight * value / 100);
    return `<a:xfrm rot="${Math.round(object.rotation * 60000)}"><a:off x="${unitX(object.x)}" y="${unitY(object.y)}"/><a:ext cx="${unitX(object.width)}" cy="${unitY(object.height)}"/></a:xfrm>`;
  }
  function objectXml(object, index, palette, link, size) {
    const kind = object.kind === "ellipse" ? "ellipse" : "rect";
    const fill = object.kind === "text" ? "<a:noFill/>" : `<a:solidFill><a:srgbClr val="${object.fill}"/></a:solidFill>`;
    const textColor = object.textColor || (object.kind === "text" ? palette.text : themes.paper.text);
    const font = object.textFont ? `<a:latin typeface="${object.textFont}"/>` : "";
    const emphasis = (object.textBold ? ' b="1"' : "") + (object.textItalic ? ' i="1"' : "");
    const alignment = paragraphAlignments[object.textAlign] ?? "ctr";
    const text = object.text.split(/\r?\n/).map((line) =>
      `<a:p><a:pPr algn="${alignment}"/><a:r><a:rPr sz="${(object.textSize ?? 14) * 100}"${emphasis}><a:solidFill><a:srgbClr val="${textColor}"/></a:solidFill>${font}</a:rPr><a:t xml:space="preserve">${xmlText(line)}</a:t></a:r></a:p>`).join("");
    return `<p:sp><p:nvSpPr><p:cNvPr id="${index + 4}" name="Adigun ${object.kind} ${index + 1}">${link}</p:cNvPr><p:cNvSpPr${object.kind === "text" ? ' txBox="1"' : ""}/><p:nvPr/></p:nvSpPr>
      <p:spPr>${objectTransform(object, size)}
      <a:prstGeom prst="${kind}"><a:avLst/></a:prstGeom>${fill}<a:ln><a:noFill/></a:ln></p:spPr>
      <p:txBody><a:bodyPr anchor="ctr" wrap="square"/><a:lstStyle/>${text}</p:txBody></p:sp>`;
  }

  function imageXml(object, index, relationshipId, link, size) {
    const description = xmlText(object.text).replace(/"/g, "&quot;");
    return `<p:pic><p:nvPicPr><p:cNvPr id="${index + 4}" name="Adigun image ${index + 1}" descr="${description}">${link}</p:cNvPr><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${relationshipId}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${objectTransform(object, size)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
  }

  function tableXml(object, index, link, size) {
    const { width: slideWidth, height: slideHeight } = size;
    const width = Math.round(slideWidth * object.width / 100);
    const height = Math.round(slideHeight * object.height / 100);
    const grid = (count, size) => Array.from({ length: count }, (_, position) =>
      Math.round((position + 1) * size / count) - Math.round(position * size / count));
    const columns = grid(object.cells[0].length, width).map((size) => `<a:gridCol w="${size}"/>`).join("");
    const heights = grid(object.cells.length, height);
    const borders = ["L", "R", "T", "B"].map((side) =>
      `<a:ln${side} w="12700"><a:solidFill><a:srgbClr val="B7C0D1"/></a:solidFill></a:ln${side}>`).join("");
    const rows = object.cells.map((row, rowIndex) => {
      const fill = rowIndex === 0 ? object.fill : "FFFFFF";
      const cells = row.map((value) => {
        const paragraphs = value.split(/\r?\n/).map((line) =>
          `<a:p><a:r><a:rPr sz="1200"/><a:t xml:space="preserve">${xmlText(line)}</a:t></a:r></a:p>`).join("");
        return `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/>${paragraphs}</a:txBody><a:tcPr>${borders}<a:solidFill><a:srgbClr val="${fill}"/></a:solidFill></a:tcPr></a:tc>`;
      }).join("");
      return `<a:tr h="${heights[rowIndex]}">${cells}</a:tr>`;
    }).join("");
    return graphicFrameXml(object, index, link, tableUri, `<a:tbl><a:tblPr/><a:tblGrid>${columns}</a:tblGrid>${rows}</a:tbl>`, size);
  }

  function graphicFrameXml(object, index, link, uri, contents, { width: slideWidth, height: slideHeight }) {
    return `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${index + 4}" name="Adigun ${object.kind} ${index + 1}">${link}</p:cNvPr><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="${Math.round(slideWidth * object.x / 100)}" y="${Math.round(slideHeight * object.y / 100)}"/><a:ext cx="${Math.round(slideWidth * object.width / 100)}" cy="${Math.round(slideHeight * object.height / 100)}"/></p:xfrm><a:graphic><a:graphicData uri="${uri}">${contents}</a:graphicData></a:graphic></p:graphicFrame>`;
  }

  function chartWorkbook(cells) {
    const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
    const rows = [["Category", "Value"], ...cells].map(([category, value], index) => {
      const row = index + 1;
      const cell = (col, text) => `<c r="${col}${row}" t="inlineStr"><is><t xml:space="preserve">${xmlText(text)}</t></is></c>`;
      const second = index === 0 ? cell("B", value) : value ? `<c r="B${row}"><v>${value}</v></c>` : "";
      return `<row r="${row}">${cell("A", category)}${second}</row>`;
    }).join("");
    const files = {
      "[Content_Types].xml": '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      "_rels/.rels": `<Relationships xmlns="${packageRelationships}"><Relationship Id="rId1" Type="${officeRelationships}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      "xl/workbook.xml": `<workbook xmlns="${ns}" xmlns:r="${officeRelationships}"><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      "xl/_rels/workbook.xml.rels": `<Relationships xmlns="${packageRelationships}"><Relationship Id="rId1" Type="${officeRelationships}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
      "xl/worksheets/sheet1.xml": `<worksheet xmlns="${ns}"><sheetData>${rows}</sheetData></worksheet>`,
    };
    return window.fflate.zipSync(Object.fromEntries(Object.entries(files).map(([name, value]) => [name, window.fflate.strToU8(value)])));
  }

  function chartXml(object) {
    const last = object.cells.length + 1;
    const cache = (index) => `<c:ptCount val="${object.cells.length}"/>` + object.cells.map((row, position) =>
      row[index] === "" ? "" : `<c:pt idx="${position}"><c:v>${xmlText(row[index])}</c:v></c:pt>`).join("");
    return `<c:chartSpace xmlns:c="${chartUri}" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${officeRelationships}"><c:chart><c:plotArea><c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:ser><c:idx val="0"/><c:order val="0"/><c:tx><c:strRef><c:f>Data!$B$1</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>Value</c:v></c:pt></c:strCache></c:strRef></c:tx><c:spPr><a:solidFill><a:srgbClr val="${object.fill}"/></a:solidFill></c:spPr><c:cat><c:strRef><c:f>Data!$A$2:$A$${last}</c:f><c:strCache>${cache(0)}</c:strCache></c:strRef></c:cat><c:val><c:numRef><c:f>Data!$B$2:$B$${last}</c:f><c:numCache><c:formatCode>General</c:formatCode>${cache(1)}</c:numCache></c:numRef></c:val></c:ser><c:gapWidth val="65"/><c:axId val="10"/><c:axId val="20"/></c:barChart><c:catAx><c:axId val="10"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:axPos val="b"/><c:crossAx val="20"/><c:crosses val="autoZero"/><c:lblOffset val="100"/></c:catAx><c:valAx><c:axId val="20"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:axPos val="l"/><c:majorGridlines/><c:crossAx val="10"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx></c:plotArea><c:dispBlanksAs val="gap"/></c:chart><c:externalData r:id="rId1"><c:autoUpdate val="0"/></c:externalData></c:chartSpace>`;
  }

  function normalizeTransition(value) {
    return {
      effect: Object.hasOwn(transitionFrames, value?.effect) ? value.effect : "none",
      duration: Number.isInteger(value?.duration) && value.duration >= 100 && value.duration <= 5000 ? value.duration : 600,
      advance: Number.isInteger(value?.advance) && value.advance >= 100 && value.advance <= 120000 ? value.advance : 0,
      ...(value?.onClick === false ? { onClick: false } : {}),
    };
  }

  function transitionXml(value) {
    const { effect, duration, advance, onClick } = normalizeTransition(value);
    if (effect === "none" && !advance && onClick !== false) return "";
    const speed = duration < 500 ? "fast" : duration > 900 ? "slow" : "med";
    const options = ` spd="${speed}" advClick="${onClick === false ? 0 : 1}"${advance ? ` advTm="${advance}"` : ""}`;
    const wipeDirection = Object.keys(wipeEffects).find(direction => wipeEffects[direction] === effect);
    const pushDirection = Object.keys(pushEffects).find(direction => pushEffects[direction] === effect);
    const effectXml = wipeDirection ? `<p:wipe dir="${wipeDirection}"/>` :
      pushDirection ? `<p:push dir="${pushDirection}"/>` : effect === "fade" ? "<p:fade/>" : "";
    const element = (extra = "") => `<p:transition${options}${extra}>${effectXml}</p:transition>`;
    if (effect === "none") return element();
    return `<mc:AlternateContent xmlns:mc="${markupCompatibility}" xmlns:p14="${powerpoint2010}"><mc:Choice Requires="p14">${element(` p14:dur="${duration}"`)}</mc:Choice><mc:Fallback>${element()}</mc:Fallback></mc:AlternateContent>`;
  }

  const driftPath = "M 0 0 L 0.025 0 L 0 0 E";

  function animationTimingXml(animations, objects) {
    const effects = (Array.isArray(animations) ? animations : []).slice(0, 16).flatMap((animation) => {
      if (!["fade", "exit", "rise", "pulse", "drift"].includes(animation?.effect)) return [];
      const { effect, target, start, duration, delay } = animation;
      const match = /^object:(\d{1,2})$/.exec(target ?? "");
      const shapeIds = match ? (+match[1] < objects.length ? [+match[1] + 4] : []) :
        ({ title: [2], content: [3], both: [2, 3] })[target];
      if (!Array.isArray(shapeIds) || !shapeIds.length) return [];
      const milliseconds = (value, min, max, fallback) =>
        Math.round((Number.isFinite(value) && value >= min && value <= max ? value : fallback) * 1000);
      const total = milliseconds(duration, 0.1, 5, 0.6);
      return [{ effect, shapeIds, start, duration: effect === "pulse" ? 2 * Math.round(total / 2) : total,
        delay: milliseconds(delay, 0, 10, 0) }];
    });
    if (!effects.length) return "";
    let id = 2;
    const condition = (delay) => `<p:stCondLst><p:cond delay="${delay}"/></p:stCondLst>`;
    const parallel = (attributes, delay, markup) =>
      `<p:par><p:cTn id="${++id}" fill="hold" ${attributes}>${condition(delay)}<p:childTnLst>${markup}</p:childTnLst></p:cTn></p:par>`;
    const target = (shapeId) => `<p:tgtEl><p:spTgt spid="${shapeId}"/></p:tgtEl>`;
    function effectNode(effect, shapeId, start, delay) {
      if (effect.effect === "pulse") {
        const scale = `<p:animScale><p:cBhvr><p:cTn id="${++id}" dur="${effect.duration / 2}" autoRev="1" fill="hold"/>${target(shapeId)}</p:cBhvr><p:by x="104000" y="104000"/></p:animScale>`;
        return parallel(`presetID="6" presetClass="emph" presetSubtype="0" grpId="0" nodeType="${start}"`, delay, scale);
      }
      if (effect.effect === "drift") {
        const path = `<p:animMotion origin="layout" pathEditMode="relative" path="${driftPath}"><p:cBhvr><p:cTn id="${++id}" dur="${effect.duration}" fill="hold"/>${target(shapeId)}<p:attrNameLst><p:attrName>ppt_x</p:attrName><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr></p:animMotion>`;
        return parallel(`presetID="0" presetClass="path" presetSubtype="0" grpId="0" nodeType="${start}"`, delay, path);
      }
      const enter = effect.effect !== "exit";
      const visibility = `<p:set><p:cBhvr><p:cTn id="${++id}" dur="1" fill="hold">${condition(enter ? 0 : effect.duration)}</p:cTn>${target(shapeId)}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="${enter ? "visible" : "hidden"}"/></p:to></p:set>`;
      const rise = effect.effect === "rise";
      const fade = () => `<p:animEffect transition="${enter ? "in" : "out"}" filter="fade"><p:cBhvr><p:cTn id="${++id}" dur="${effect.duration}"/>${target(shapeId)}</p:cBhvr></p:animEffect>`;
      // Positions are slide-relative. Start with the top of the object at the bottom edge.
      const motion = () => `<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="${++id}" dur="${effect.duration}" fill="hold"/>${target(shapeId)}<p:attrNameLst><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:strVal val="1+#ppt_h/2"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="#ppt_y"/></p:val></p:tav></p:tavLst></p:anim>`;
      const animation = rise ? motion() : fade();
      return parallel(`presetID="${rise ? 2 : 10}" presetClass="${enter ? "entr" : "exit"}" presetSubtype="${rise ? 4 : 0}" grpId="0" nodeType="${start}"`, delay, visibility + animation);
    }
    let elapsed = 0;
    const automatic = effects.filter(({ start }) => start !== "manual").map((effect) => {
      const delay = elapsed + effect.delay;
      elapsed += effect.delay + effect.duration;
      return parallel("", delay, effect.shapeIds.map((shapeId) => effectNode(effect, shapeId, "withEffect", 0)).join(""));
    }).join("");
    const manual = effects.filter(({ start }) => start === "manual").map((effect) =>
      parallel("", "indefinite", parallel("", effect.delay,
        effect.shapeIds.map((shapeId, index) => effectNode(effect, shapeId, index ? "withEffect" : "clickEffect", 0)).join(""),
      )),
    ).join("");
    const navigation = (direction) =>
      `<p:${direction}CondLst><p:cond evt="on${direction === "prev" ? "Prev" : "Next"}" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:${direction}CondLst>`;
    return `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>${automatic ? parallel("", 0, automatic) : ""}${manual}</p:childTnLst></p:cTn>${navigation("prev")}${navigation("next")}</p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>`;
  }

  function readAnimations(slide, shapeTargets) {
    const child = (node, name) => [...(node?.children ?? [])].find((part) => part.localName === name);
    const branches = (node) => [...(child(node, "childTnLst")?.children ?? [])].map((part) => child(part, "cTn")).filter(Boolean);
    const delay = (node) => child(child(node, "stCondLst"), "cond")?.getAttribute("delay");
    const offsetOf = (step, fallback) => {
      const value = delay(step);
      return /^\d+$/.test(value ?? "") && Number.isSafeInteger(Number(value)) ? Number(value) / 1000 : fallback;
    };
    const timing = slide.getElementsByTagNameNS("*", "timing")[0];
    const main = [...(timing?.getElementsByTagNameNS("*", "cTn") ?? [])].find((node) => node.getAttribute("nodeType") === "mainSeq");
    const result = [];
    function readStep(step, start, startDelay) {
      const effects = branches(step).flatMap((node) => {
        const items = child(node, "childTnLst");
        const fade = child(items, "animEffect");
        const motion = child(items, "anim");
        const scale = child(items, "animScale");
        const path = child(items, "animMotion");
        const drift = node.getAttribute("presetClass") === "path" &&
          path?.getAttribute("path")?.trim().replace(/\s+/g, " ") === driftPath;
        const amount = child(scale, "by");
        const scaleTiming = child(child(scale, "cBhvr"), "cTn");
        const pulse = node.getAttribute("presetID") === "6" && node.getAttribute("presetClass") === "emph" &&
          ["1", "true"].includes(scaleTiming?.getAttribute("autoRev")) &&
          ["x", "y"].every((axis) => /^(?:104000|104(?:\.0+)?%)$/.test(amount?.getAttribute(axis) ?? ""));
        const rise = node.getAttribute("presetID") === "2" && node.getAttribute("presetClass") === "entr" &&
          node.getAttribute("presetSubtype") === "4" && motion;
        if (!drift && !pulse && !rise && fade?.getAttribute("filter") !== "fade") return [];
        const behavior = child(drift ? path : pulse ? scale : rise ? motion : fade, "cBhvr");
        const target = shapeTargets.get(child(child(behavior, "tgtEl"), "spTgt")?.getAttribute("spid"));
        const duration = Number(child(behavior, "cTn")?.getAttribute("dur")) * (pulse ? 2 : 1) / 1000;
        if (!target || duration < 0.1 || duration > 5 || !Number.isFinite(duration)) return [];
        const effect = drift ? "drift" : pulse ? "pulse" : rise ? "rise" : fade.getAttribute("transition") === "out" ? "exit" : "fade";
        return [{ effect, target, start, duration, delay: startDelay >= 0 && startDelay <= 10 ? startDelay : 0 }];
      });
      if (effects.length === 2 && effects[0].target === "title" && effects[1].target === "content" &&
          effects[0].effect === effects[1].effect && effects[0].duration === effects[1].duration) {
        result.push({ ...effects[0], target: "both" });
      } else result.push(...effects);
      return Math.max(0, ...effects.map((effect) => effect.duration));
    }
    for (const wrapper of branches(main)) {
      if (delay(wrapper) === "indefinite") {
        for (const step of branches(wrapper)) readStep(step, "manual", offsetOf(step, 0));
      } else if (delay(wrapper) === "0") {
        let elapsed = 0;
        for (const step of branches(wrapper)) {
          const offset = offsetOf(step, elapsed);
          elapsed = offset + readStep(step, "auto", Math.max(0, Math.round((offset - elapsed) * 1000) / 1000));
        }
      }
    }
    return result.slice(0, 16);
  }

  function createParts(slides, slideSize = "wide") {
    const size = getSlideDimensions(slideSize);
    const scaleX = (value) => Math.round(size.width * value / slideWidth);
    const scaleY = (value) => Math.round(size.height * value / slideHeight);
    if (slides.length > 80) throw new Error("PowerPoint output is limited to 80 slides.");
    const pns = "http://schemas.openxmlformats.org/presentationml/2006/main";
    const ans = "http://schemas.openxmlformats.org/drawingml/2006/main";
    const rns = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    const slideXml = ({ title: slideTitle, lines, layout, bodyAlignment, bodySize, bodyBold, bodyItalic, bodyColor, bodyFont }, palette) => {
      const textFill = '<a:solidFill><a:srgbClr val="' + palette.text + '"/></a:solidFill>';
      const bodyFill = '<a:solidFill><a:srgbClr val="' + (normalizeSlideBackground(bodyColor) || palette.text) + '"/></a:solidFill>';
      const font = normalizeBodyFont(bodyFont);
      const bodyFontXml = font ? `<a:latin typeface="${font}"/>` : "";
      const background = '<p:bg><p:bgPr><a:solidFill><a:srgbClr val="' + palette.background + '"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>';
      const title = xmlText(slideTitle);
      const centered = layout === 'centered';
      const alignment = Object.hasOwn(paragraphAlignments, bodyAlignment) ? paragraphAlignments[bodyAlignment] : centered ? "ctr" : "l";
      const fontSize = (normalizeBodySize(bodySize) ?? 18) * 100;
      const emphasis = (bodyBold === true ? ' b="1"' : "") + (bodyItalic === true ? ' i="1"' : "");
      const paragraphs = (lines.length ? lines : [""]).map((line) => "<a:p><a:pPr algn=\"" + alignment + "\"/><a:r><a:rPr lang=\"en-US\" sz=\"" + fontSize + "\"" + emphasis + ">" + bodyFill + bodyFontXml + "</a:rPr><a:t xml:space=\"preserve\">" + xmlText(line) + "</a:t></a:r></a:p>").join("");
      return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld xmlns:a="' + ans + '" xmlns:r="' + rns + '" xmlns:p="' + pns + '"><p:cSld' + (centered ? ' name="Adigun Centered Title"' : '') + '>' + background + '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr><p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="' + scaleX(800000) + '" y="' + scaleY(centered ? 2400000 : 350000) + '"/><a:ext cx="' + scaleX(10500000) + '" cy="' + scaleY(900000) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p>' + (centered ? '<a:pPr algn="ctr"/>' : '') + '<a:r><a:rPr lang="en-US" sz="2800" b="1">' + textFill + '</a:rPr><a:t xml:space="preserve">' + title + '</a:t></a:r></a:p></p:txBody></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Content"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="' + scaleX(900000) + '" y="' + scaleY(centered ? 3429000 : 1450000) + '"/><a:ext cx="' + scaleX(10300000) + '" cy="' + scaleY(centered ? 2800000 : 5000000) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="square"><a:normAutofit/></a:bodyPr><a:lstStyle/>' + paragraphs + '</p:txBody></p:sp></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
    };
    const files = Object.create(null);
    files["_rels/.rels"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>';
    files["ppt/presentation.xml"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation xmlns:a="' + ans + '" xmlns:r="' + rns + '" xmlns:p="' + pns + '"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId' + (slides.length + 1) + '"/></p:sldMasterIdLst><p:sldIdLst>' + slides.map((_, i) => '<p:sldId id="' + (256 + i) + '" r:id="rId' + (i + 1) + '"/>').join("") + '</p:sldIdLst><p:sldSz cx="' + size.width + '" cy="' + size.height + '" type="' + size.type + '"/></p:presentation>';
    files["ppt/_rels/presentation.xml.rels"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + slides.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide' + (i + 1) + '.xml"/>').join("") + '<Relationship Id="rId' + (slides.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/></Relationships>';
    files["ppt/slideMasters/slideMaster1.xml"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster xmlns:a="' + ans + '" xmlns:r="' + rns + '" xmlns:p="' + pns + '"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMap accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" bg1="lt1" bg2="lt2" hlink="hlink" tx1="dk1" tx2="dk2" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>';
    files["ppt/_rels/slideMasters/slideMaster1.xml.rels"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>';
    files["ppt/slideLayouts/slideLayout1.xml"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout xmlns:a="' + ans + '" xmlns:r="' + rns + '" xmlns:p="' + pns + '" type="blank" preserve="1"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>';
    files["ppt/_rels/slideLayouts/slideLayout1.xml.rels"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>';
    files["ppt/theme/theme1.xml"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="' + ans + '" name="Adigun"><a:themeElements><a:clrScheme name="Adigun"><a:dk1><a:srgbClr val="17233A"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="26334D"/></a:dk2><a:lt2><a:srgbClr val="F4F6FA"/></a:lt2><a:accent1><a:srgbClr val="4F6BED"/></a:accent1><a:accent2><a:srgbClr val="697386"/></a:accent2><a:accent3><a:srgbClr val="6B8E23"/></a:accent3><a:accent4><a:srgbClr val="C0504D"/></a:accent4><a:accent5><a:srgbClr val="8064A2"/></a:accent5><a:accent6><a:srgbClr val="4BACC6"/></a:accent6><a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink></a:clrScheme><a:fontScheme name="Adigun"><a:majorFont><a:latin typeface="Aptos Display"/></a:majorFont><a:minorFont><a:latin typeface="Aptos"/></a:minorFont></a:fontScheme><a:fmtScheme name="Adigun"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>';
    const media = new Set();
    const chartParts = [];
    for (let i = 0; i < slides.length; i++) {
      const objectRelationships = [];
      const entries = normalizeObjects(slides[i].objects).map((object, index) => ({
        object, markup: serializeObject(object, index),
      }));
      function serializeObject(object, index) {
        let link = "";
        if (object.link) {
          const id = "rIdLink" + (index + 1);
          objectRelationships.push(`<Relationship Id="${id}" Type="${rns}/hyperlink" Target="${xmlText(object.link).replace(/"/g, "&quot;")}" TargetMode="External"/>`);
          link = `<a:hlinkClick r:id="${id}"/>`;
        }
        if (object.kind === "chart") {
          const id = "rIdChart" + (index + 1);
          const name = `slide${i + 1}-chart${index + 1}`;
          const chartPath = `ppt/charts/${name}.xml`;
          const bookPath = `ppt/embeddings/${name}.xlsx`;
          files[chartPath] = chartXml(object);
          files[bookPath] = chartWorkbook(object.cells);
          files[`ppt/charts/_rels/${name}.xml.rels`] = `<Relationships xmlns="${packageRelationships}"><Relationship Id="rId1" Type="${rns}/package" Target="../embeddings/${name}.xlsx"/></Relationships>`;
          chartParts.push(`<Override PartName="/${chartPath}" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`,
            `<Override PartName="/${bookPath}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"/>`);
          objectRelationships.push(`<Relationship Id="${id}" Type="${rns}/chart" Target="../charts/${name}.xml"/>`);
          return graphicFrameXml(object, index, link, chartUri, `<c:chart xmlns:c="${chartUri}" r:id="${id}"/>`, size);
        }
        if (object.kind === "table") return tableXml(object, index, link, size);
        if (object.kind !== "image") return objectXml(object, index, slidePalette(slides[i].theme, slides[i].background), link, size);
        const image = imageData(object.src);
        if (!image) throw new Error("A slide image is damaged or unsupported.");
        const id = "rIdImage" + (index + 1);
        const name = `slide${i + 1}-image${index + 1}.${image.extension}`;
        media.add(image.extension);
        files["ppt/media/" + name] = image.bytes;
        objectRelationships.push(`<Relationship Id="${id}" Type="${rns}/image" Target="../media/${name}"/>`);
        return imageXml(object, index, id, link, size);
      }
      const groups = new Map();
      for (const entry of entries) {
        if (!entry.object.group) continue;
        const members = groups.get(entry.object.group) ?? [];
        members.push(entry);
        groups.set(entry.object.group, members);
      }
      const objects = entries.map((entry) => {
        const members = groups.get(entry.object.group);
        if (!members || members.length < 2) return entry.markup;
        return members.at(-1) === entry ? groupXml(members, 29 + entry.object.group, size) : "";
      }).join("");
      const timing = animationTimingXml(slides[i].animations, entries);
      const markup = slideXml(slides[i], slidePalette(slides[i].theme, slides[i].background)).replace("</p:spTree>", objects + "</p:spTree>")
        .replace("</p:sld>", transitionXml(slides[i].transition) + timing + "</p:sld>");
      files["ppt/slides/slide" + (i + 1) + ".xml"] = slides[i].hidden ? markup.replace("<p:sld ", '<p:sld show="0" ') : markup;
      files["ppt/slides/_rels/slide" + (i + 1) + ".xml.rels"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/></Relationships>';
      const path = "ppt/slides/_rels/slide" + (i + 1) + ".xml.rels";
      files[path] = files[path].replace("</Relationships>", objectRelationships.join("") + "</Relationships>");
    }
    const overrides = [
      ...chartParts,
      '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>',
      '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>',
      '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>',
      '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>',
      ...slides.map((_, i) => '<Override PartName="/ppt/slides/slide' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>'),
    ];
    const notes = slides.map((slide, index) => [slide.notes, index + 1]).filter(([text]) => typeof text === "string" && text.trim());
    if (notes.length) {
      const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
      const ns = `xmlns:p="${pns}" xmlns:a="${ans}" xmlns:r="${rns}"`;
      const relationship = (id, type, target) => `<Relationship Id="${id}" Type="${rns}/${type}" Target="${target}"/>`;
      const relationships = (...values) => head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + values.join("") + "</Relationships>";
      const part = (path, type) => overrides.push(`<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.presentationml.${type}+xml"/>`);
      const group = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>';
      const notesShape = (paragraphs, master = false) => '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Notes"/><p:cNvSpPr/><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr>' +
        (master ? '<p:spPr><a:xfrm><a:off x="550000" y="4400000"/><a:ext cx="5700000" cy="3800000"/></a:xfrm></p:spPr>' : '<p:spPr/>') +
        '<p:txBody><a:bodyPr/><a:lstStyle/>' + paragraphs + '</p:txBody></p:sp>';
      files["ppt/presentation.xml"] = files["ppt/presentation.xml"]
        .replace("<p:sldIdLst>", '<p:notesMasterIdLst><p:notesMasterId r:id="rIdNotes"/></p:notesMasterIdLst><p:sldIdLst>')
        .replace("</p:presentation>", '<p:notesSz cx="6858000" cy="9144000"/></p:presentation>');
      files["ppt/_rels/presentation.xml.rels"] = files["ppt/_rels/presentation.xml.rels"].replace("</Relationships>",
        relationship("rIdNotes", "notesMaster", "notesMasters/notesMaster1.xml") + "</Relationships>");
      const colorMap = '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>';
      files["ppt/notesMasters/notesMaster1.xml"] = head + `<p:notesMaster ${ns}><p:cSld><p:spTree>${group}${notesShape("<a:p/>", true)}</p:spTree></p:cSld>${colorMap}</p:notesMaster>`;
      files["ppt/notesMasters/_rels/notesMaster1.xml.rels"] = relationships(relationship("rId1", "theme", "../theme/theme1.xml"));
      part("ppt/notesMasters/notesMaster1.xml", "notesMaster");
      for (const [text, number] of notes) {
        const paragraphs = text.split(/\r?\n/).map((line) => `<a:p><a:r><a:t xml:space="preserve">${xmlText(line)}</a:t></a:r></a:p>`).join("");
        const path = `ppt/notesSlides/notesSlide${number}.xml`;
        files[path] = head + `<p:notes ${ns}><p:cSld><p:spTree>${group}${notesShape(paragraphs)}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>`;
        files[`ppt/notesSlides/_rels/notesSlide${number}.xml.rels`] = relationships(
          relationship("rId1", "notesMaster", "../notesMasters/notesMaster1.xml"),
          relationship("rId2", "slide", `../slides/slide${number}.xml`));
        const slideRels = `ppt/slides/_rels/slide${number}.xml.rels`;
        files[slideRels] = files[slideRels].replace("</Relationships>", relationship("rIdNotes", "notesSlide", `../notesSlides/notesSlide${number}.xml`) + "</Relationships>");
        part(path, "notesSlide");
      }
    }
    files["[Content_Types].xml"] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + overrides.join("") + '</Types>';
    const mediaTypes = [...media].map((extension) => `<Default Extension="${extension}" ContentType="image/${extension === "jpg" ? "jpeg" : extension}"/>`).join("");
    files["[Content_Types].xml"] = files["[Content_Types].xml"].replace("<Override", mediaTypes + "<Override");
    return Object.fromEntries(Object.entries(files).map(([name, value]) => [name, typeof value === "string" ? window.fflate.strToU8(value) : value]));
  }

  function createBlob(slides, slideSize) {
    return new Promise((resolve, reject) => {
      if (typeof window.fflate?.zip !== "function") return reject(new Error("The local PowerPoint package tool did not load."));
      window.fflate.zip(createParts(slides, slideSize), { level: 6 }, (error, bytes) => error ? reject(error) : resolve(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" })));
    });
  }

  function importTextSlides(bytes, Parser = DOMParser) {
    const officeNs = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    let total = 0;
    const parts = window.fflate.unzipSync(bytes, {
      filter({ name, originalSize }) {
        if (!/^ppt\/(?:presentation\.xml|_rels\/presentation\.xml\.rels|slides\/(?:[\w.-]+\.xml|_rels\/[\w.-]+\.xml\.rels)|(?:notesSlides|charts)\/[\w.-]+\.xml|media\/[\w.-]+\.(?:png|jpe?g))$/i.test(name)) return false;
        if (name.startsWith("ppt/media/") && originalSize > imageLimit) return false;
        total += originalSize;
        if (total > 12 * 1024 * 1024) throw new Error("PowerPoint text parts are too large.");
        return true;
      },
    });
    const parse = (name) => {
      if (!Object.hasOwn(parts, name)) throw new Error("A PowerPoint part is missing.");
      const source = window.fflate.strFromU8(parts[name]);
      if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw new Error("Unsupported PowerPoint XML.");
      const document = new Parser().parseFromString(source, "application/xml");
      if (document.getElementsByTagName("parsererror").length) throw new Error("A PowerPoint part is invalid.");
      return document;
    };
    const relationships = new Map([...parse("ppt/_rels/presentation.xml.rels").getElementsByTagNameNS("*", "Relationship")]
      .filter((part) => part.getAttribute("Type")?.endsWith("/slide") && part.getAttribute("TargetMode") !== "External")
      .map((part) => [part.getAttribute("Id"), part.getAttribute("Target")]));
    const presentation = parse("ppt/presentation.xml");
    const definitions = [...presentation.getElementsByTagNameNS("*", "sldId")];
    const dimensions = presentation.getElementsByTagNameNS("*", "sldSz")[0];
    const inputWidth = Math.max(1, Number(dimensions?.getAttribute("cx")) || slideWidth);
    const inputHeight = Math.max(1, Number(dimensions?.getAttribute("cy")) || slideHeight);
    const paragraphs = (shape) => [...shape.getElementsByTagNameNS("*", "p")].map((paragraph) =>
      [...paragraph.getElementsByTagNameNS("*", "t")].map((run) => run.textContent).join("")).join("\n");
    function readObjectTransform(shape) {
      const transform = shape.getElementsByTagNameNS("*", "xfrm")[0];
      const origin = transform?.getElementsByTagNameNS("*", "off")[0];
      const extent = transform?.getElementsByTagNameNS("*", "ext")[0];
      return {
        x: Number(origin?.getAttribute("x")) * 100 / inputWidth,
        y: Number(origin?.getAttribute("y")) * 100 / inputHeight,
        width: Number(extent?.getAttribute("cx")) * 100 / inputWidth,
        height: Number(extent?.getAttribute("cy")) * 100 / inputHeight,
        rotation: Number(transform?.getAttribute("rot")) / 60000,
      };
    }
    function uniformParagraphAlignment(shape) {
      const values = new Set([...shape.getElementsByTagNameNS("*", "p")].map(paragraph =>
        [...paragraph.children].find(child => child.localName === "pPr")?.getAttribute("algn")));
      return values.size === 1 ? [...values][0] : undefined;
    }
    function authoredObject(shape, name) {
      const match = /^Adigun (text|rectangle|ellipse) \d+$/.exec(name ?? "");
      if (!match) return null;
      const alignment = uniformParagraphAlignment(shape);
      const properties = [...shape.getElementsByTagNameNS("*", "rPr")];
      const emphasized = attribute => properties.length > 0 && properties.every(run => ["1", "true"].includes(run.getAttribute(attribute)));
      const textSizes = new Set(properties.map(run => run.getAttribute("sz")));
      const textSize = textSizes.size === 1 ? normalizeBodySize(Number([...textSizes][0]) / 100) : undefined;
      const fonts = new Set(properties.map(run => run.getElementsByTagNameNS("*", "latin")[0]?.getAttribute("typeface")));
      const colors = new Set(properties.map(run => {
        const color = run.getElementsByTagNameNS("*", "srgbClr")[0];
        return color && !color.children.length ? normalizeSlideBackground(color.getAttribute("val")) : "";
      }));
      return {
        ...readObjectTransform(shape),
        kind: match[1],
        fill: shape.getElementsByTagNameNS("*", "srgbClr")[0]?.getAttribute("val"),
        text: paragraphs(shape),
        textSize: textSize === 14 ? undefined : textSize,
        textFont: fonts.size === 1 ? normalizeBodyFont([...fonts][0]) : undefined,
        textColor: colors.size === 1 ? [...colors][0] : undefined,
        textBold: emphasized("b"),
        textItalic: emphasized("i"),
        textAlign: Object.keys(paragraphAlignments).find(key => paragraphAlignments[key] === alignment),
      };
    }
    function readTable(frame) {
      const graphic = frame.getElementsByTagNameNS("*", "graphicData")[0];
      if (graphic?.getAttribute("uri") !== tableUri) return null;
      const table = graphic.getElementsByTagNameNS("*", "tbl")[0];
      const rows = table && [...table.getElementsByTagNameNS("*", "tr")];
      if (!rows?.length || rows.length > tableLimit) return null;
      const cells = rows.map((row) => [...row.getElementsByTagNameNS("*", "tc")]);
      const width = cells[0].length;
      if (!width || width > tableLimit || cells.some((row) => row.length !== width || row.some((cell) =>
        ["gridSpan", "rowSpan"].some((attr) => Number(cell.getAttribute(attr) || 1) !== 1) ||
        ["hMerge", "vMerge"].some((attr) => ["1", "true"].includes(cell.getAttribute(attr)))))) return null;
      const properties = cells[0][0].getElementsByTagNameNS("*", "tcPr")[0];
      const paint = [...(properties?.children ?? [])].find((part) => part.localName === "solidFill");
      const fill = paint?.getElementsByTagNameNS("*", "srgbClr")[0]?.getAttribute("val");
      return { ...readObjectTransform(frame), kind: "table", cells: cells.map((row) => row.map(paragraphs)), fill };
    }
    function readChart(frame, relationships) {
      const graphic = frame.getElementsByTagNameNS("*", "graphicData")[0];
      if (graphic?.getAttribute("uri") !== chartUri) return null;
      const id = graphic.getElementsByTagNameNS(chartUri, "chart")[0]?.getAttributeNS(officeNs, "id");
      const part = relationships.find((item) => item.getAttribute("Id") === id &&
        item.getAttribute("Type")?.endsWith("/chart") && item.getAttribute("TargetMode") !== "External");
      const match = /^(?:\.\.\/|\/ppt\/)charts\/([\w.-]+\.xml)$/.exec(part?.getAttribute("Target") ?? "");
      const path = match && `ppt/charts/${match[1]}`;
      if (!path || !Object.hasOwn(parts, path)) return null;
      const chart = parse(path).getElementsByTagNameNS(chartUri, "barChart")[0];
      const series = chart?.getElementsByTagNameNS(chartUri, "ser");
      if (series?.length !== 1 || chart.getElementsByTagNameNS(chartUri, "barDir")[0]?.getAttribute("val") !== "col") return null;
      const cache = (node, kinds) => {
        const reference = series[0].getElementsByTagNameNS(chartUri, node)[0];
        const data = kinds.map((kind) => reference?.getElementsByTagNameNS(chartUri, kind)[0]).find(Boolean);
        const count = Number(data?.getElementsByTagNameNS(chartUri, "ptCount")[0]?.getAttribute("val"));
        if (!Number.isInteger(count) || count < 1 || count > tableLimit) return null;
        const values = Array(count).fill("");
        for (const point of data.getElementsByTagNameNS(chartUri, "pt")) {
          const index = Number(point.getAttribute("idx"));
          if (Number.isInteger(index) && index >= 0 && index < count) values[index] = point.getElementsByTagNameNS(chartUri, "v")[0]?.textContent ?? "";
        }
        return values;
      };
      const labels = cache("cat", ["strCache", "strLit", "numCache", "numLit"]);
      const values = cache("val", ["numCache", "numLit"]);
      if (!labels || !values || labels.length !== values.length) return null;
      const fill = series[0].getElementsByTagNameNS(chartUri, "spPr")[0]?.getElementsByTagNameNS("*", "solidFill")[0]
        ?.getElementsByTagNameNS("*", "srgbClr")[0]?.getAttribute("val");
      return { ...readObjectTransform(frame), kind: "chart", cells: labels.map((label, index) => [label, values[index]]), fill };
    }
    function pictures(slide, relationships) {
      const images = new Map(relationships.filter((part) =>
        part.getAttribute("Type")?.endsWith("/image") && part.getAttribute("TargetMode") !== "External").map((part) =>
        [part.getAttribute("Id"), part.getAttribute("Target")]));
      return new Map([...slide.getElementsByTagNameNS("*", "pic")].flatMap((picture) => {
        const id = picture.getElementsByTagNameNS("*", "blip")[0]?.getAttributeNS(officeNs, "embed");
        const match = /^(?:\.\.\/|\/ppt\/)media\/([\w.-]+\.(png|jpe?g))$/i.exec(images.get(id) ?? "");
        const bytes = match && parts["ppt/media/" + match[1]];
        if (!bytes) return [];
        let binary = "";
        for (let offset = 0; offset < bytes.length; offset += 4096) binary += String.fromCharCode(...bytes.subarray(offset, offset + 4096));
        const media = match[2].toLowerCase() === "png" ? "png" : "jpeg";
        const src = `data:image/${media};base64,${btoa(binary)}`;
        if (!imageData(src)) return [];
        return [[picture, { ...readObjectTransform(picture), kind: "image", src,
          text: picture.getElementsByTagNameNS("*", "cNvPr")[0]?.getAttribute("descr") || "" }]];
      }));
    }
    function slideNotes(path) {
      const relationshipPath = path.replace("slides/", "slides/_rels/") + ".rels";
      if (!Object.hasOwn(parts, relationshipPath)) return "";
      const relationship = [...parse(relationshipPath).getElementsByTagNameNS("*", "Relationship")].find((part) =>
        part.getAttribute("Type")?.endsWith("/notesSlide") && part.getAttribute("TargetMode") !== "External");
      const target = relationship?.getAttribute("Target") ?? "";
      const notesPath = target.replace(/^(?:\.\.\/notesSlides\/|\/ppt\/notesSlides\/)/, "ppt/notesSlides/");
      if (!/^ppt\/notesSlides\/[\w.-]+\.xml$/.test(notesPath) || !Object.hasOwn(parts, notesPath)) return "";
      return [...parse(notesPath).getElementsByTagNameNS("*", "sp")].filter((shape) =>
        shape.getElementsByTagNameNS("*", "ph")[0]?.getAttribute("type") === "body").map(paragraphs).join("\n");
    }
    if (!definitions.length || definitions.length > 40) throw new Error("Open a presentation with 1–40 slides.");
    const slides = definitions.map((definition) => {
      const id = definition.getAttributeNS(officeNs, "id") ||
        [...definition.attributes].find((attribute) => attribute.namespaceURI && attribute.localName === "id")?.value;
      const target = relationships.get(id) || "";
      const path = target.startsWith("/") ? target.slice(1) : "ppt/" + target;
      if (!/^ppt\/slides\/[\w.-]+\.xml$/.test(path)) throw new Error("Unsupported PowerPoint slide location.");
      const slide = parse(path);
      const objects = [];
      const relationshipPath = path.replace("slides/", "slides/_rels/") + ".rels";
      const slideRelationships = Object.hasOwn(parts, relationshipPath) ? [...parse(relationshipPath).getElementsByTagNameNS("*", "Relationship")] : [];
      const images = pictures(slide, slideRelationships);
      const links = new Map(slideRelationships.filter((part) => part.getAttribute("Type")?.endsWith("/hyperlink") &&
        part.getAttribute("TargetMode") === "External").map((part) =>
        [part.getAttribute("Id"), normalizeObjectLink(part.getAttribute("Target"))]));
      const groups = new Map();
      const shapeTargets = new Map();
      function restoreObject(shape, object) {
        const nonVisual = shape.getElementsByTagNameNS("*", "cNvPr")[0];
        const click = nonVisual?.getElementsByTagNameNS("*", "hlinkClick")[0];
        const link = links.get(click?.getAttributeNS(officeNs, "id"));
        if (link && !click.hasAttribute("action")) object.link = link;
        const group = shape.parentElement;
        if (group?.localName === "grpSp" &&
            group.parentElement?.localName === "spTree" &&
            group.getElementsByTagNameNS("*", "cNvPr")[0]?.getAttribute("name") === "Adigun group") {
          const transform = group.getElementsByTagNameNS("*", "xfrm")[0];
          const part = (name, attr) => Number(transform?.getElementsByTagNameNS("*", name)[0]?.getAttribute(attr));
          if (!Number(transform?.getAttribute("rot")) && !["1", "true"].includes(transform?.getAttribute("flipH")) &&
              !["1", "true"].includes(transform?.getAttribute("flipV")) &&
              part("ext", "cx") === part("chExt", "cx") && part("ext", "cy") === part("chExt", "cy")) {
            if (!groups.has(group)) groups.set(group, groups.size + 1);
            object.group = groups.get(group);
            object.x += (part("off", "x") - part("chOff", "x")) * 100 / inputWidth;
            object.y += (part("off", "y") - part("chOff", "y")) * 100 / inputHeight;
          }
        }
        if (objects.length < 25) shapeTargets.set(shape.getElementsByTagNameNS("*", "cNvPr")[0]?.getAttribute("id"), "object:" + objects.length);
        objects.push(object);
      }
      const shapes = [...slide.getElementsByTagName("*")].flatMap((shape) => {
        if (shape.localName === "graphicFrame") {
          const graphic = readTable(shape) || readChart(shape, slideRelationships);
          if (graphic) restoreObject(shape, graphic);
          return [];
        }
        if (shape.localName === "pic") {
          const picture = images.get(shape);
          if (picture) restoreObject(shape, picture);
          return [];
        }
        if (shape.localName !== "sp") return [];
        const placeholder = shape.getElementsByTagNameNS("*", "ph")[0]?.getAttribute("type");
        const name = shape.getElementsByTagNameNS("*", "cNvPr")[0]?.getAttribute("name");
        const object = authoredObject(shape, name);
        if (object) {
          restoreObject(shape, object);
          return [];
        }
        const alignment = uniformParagraphAlignment(shape);
        const properties = [...shape.getElementsByTagNameNS("*", "r")].map(run =>
          [...run.children].find(child => child.localName === "rPr"));
        const sizes = new Set(properties.map(node => node?.getAttribute("sz")));
        const fonts = new Set(properties.map(node => node?.getElementsByTagNameNS("*", "latin")[0]?.getAttribute("typeface")));
        const bodyFont = fonts.size === 1 ? normalizeBodyFont([...fonts][0]) : undefined;
        const colors = new Set(properties.map(node => {
          const rgb = node?.getElementsByTagNameNS("*", "srgbClr")[0];
          return rgb && !rgb.children.length ? normalizeSlideBackground(rgb.getAttribute("val")) : "";
        }));
        const bodyColor = colors.size === 1 ? [...colors][0] : "";
        const emphasized = attribute => properties.length > 0 && properties.every(node => ["1", "true"].includes(node?.getAttribute(attribute)));
        const bodySize = sizes.size === 1 ? normalizeBodySize(Number([...sizes][0]) / 100) : undefined;
        return [{ text: paragraphs(shape), alignment, bodySize, bodyColor, bodyFont, bold: emphasized("b"), italic: emphasized("i"), id: shape.getElementsByTagNameNS("*", "cNvPr")[0]?.getAttribute("id"),
          isTitle: ["title", "ctrTitle"].includes(placeholder) || name === "Title", isContent: name === "Content" }];
      });
      const titleIndex = shapes.findIndex((shape) => shape.isTitle);
      const title = titleIndex < 0 ? "" : shapes[titleIndex].text;
      const content = shapes.filter((shape, index) => index !== titleIndex && shape.text).map((shape) => shape.text).join("\n");
      if (title.length > 120 || content.length > 1500) throw new Error("A slide exceeds the title or body text limit.");
      const result = { title, content };
      if (slide.getElementsByTagNameNS("*", "cSld")[0]?.getAttribute("name") === "Adigun Centered Title") result.layout = "centered";
      const backgroundNode = slide.getElementsByTagNameNS("*", "bgPr")[0];
      const solidFill = [...(backgroundNode?.children ?? [])].find((node) => node.localName === "solidFill");
      const color = [...(solidFill?.children ?? [])].find((node) => node.localName === "srgbClr");
      const background = color && !color.children.length ? normalizeSlideBackground(color.getAttribute("val")) : "";
      const matchingTheme = Object.keys(themes).find((theme) => themes[theme].background === background);
      if (matchingTheme && matchingTheme !== "paper") result.theme = matchingTheme;
      else if (background && !matchingTheme) result.background = background;
      if (titleIndex >= 0) shapeTargets.set(shapes[titleIndex].id, "title");
      const contentShape = shapes.find((shape) => shape.isContent && !shape.isTitle);
      if (contentShape?.bodySize && contentShape.bodySize !== 18) result.bodySize = contentShape.bodySize;
      if (contentShape?.bodyFont) result.bodyFont = contentShape.bodyFont;
      if (contentShape?.bold) result.bodyBold = true;
      if (contentShape?.italic) result.bodyItalic = true;
      if (contentShape?.bodyColor && contentShape.bodyColor !== slidePalette(result.theme, result.background).text) result.bodyColor = contentShape.bodyColor;
      const defaultAlignment = result.layout === "centered" ? "ctr" : "l";
      if (contentShape?.alignment && contentShape.alignment !== defaultAlignment) {
        const bodyAlignment = Object.keys(paragraphAlignments).find(key => paragraphAlignments[key] === contentShape.alignment);
        if (bodyAlignment) result.bodyAlignment = bodyAlignment;
      }
      if (contentShape) shapeTargets.set(contentShape.id, "content");
      const animations = readAnimations(slide, shapeTargets);
      if (animations.length) result.animations = animations;
      if (objects.length) {
        const palette = slidePalette(result.theme, result.background);
        for (const object of objects) {
          if (object.textColor === (object.kind === "text" ? palette.text : themes.paper.text)) delete object.textColor;
        }
        result.objects = normalizeObjects(objects);
      }
      const notes = slideNotes(path);
      if (notes.length > 4000) throw new Error("A slide exceeds the 4,000-character notes limit.");
      if (notes) result.notes = notes;
      if (["0", "false"].includes(slide.documentElement.getAttribute("show"))) result.hidden = true;
      const transition = slide.getElementsByTagNameNS(slide.documentElement.namespaceURI, "transition")[0];
      if (transition) {
        const transitionEffect = [...transition.children].find(node => ["fade", "push", "wipe"].includes(node.localName));
        const direction = transitionEffect?.getAttribute("dir") || "l";
        const effectName = transitionEffect?.localName;
        const directions = effectName === "wipe" ? wipeEffects : effectName === "push" ? pushEffects : null;
        const effect = directions ? (Object.hasOwn(directions, direction) ? directions[direction] : directions.l) : effectName;
        const speed = transition.getAttribute("spd");
        result.transition = normalizeTransition({
          effect,
          duration: Number(transition.getAttributeNS(powerpoint2010, "dur")) || ({ fast: 300, slow: 1200 }[speed] || 600),
          advance: Number(transition.getAttribute("advTm")),
          onClick: !["0", "false"].includes(transition.getAttribute("advClick")),
        });
      }
      return result;
    });
    const customSize = `${inputWidth}x${inputHeight}`;
    const preset = Object.keys(slideSizes).find(key => slideSizes[key].width === inputWidth && slideSizes[key].height === inputHeight);
    Object.defineProperty(slides, "slideSize", { value: preset ?? (getSlideDimensions(customSize).type === "custom" ? customSize : "wide") });
    return slides;
  }

  window.AdigunPresentation = { createParts, createBlob, importTextSlides, getSlideDimensions, themes, slidePalette, normalizeSlideBackground, normalizeBodySize, normalizeBodyFont, normalizeTransition, transitionFrames, normalizeObjects, normalizeObjectLink, tableLimit, tableCellLimit, imageLimit, imageData };
})();
