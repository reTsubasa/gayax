export const UI_ICON_SCHEMA = 1;
export const UI_ICON_ATLAS_SIZE = 320;
export const UI_ICON_CELL_PIXELS = 32;
export const UI_ICON_COLUMNS = 10;
export const UI_ICON_ROWS = 10;
export const UI_ICON_NO_ICON_CODES = Object.freeze([0, 0x10000]);

export const UI_ICON_GROUPS = Object.freeze([
  Object.freeze({
    group: 1,
    key: 'item',
    label: '物品',
    sheets: Object.freeze({
      1: 'item01.png',
      2: 'item02.png',
      3: 'item03.PNG',
      4: 'item04.PNG',
    }),
  }),
  Object.freeze({
    group: 2,
    key: 'armor',
    label: '防具',
    sheets: Object.freeze({
      1: 'armor01.png',
      2: 'armor02.png',
      3: 'armor03.png',
    }),
  }),
  Object.freeze({
    group: 3,
    key: 'weapon',
    label: '武器',
    sheets: Object.freeze({
      1: 'wepon01.png',
      2: 'wepon02.PNG',
    }),
  }),
  Object.freeze({
    group: 4,
    key: 'skill',
    label: '技能',
    sheets: Object.freeze({
      1: 'spell01.png',
      2: 'spell02.png',
      3: 'spell03.png',
      4: 'spell04.png',
    }),
  }),
]);

export const UI_ICON_SHEET_SPECS = Object.freeze(
  UI_ICON_GROUPS.flatMap((groupDefinition) => (
    Object.entries(groupDefinition.sheets).map(([sheet, fileName]) => (
      Object.freeze({
        group: groupDefinition.group,
        groupKey: groupDefinition.key,
        groupLabel: groupDefinition.label,
        sheet: Number(sheet),
        fileName,
        sourceEntryName: `/${fileName}`,
      })
    ))
  )),
);

const UI_ICON_ATLAS_URL_PREFIX = '/api/ui-icons/atlases/';
const MAX_ICON_CODE = 0x00ffffff;

function validIconCode(value) {
  if (value === null || value === undefined || value === '') return null;
  const code = Number(value);
  if (
    !Number.isSafeInteger(code)
    || code <= 0
    || code > MAX_ICON_CODE
    || UI_ICON_NO_ICON_CODES.includes(code)
  ) {
    return null;
  }
  return code;
}

function roundPercent(value) {
  return Number(value.toFixed(4));
}

export function decodeUiIconCode(value) {
  const iconCode = validIconCode(value);
  if (iconCode === null) return null;

  const group = (iconCode >>> 16) & 0xff;
  const sheet = (iconCode >>> 8) & 0xff;
  const rowColumn = iconCode & 0xff;
  const row = (rowColumn >>> 4) & 0x0f;
  const column = rowColumn & 0x0f;
  const groupDefinition = UI_ICON_GROUPS.find((entry) => entry.group === group);
  const fileName = groupDefinition?.sheets?.[sheet];
  if (
    !groupDefinition
    || typeof fileName !== 'string'
    || row >= UI_ICON_ROWS
    || column >= UI_ICON_COLUMNS
  ) {
    return null;
  }

  const backgroundPositionXPercent = roundPercent(
    (column / (UI_ICON_COLUMNS - 1)) * 100,
  );
  const backgroundPositionYPercent = roundPercent(
    (row / (UI_ICON_ROWS - 1)) * 100,
  );
  return Object.freeze({
    iconCode,
    iconCodeHex: `0x${iconCode.toString(16).padStart(6, '0')}`,
    group,
    groupKey: groupDefinition.key,
    groupLabel: groupDefinition.label,
    sheet,
    row,
    column,
    fileName,
    url: `${UI_ICON_ATLAS_URL_PREFIX}${encodeURIComponent(fileName)}`,
    atlasWidth: UI_ICON_ATLAS_SIZE,
    atlasHeight: UI_ICON_ATLAS_SIZE,
    columns: UI_ICON_COLUMNS,
    rows: UI_ICON_ROWS,
    cellPixels: UI_ICON_CELL_PIXELS,
    backgroundSize: `${UI_ICON_COLUMNS * 100}% ${UI_ICON_ROWS * 100}%`,
    backgroundPosition:
      `${backgroundPositionXPercent}% ${backgroundPositionYPercent}%`,
    backgroundPositionXPercent,
    backgroundPositionYPercent,
  });
}
