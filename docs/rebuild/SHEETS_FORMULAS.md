# Spreadsheet arithmetic profile

The fresh Sheets evaluator supports A1–Z100 cell references; +, -, *, /, ^, unary signs, percentages and parentheses; SUM/AVERAGE/COUNT/MIN/MAX with ranges, references and numeric expressions; ABS and ROUND. Changes recalculate dependent cells. Formulas remain raw editable strings in native saves and CSV; CSV consumers decide whether to evaluate them. This is not XLSX support.

Numeric results retain up to 15 significant digits. Unary signs bind before exponentiation, and powers associate right to left. Existing reversed ranges, ignored heading/empty aggregate cells and empty aggregate results are retained. Empty scalar cells act as zero; text arithmetic, division by zero, invalid references, nonfinite results, cycles and unsupported syntax return visible errors. Formula text is bounded to 4096 characters; nested syntax/dependencies and evaluation work are capped. Expressions never run as JavaScript and cannot call networks or external workbooks.

Other Excel functions, string/comparison expressions, cross-sheet references, named ranges, absolute-reference syntax and complete WPS/Excel compatibility remain open.
