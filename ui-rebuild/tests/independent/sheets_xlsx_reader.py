#!/usr/bin/env python3
"""Independent XLSX fixture generation and read/resave/recalculation checks.

Uses installed xlsxwriter/openpyxl only; never installs dependencies. Fixture caches
are explicitly supplied known results, then verified with LibreOffice when requested.
"""
from __future__ import annotations
import argparse
import datetime as dt
import json
import re
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[2]
FIXTURE = ROOT / "tests/fixtures/independent-typed-workbook.xlsx"


def generate(path: Path) -> None:
    import xlsxwriter
    path.parent.mkdir(parents=True, exist_ok=True)
    book = xlsxwriter.Workbook(path)
    book.set_properties({"title": "Independent typed workbook fixture", "author": "Adigun test fixture", "created": dt.datetime(2024, 1, 1)})
    ledger = book.add_worksheet("Ledger")
    second = book.add_worksheet("Second Sheet")
    styled = book.add_format({"font_name": "Calibri", "font_size": 14, "bold": True, "italic": True, "underline": True, "font_color": "#123456", "bg_color": "#ABCDEF", "align": "center"})
    date = book.add_format({"num_format": "yyyy-mm-dd"})
    custom = book.add_format({"num_format": "00000.00"})
    for address, value in {"A1": "00123", "A2": "123", "A3": "1.0", "A7": "=SUM(A4:A5)", "A8": "Grüße 中文 😀\nsecond line", "A9": "_x0041_"}.items():
        ledger.write_string(address, value)
    ledger.write_number("A4", 2)
    ledger.write_number("A5", 3)
    ledger.write_boolean("A6", True)
    ledger.write_formula("B1", "=SUM(A1:A5)", None, 5)
    ledger.write_formula("B2", "=COUNT(A1:A5)", None, 2)
    ledger.write_formula("B3", "=A4+A5", None, 5)
    ledger.write_formula("B4", "='Second Sheet'!A1+1", None, 8)
    ledger.write_formula("B5", "=SUM(A4:A5)", styled, 5)
    ledger.write_string("C1", "Styled", styled)
    ledger.write_datetime("C2", dt.datetime(2024, 1, 2), date)
    ledger.write_number("C3", 12.5, custom)
    ledger.write_boolean("C4", False)
    second.write_number("A1", 7)
    second.write_formula("A2", "=Ledger!A4*2", None, 4)
    second.write_string("A3", "Ledger!A4")
    second.write_formula("A4", "=1/0", None, "#DIV/0!")
    second.write_formula("B1", "=TRUE()", None, True)
    second.write_formula("B2", '="00123"', None, "00123")
    second.write_string("B3", "1.0")
    second.activate()
    book.close()


def ooxml_literal(path: Path, address: str) -> str:
    """Independent single-pass ST_Xstring decoding, including escaped escape prefixes."""
    namespace = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(path) as package:
        sheet = ET.fromstring(package.read("xl/worksheets/sheet1.xml"))
        cell = sheet.find(f'.//s:c[@r="{address}"]', namespace)
        assert cell is not None
        if cell.get("t") == "s":
            index = int(cell.find("s:v", namespace).text)
            strings = ET.fromstring(package.read("xl/sharedStrings.xml"))
            text = "".join(strings.findall("s:si", namespace)[index].itertext())
        else:
            text = "".join(cell.find("s:is", namespace).itertext())
    return re.sub(r"_x([0-9a-fA-F]{4})_", lambda match: chr(int(match.group(1), 16)), text)


