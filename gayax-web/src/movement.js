export const PLAYER_MOVE_SPEED_SOURCE = Object.freeze({
  table: 'hp_run_speed.txt',
  tableBytes: 1052,
  tableSha256: '6aa1208e5ff81d5863f1e8daf26f3da02105b690350dc1907178b78596336b03',
  decompiledGetter: '0x08121324 get_hp_run_speed_table_value',
  decompiledRecalculator: '0x080c20b8 spawn_change_modspeed',
  semantics: 'PC speed = table[HP percent], with 100-10% and 70-20% interpolation performed by the client transform',
});

export const PC_RUN_SPEED_BY_HP_PERCENT = Object.freeze([
  ...Array(10).fill(50),
  ...Array(10).fill(70),
  ...Array(10).fill(84),
  ...Array(70).fill(100),
]);

export const NPC_RUN_SPEED_BY_HP_PERCENT = Object.freeze([
  ...Array(10).fill(30),
  ...Array(10).fill(50),
  ...Array(10).fill(70),
  ...Array(10).fill(83),
  ...Array(60).fill(100),
]);

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function hpPercentForRunSpeed(hp, maxHp) {
  const current = Number(hp);
  const maximum = Number(maxHp);
  if (!Number.isFinite(current) || !Number.isFinite(maximum) || maximum <= 0) {
    return 100;
  }
  const lostPercent = Math.round(100 * (maximum - current) / maximum);
  return clamp(100 - lostPercent, 1, 100);
}

export function runSpeedTableValue({
  hpPercent,
  npc = false,
} = {}) {
  const normalized = clamp(
    Number.isFinite(Number(hpPercent)) ? Math.trunc(Number(hpPercent)) : 100,
    1,
    100,
  );
  const table = npc
    ? NPC_RUN_SPEED_BY_HP_PERCENT
    : PC_RUN_SPEED_BY_HP_PERCENT;
  return table[normalized - 1];
}

export function resolvePlayerMoveSpeed({
  hp,
  maxHp,
  baseSpeed = 100,
} = {}) {
  const maximumSpeed = Number(baseSpeed);
  const safeBaseSpeed = Number.isFinite(maximumSpeed) && maximumSpeed > 0
    ? maximumSpeed
    : 100;
  const hpPercent = hpPercentForRunSpeed(hp, maxHp);
  const tableSpeed = runSpeedTableValue({ hpPercent });
  return Math.max(
    1,
    Math.round(safeBaseSpeed * (tableSpeed / 100)),
  );
}
