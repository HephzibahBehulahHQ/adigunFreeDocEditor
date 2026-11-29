import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { JSDOM } from "jsdom";

test("workbook links select valid destinations and explain inaccessible ones", async () => {
  const html = await readFile(new URL("../sheets.html", import.meta.url), "utf8");
  const cases = [
    ["#MissingName", {}, /defined name no longer exists/],
    ["#Target!A1", { hidden: true }, /Show the worksheet "Target"/],
    ["#Target!B2", { hiddenRows: [2] }, /B2 is in a hidden row or column/],
    ["#Target!B2", { hiddenColumns: [2] }, /B2 is in a hidden row or column/],
    ["#Target!B2", { cells: { A2: '="Archived"' }, filter: { range: "A1:B2", column: "A", value: "Open" } }, /B2 is hidden by a filter/],
    ["#Target!B2", { cells: { A2: '="Open"' }, filter: { range: "A1:B2", column: "A", value: "Open" } }, null],
    ["#Sales", {}, null],
  ];
  for (const [index, [link, target, message]] of cases.entries()) {
    const { window } = new JSDOM(html, { url: "https://example.test/sheets" });
    const { document, localStorage, Option } = window;
    const globals = { window, document, localStorage, Option, matchMedia: () => ({ matches: false }),
      ResizeObserver: class { observe() {} }, getComputedStyle: window.getComputedStyle.bind(window) };
    const saved = Object.fromEntries(Object.keys(globals).map(key => [key, globalThis[key]]));
    Object.assign(globalThis, globals);
    try {
      const book = {
        active: 0,
        sheets: [{ name: "Origin", links: { A1: link }, cells: index === 0 ? { A1: "=1/0" } : {} }, { name: "Target", ...target }],
        namedRanges: [{ name: "Sales", sheet: "Target", range: "B2:C3" }],
      };
      localStorage.setItem("adigun-sheets-v1", JSON.stringify(book));
      await import(`../sheets.js?link-case=${index}`);
      if (index === 0) {
        document.getElementById("sheet-function-dialog").open = true;
        const functionQuery = document.getElementById("sheet-function-query");
        functionQuery.value = "median";
        functionQuery.dispatchEvent(new window.Event("input"));
        const copyExample = document.getElementById("sheet-function-copy");
        assert.equal(copyExample.disabled, false);
        copyExample.click();
        assert.equal(window.getSelection().toString(), "=MEDIAN(A1:A10)");
        window.getSelection().removeAllRanges();
        document.getElementById("sheet-function-dialog").open = false;
        const errorMessage = document.getElementById("sheet-formula-error");
        assert.match(errorMessage.textContent, /A1 #DIV\/0!.*zero divisor/);
        const formula = document.getElementById("sheet-formula");
        formula.value = '= "#DIV/0!"';
        formula.dispatchEvent(new window.Event("change"));
        assert.equal(errorMessage.hidden, true);
        assert.equal(errorMessage.textContent, "");
        formula.value = "=12/3";
        formula.dispatchEvent(new window.Event("change"));
        assert.equal(errorMessage.hidden, true);
        const picker = document.getElementById("workbook-file");
        const before = localStorage.getItem("adigun-sheets-v1");
        Object.defineProperty(picker, "files", { value: [new window.File([], "Budget.XLS")] });
        picker.dispatchEvent(new window.Event("change"));
        assert.match(document.getElementById("sheet-save").textContent, /legacy Excel workbook as XLSX/);
        assert.equal(localStorage.getItem("adigun-sheets-v1"), before);
      }
      document.getElementById("sheet-open-cell-link").click();
      assert.equal(JSON.parse(localStorage.getItem("adigun-sheets-v1")).active, message ? 0 : 1);
      if (message) {
        assert.match(document.getElementById("sheet-save").textContent, message);
      } else {
        assert.equal(document.activeElement.dataset.cell, "B2");
        if (link === "#Sales") assert.ok(document.querySelector('[data-cell="C3"]').parentElement.classList.contains("sheet-range-cell"));
      }
    } finally {
      window.close();
      for (const [key, value] of Object.entries(saved)) {
        if (value === undefined) delete globalThis[key];
        else globalThis[key] = value;
      }
    }
  }
});