def check(path: Path, resave: Path | None = None, *, caches: bool = True, resaver_output: bool = False) -> dict:
    import openpyxl
    book = openpyxl.load_workbook(path, data_only=False)
    assert book.sheetnames == ["Ledger", "Second Sheet"], book.sheetnames
    assert book.active.title == "Second Sheet"
    ledger, second = book["Ledger"], book["Second Sheet"]
    strings = {"A1": "00123", "A2": "123", "A3": "1.0", "A7": "=SUM(A4:A5)", "A8": "Grüße 中文 😀\nsecond line", "A9": "_x0041_"}
    for address, expected in strings.items():
        actual = ledger[address].value
        # openpyxl decodes escaped underscores in shared strings but leaves them raw in inline strings.
        if address == "A9":
            assert actual in (expected, "_x005F_x0041_"), (address, actual)
            if not resaver_output:
                assert ooxml_literal(path, address) == expected, (address, "OOXML logical value changed")
        else:
            assert actual == expected, (address, actual, expected)
        assert ledger[address].data_type == "s", (address, ledger[address].data_type)
    for address, expected in {"A4": 2, "A5": 3, "C3": 12.5}.items():
        assert ledger[address].value == expected
        assert ledger[address].data_type == "n"
    assert ledger["A6"].data_type == "b" and ledger["A6"].value is True
    assert ledger["C4"].data_type == "b" and ledger["C4"].value is False
    assert ledger["B1"].value == "=SUM(A1:A5)" and ledger["B1"].data_type == "f"
    assert ledger["B2"].value == "=COUNT(A1:A5)"
    assert ledger["B4"].value == "='Second Sheet'!A1+1"
    assert second["A2"].value == "=Ledger!A4*2"
    assert second["B2"].value == '="00123"'
    assert ledger["C1"].font.name == "Calibri" and ledger["C1"].font.sz == 14
    assert ledger["C1"].font.bold and ledger["C1"].font.italic and ledger["C1"].font.underline == "single"
    assert ledger["C1"].font.color.rgb == "FF123456"
    assert ledger["C1"].fill.fgColor.rgb == "FFABCDEF"
    assert ledger["C1"].alignment.horizontal == "center"
    assert ledger["C2"].value == dt.datetime(2024, 1, 2) and ledger["C2"].number_format == "yyyy-mm-dd"
    assert ledger["C3"].number_format == "00000.00"
    if caches:
        cached = openpyxl.load_workbook(path, data_only=True)
        assert [cached["Ledger"][key].value for key in ["B1", "B2", "B3", "B4", "B5"]] == [5, 2, 5, 8, 5]
        assert cached["Second Sheet"]["A2"].value == 4
        assert cached["Second Sheet"]["A4"].value == "#DIV/0!"
        assert cached["Second Sheet"]["B1"].value is True
        assert cached["Second Sheet"]["B2"].value == "00123"
    if resave:
        resave.parent.mkdir(parents=True, exist_ok=True)
        book.save(resave)
        # openpyxl intentionally removes cached formula results on resave; check formulas/types/styles instead.
        check(resave, caches=False, resaver_output=True)
    return {"file": str(path), "worksheets": book.sheetnames, "typed_strings": len(strings), "formula_caches_checked": caches,
            "openpyxl_inline_escape_decoding_gap": ledger["A9"].value != "_x0041_",
            "resaved": str(resave) if resave else None,
            "resave_ooxml_literal_escape_preserved": ooxml_literal(resave, "A9") == "_x0041_" if resave else None}


def recalculate(path: Path, output: Path) -> dict:
    executable = shutil.which("soffice") or shutil.which("libreoffice")
    if not executable:
        return {"libreoffice": "unavailable", "recalculated": False}
    output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="adigun-xlsx-reader-") as profile:
        subprocess.run([executable, "--headless", f"-env:UserInstallation={Path(profile).as_uri()}", "--convert-to", "xlsx", "--outdir", str(output), str(path)], check=True, timeout=120, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    result = output / path.name
    import openpyxl
    book = openpyxl.load_workbook(result, data_only=True)
    assert [book["Ledger"][key].value for key in ["B1", "B2", "B3", "B4", "B5"]] == [5, 2, 5, 8, 5]
    assert book["Second Sheet"]["A2"].value == 4
    assert book["Second Sheet"]["A4"].value == "#DIV/0!"
    assert book["Second Sheet"]["B1"].value is True
    assert book["Second Sheet"]["B2"].value == "00123"
    assert book["Ledger"]["A9"].value == "_x0041_"
    return {"libreoffice": executable, "recalculated": True, "output": str(result)}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--generate", action="store_true")
    parser.add_argument("--check", type=Path)
    parser.add_argument("--resave", type=Path)
    parser.add_argument("--recalculate", type=Path, help="directory for independent LibreOffice recalculation")
    args = parser.parse_args()
    if args.generate:
        generate(FIXTURE)
        print(json.dumps(check(FIXTURE), ensure_ascii=False))
    if args.check:
        print(json.dumps(check(args.check, args.resave), ensure_ascii=False))
        if args.recalculate:
            print(json.dumps(recalculate(args.check, args.recalculate), ensure_ascii=False))
    if not args.generate and not args.check:
        parser.error("use --generate or --check")

if __name__ == "__main__":
    main()
