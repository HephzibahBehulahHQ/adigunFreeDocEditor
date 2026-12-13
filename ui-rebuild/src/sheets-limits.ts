/** Existing bounded Sheets profile only. Address extent and storage count are separate. */
export const sheetGridLimits=Object.freeze({rows:100,columns:26,storedCells:2600} as const);
/** Storage limits are not calculation-work limits or history-entry counts. */
export const sheetStorageLimits=Object.freeze({cellUnits:32767,formulaUnits:8192,sheetTextBytes:2*1024*1024,workbookTextBytes:8*1024*1024,formatCodeUnits:512,formatBytes:1024*1024} as const);
export const sheetRowAddressSource='(?:[1-9]\\d?|100)';
export const sheetColumnAddressSource='[A-Z]';
export const sheetAddressSource=sheetColumnAddressSource+sheetRowAddressSource;
export const sheetAddressPattern=new RegExp('^'+sheetAddressSource+'$');
export const sheetCellPattern=new RegExp('^('+sheetColumnAddressSource+')('+sheetRowAddressSource+')$');
export const sheetBoundsLabel='A1–Z100';
export const sheetLastAddress='Z100';
export const sheetColumnPattern=new RegExp('^'+sheetColumnAddressSource+'$');
export const sheetLastColumn='Z';
/** CSV transport bytes remain distinct from raw workbook text accounting. */
export const sheetCsvByteLimit=2*1024*1024;
