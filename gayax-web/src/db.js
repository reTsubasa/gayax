import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';

import { AppError } from './errors.js';

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function hashPassword(password, salt) {
  return scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password, salt, expectedHex) {
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function mapUser(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
  };
}

function parseLearnedSkills(raw) {
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .map((entry) => {
        if (Number.isSafeInteger(Number(entry))) {
          return { skillId: Number(entry), level: 1 };
        }
        const skillId = Number(entry?.skillId ?? entry?.id);
        const level = Number(entry?.level ?? 1);
        if (!Number.isSafeInteger(skillId) || skillId < 1) {
          return null;
        }
        return {
          skillId,
          level: Number.isSafeInteger(level) && level > 0 ? level : 1,
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

function parseQuestProgress(raw) {
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

function parseSkillCooldowns(raw) {
  if (!raw) {
    return {};
  }
  let parsed;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return {};
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  const result = {};
  for (const [key, rawValue] of Object.entries(parsed)) {
    const numericKey = Number(key);
    const value = Number(rawValue);
    if (
      !/^[1-9]\d*$/.test(key)
      || !Number.isSafeInteger(numericKey)
      || numericKey < 1
      || !Number.isFinite(value)
      || value <= 0
    ) {
      continue;
    }
    result[key] = value;
  }
  return result;
}

function mapCharacterQuest(row) {
  if (!row) {
    return null;
  }
  return {
    questId: row.quest_id,
    status: row.status,
    progress: parseQuestProgress(row.progress_json),
    acceptedAt: row.accepted_at,
    updatedAt: row.updated_at,
    readyAt: row.ready_at ?? null,
    rewardedAt: row.rewarded_at ?? null,
  };
}

function mapCharacter(row) {
  if (!row) {
    return null;
  }
  let initialState = null;
  if (row.initial_state_json) {
    try {
      initialState = JSON.parse(row.initial_state_json);
    } catch {
      initialState = null;
    }
  }
  const hasImportedCreation = initialState !== null;
  return {
    id: row.id,
    userId: row.user_id,
    isGm: row.is_gm === 1,
    worldId: row.world_id,
    name: row.name,
    color: row.color,
    raceId: hasImportedCreation ? row.race_id : null,
    classId: hasImportedCreation ? row.class_id : null,
    genderId: hasImportedCreation ? row.gender_id : null,
    creationSource: hasImportedCreation ? 'gayax-character-init' : 'legacy-web-profile',
    x: row.x,
    y: row.y,
    level: row.level,
    xp: row.xp,
    skillXp: row.skill_xp ?? 0,
    skillXpPortion: row.skill_xp_portion ?? 40,
    hp: row.hp,
    maxHp: row.max_hp,
    mp: row.mp,
    maxMp: row.max_mp,
    sp: row.sp,
    maxSp: row.max_sp,
    gold: row.gold,
    skillPoints: row.skill_points ?? 0,
    learnedSkills: parseLearnedSkills(row.learned_skills_json),
    skillCooldowns: parseSkillCooldowns(row.skill_cooldowns_json),
    version: row.version,
    savedAt: row.saved_at,
    createdAt: row.created_at,
    initialState,
  };
}

export class GameDatabase {
  constructor(dbPath) {
    if (dbPath !== ':memory:') {
      mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
    if (dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;');
    }
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE COLLATE NOCASE,
        display_name TEXT NOT NULL,
        password_salt TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        disabled INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS auth_sessions (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        revoked_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS tickets (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
        world_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        redeemed_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS characters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        world_id TEXT NOT NULL,
        name TEXT NOT NULL COLLATE NOCASE,
        color TEXT NOT NULL,
        race_id INTEGER NOT NULL DEFAULT 1,
        class_id INTEGER NOT NULL DEFAULT 1,
        gender_id INTEGER NOT NULL DEFAULT 1,
        x REAL NOT NULL,
        y REAL NOT NULL,
        level INTEGER NOT NULL DEFAULT 1,
        xp INTEGER NOT NULL DEFAULT 0,
        skill_xp INTEGER NOT NULL DEFAULT 0,
        skill_xp_portion INTEGER NOT NULL DEFAULT 40,
        hp INTEGER NOT NULL DEFAULT 100,
        max_hp INTEGER NOT NULL DEFAULT 100,
        mp INTEGER NOT NULL DEFAULT 0,
        max_mp INTEGER NOT NULL DEFAULT 0,
        sp INTEGER NOT NULL DEFAULT 0,
        max_sp INTEGER NOT NULL DEFAULT 0,
        gold INTEGER NOT NULL DEFAULT 0,
        skill_points INTEGER NOT NULL DEFAULT 1,
        learned_skills_json TEXT NOT NULL DEFAULT '[]',
        skill_cooldowns_json TEXT NOT NULL DEFAULT '{}',
        initial_state_json TEXT,
        version INTEGER NOT NULL DEFAULT 1,
        saved_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        UNIQUE(world_id, name)
      );

      CREATE INDEX IF NOT EXISTS idx_characters_user_world
        ON characters(user_id, world_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_user
        ON auth_sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_tickets_expiry
        ON tickets(expires_at);

      CREATE TABLE IF NOT EXISTS chat_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        world_id TEXT NOT NULL,
        character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
        text TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS inventory_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
        item_key TEXT NOT NULL,
        quantity INTEGER NOT NULL CHECK(quantity > 0),
        slot INTEGER NOT NULL CHECK(slot >= 0),
        equipped_slot TEXT,
        instance_color INTEGER NOT NULL DEFAULT 0,
        acquired_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        UNIQUE(character_id, slot),
        UNIQUE(character_id, equipped_slot)
      );

      CREATE INDEX IF NOT EXISTS idx_inventory_character
        ON inventory_items(character_id, slot);

      CREATE TABLE IF NOT EXISTS character_quests (
        character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
        quest_id TEXT NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('active', 'ready', 'rewarded')),
        progress_json TEXT NOT NULL DEFAULT '{}',
        accepted_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        ready_at INTEGER,
        rewarded_at INTEGER,
        PRIMARY KEY (character_id, quest_id)
      );

      CREATE INDEX IF NOT EXISTS idx_character_quests_status
        ON character_quests(character_id, status);
    `);
    const existingColumns = new Set(
      this.db.prepare('PRAGMA table_info(characters)').all().map((row) => row.name),
    );
    const characterColumns = [
      ['race_id', 'INTEGER NOT NULL DEFAULT 1'],
      ['class_id', 'INTEGER NOT NULL DEFAULT 1'],
      ['gender_id', 'INTEGER NOT NULL DEFAULT 1'],
      ['mp', 'INTEGER NOT NULL DEFAULT 0'],
      ['max_mp', 'INTEGER NOT NULL DEFAULT 0'],
      ['sp', 'INTEGER NOT NULL DEFAULT 0'],
      ['max_sp', 'INTEGER NOT NULL DEFAULT 0'],
      ['skill_points', 'INTEGER NOT NULL DEFAULT 1'],
      ['is_gm', 'INTEGER NOT NULL DEFAULT 0 CHECK (is_gm IN (0, 1))'],
      ['skill_xp', 'INTEGER NOT NULL DEFAULT 0'],
      ['skill_xp_portion', 'INTEGER NOT NULL DEFAULT 40'],
      ['learned_skills_json', "TEXT NOT NULL DEFAULT '[]'"],
      ['skill_cooldowns_json', "TEXT NOT NULL DEFAULT '{}'"],
      ['initial_state_json', 'TEXT'],
    ];
    for (const [name, definition] of characterColumns) {
      if (!existingColumns.has(name)) {
        this.db.exec(`ALTER TABLE characters ADD COLUMN ${name} ${definition}`);
      }
    }
    const inventoryColumns = new Set(
      this.db.prepare('PRAGMA table_info(inventory_items)').all().map((row) => row.name),
    );
    if (!inventoryColumns.has('instance_color')) {
      this.db.exec(
        'ALTER TABLE inventory_items ADD COLUMN instance_color INTEGER NOT NULL DEFAULT 0',
      );
    }
    const importedCharacters = this.db
      .prepare(
        `SELECT id, initial_state_json, learned_skills_json
         FROM characters
         WHERE initial_state_json IS NOT NULL`,
      )
      .all();
    const backfillLearnedSkills = this.db.prepare(
      'UPDATE characters SET learned_skills_json = ? WHERE id = ?',
    );
    for (const row of importedCharacters) {
      if (parseLearnedSkills(row.learned_skills_json).length > 0) {
        continue;
      }
      let initialState;
      try {
        initialState = JSON.parse(row.initial_state_json);
      } catch {
        continue;
      }
      const skillIds = Array.isArray(initialState?.skillIds)
        ? initialState.skillIds.filter((skillId) => Number.isSafeInteger(Number(skillId)))
        : [];
      if (skillIds.length > 0) {
        backfillLearnedSkills.run(
          JSON.stringify(skillIds.map((skillId) => ({
            skillId: Number(skillId),
            level: 1,
          }))),
          row.id,
        );
      }
    }
  }

  registerUser({ username, displayName, password }) {
    const existing = this.db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existing) {
      throw new AppError(409, 'USERNAME_TAKEN', '这个账号名已被使用');
    }

    const salt = randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt);
    const now = Date.now();
    try {
      const result = this.db
        .prepare(
          `INSERT INTO users (username, display_name, password_salt, password_hash, created_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .run(username, displayName, salt, hash, now);
      return {
        id: Number(result.lastInsertRowid),
        username,
        displayName,
      };
    } catch (error) {
      if (String(error.message).includes('UNIQUE')) {
        throw new AppError(409, 'USERNAME_TAKEN', '这个账号名已被使用');
      }
      throw error;
    }
  }

  loginUser(username, password) {
    const row = this.db
      .prepare(
        `SELECT id, username, display_name, password_salt, password_hash, disabled
         FROM users WHERE username = ?`,
      )
      .get(username);

    if (!row) {
      const decoySalt = Buffer.alloc(16, 0x5a);
      scryptSync(password, decoySalt, 64);
      throw new AppError(401, 'INVALID_CREDENTIALS', '账号或密码错误');
    }
    if (!verifyPassword(password, row.password_salt, row.password_hash)) {
      throw new AppError(401, 'INVALID_CREDENTIALS', '账号或密码错误');
    }
    if (row.disabled) {
      throw new AppError(403, 'ACCOUNT_DISABLED', '账号已停用');
    }
    return mapUser(row);
  }

  createSession(userId, ttlMs) {
    const token = randomBytes(32).toString('base64url');
    const now = Date.now();
    const expiresAt = now + ttlMs;
    this.db
      .prepare(
        `INSERT INTO auth_sessions (token_hash, user_id, created_at, expires_at)
         VALUES (?, ?, ?, ?)`,
      )
      .run(sha256(token), userId, now, expiresAt);
    return { token, expiresAt };
  }

  getSession(token) {
    if (!token) {
      return null;
    }
    const now = Date.now();
    const row = this.db
      .prepare(
        `SELECT s.expires_at, u.id, u.username, u.display_name
         FROM auth_sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ? AND u.disabled = 0`,
      )
      .get(sha256(token), now);
    if (!row) {
      return null;
    }
    return {
      user: mapUser(row),
      expiresAt: row.expires_at,
    };
  }

  revokeSession(token) {
    if (!token) {
      return false;
    }
    const result = this.db
      .prepare(
        `UPDATE auth_sessions SET revoked_at = ?
         WHERE token_hash = ? AND revoked_at IS NULL`,
      )
      .run(Date.now(), sha256(token));
    return result.changes > 0;
  }

  listCharacters(userId, worldId = null) {
    const rows = worldId
      ? this.db
          .prepare(
            `SELECT * FROM characters
             WHERE user_id = ? AND world_id = ? ORDER BY created_at ASC, id ASC`,
          )
          .all(userId, worldId)
      : this.db
          .prepare(
            `SELECT * FROM characters
             WHERE user_id = ? ORDER BY created_at ASC, id ASC`,
          )
          .all(userId);
    return rows.map(mapCharacter);
  }

  createCharacter({
    userId,
    worldId,
    name,
    color,
    spawn,
    maxPerWorld,
    initialization = null,
    inventorySlots = 24,
  }) {
    const now = Date.now();
    const resources = initialization?.resources ?? {};
    const maxHp = Number.isSafeInteger(resources.hp) ? resources.hp : 100;
    const maxMp = Number.isSafeInteger(resources.mp) ? resources.mp : 0;
    const maxSp = Number.isSafeInteger(resources.sp) ? resources.sp : 0;
    const skillPoints = Number.isSafeInteger(initialization?.skillPoints)
      ? Math.max(0, initialization.skillPoints)
      : 1;
    const learnedSkills = Array.isArray(initialization?.skillIds)
      ? initialization.skillIds
        .map((skillId) => Number(skillId))
        .filter((skillId) => Number.isSafeInteger(skillId) && skillId > 0)
        .map((skillId) => ({ skillId, level: 1 }))
      : [];
    const raceId = Number(initialization?.raceId ?? 1);
    const classId = Number(initialization?.classId ?? 1);
    const genderId = Number(initialization?.genderId ?? 1);
    const initialItems = Array.isArray(initialization?.defaultItems)
      ? initialization.defaultItems
      : [];
    if (initialItems.length > inventorySlots) {
      throw new AppError(409, 'INVENTORY_FULL', '初始物品超过背包容量');
    }
    const initialStateJson = initialization
      ? JSON.stringify({
          schema: 1,
          raceId,
          classId,
          genderId,
          realmId: initialization.realmId ?? null,
          origin: initialization.origin ?? null,
          resources: { hp: maxHp, mp: maxMp, sp: maxSp },
          baseStats: initialization.baseStats ?? null,
          statAllocation: initialization.statAllocation ?? null,
          stats: initialization.stats ?? null,
          resourceFormula: initialization.resourceFormula ?? null,
          skillIds: initialization.skillIds ?? [],
          skillPoints,
          spellbook: initialization.spellbook ?? null,
          shortcut: initialization.shortcut ?? null,
          factionGroup: initialization.factionGroup ?? 1,
          factionRelations: initialization.factionRelations ?? [],
        })
      : null;
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const count = this.db
        .prepare(
          `SELECT COUNT(*) AS count
           FROM characters
           WHERE user_id = ? AND world_id = ? AND initial_state_json IS NOT NULL`,
        )
        .get(userId, worldId).count;
      if (count >= maxPerWorld) {
        throw new AppError(409, 'CHARACTER_LIMIT', '这个服务器最多创建 3 个角色');
      }
      const duplicate = this.db
        .prepare('SELECT id FROM characters WHERE world_id = ? AND name = ?')
        .get(worldId, name);
      if (duplicate) {
        throw new AppError(409, 'CHARACTER_NAME_TAKEN', '这个角色名已被使用');
      }

      const result = this.db
        .prepare(
          `INSERT INTO characters
           (user_id, world_id, name, color, race_id, class_id, gender_id,
            x, y, level, xp, hp, max_hp, mp, max_mp, sp, max_sp, gold,
            skill_points, learned_skills_json, initial_state_json, saved_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`,
        )
        .run(
          userId,
          worldId,
          name,
          color,
          raceId,
          classId,
          genderId,
          spawn.x,
          spawn.y,
          maxHp,
          maxHp,
          maxMp,
          maxMp,
          maxSp,
          maxSp,
          skillPoints,
          JSON.stringify(learnedSkills),
          initialStateJson,
          now,
          now,
        );
      const characterId = Number(result.lastInsertRowid);
      if (initialItems.length > 0) {
        const equippedQueues = new Map();
        for (const [equippedSlot, rawItemId] of Object.entries(initialization.equipped ?? {})) {
          const itemId = Number(rawItemId);
          const queue = equippedQueues.get(itemId) ?? [];
          queue.push(equippedSlot);
          equippedQueues.set(itemId, queue);
        }
        const insertItem = this.db.prepare(
          `INSERT INTO inventory_items
           (character_id, item_key, quantity, slot, equipped_slot, acquired_at, updated_at)
           VALUES (?, ?, 1, ?, ?, ?, ?)`,
        );
        for (const [slot, item] of initialItems.entries()) {
          const itemId = Number(item?.itemId);
          if (!Number.isSafeInteger(itemId) || itemId < 1) {
            throw new Error('初始物品编号无效');
          }
          const equippedSlot = equippedQueues.get(itemId)?.shift() ?? null;
          insertItem.run(characterId, String(itemId), slot, equippedSlot, now, now);
        }
        const unmatchedEquipped = Array.from(equippedQueues.values())
          .some((queue) => queue.length > 0);
        if (unmatchedEquipped) {
          throw new Error('初始装备槽位缺少对应物品实例');
        }
      }
      const character = this.db
        .prepare('SELECT * FROM characters WHERE id = ?')
        .get(characterId);
      this.db.exec('COMMIT');
      return mapCharacter(character);
    } catch (error) {
      this.db.exec('ROLLBACK');
      if (String(error.message).includes('UNIQUE')) {
        throw new AppError(409, 'CHARACTER_NAME_TAKEN', '这个角色名已被使用');
      }
      throw error;
    }
  }

  issueTicket({ userId, characterId, worldId, ttlMs }) {
    const character = this.db
      .prepare('SELECT * FROM characters WHERE id = ? AND user_id = ?')
      .get(characterId, userId);
    if (!character) {
      throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
    }
    if (character.world_id !== worldId) {
      throw new AppError(400, 'WRONG_WORLD', '角色不属于所选服务器');
    }

    const ticket = randomBytes(32).toString('base64url');
    const now = Date.now();
    const expiresAt = now + ttlMs;
    this.db
      .prepare(
        `INSERT INTO tickets
         (token_hash, user_id, character_id, world_id, created_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(sha256(ticket), userId, characterId, worldId, now, expiresAt);
    return { ticket, expiresAt };
  }

  redeemTicket(ticket, { validateCharacter } = {}) {
    if (!ticket) {
      throw new AppError(401, 'TICKET_INVALID', '入场票据无效');
    }
    const now = Date.now();
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const row = this.db
        .prepare(
          `SELECT t.token_hash, t.expires_at, t.redeemed_at, t.world_id,
                  u.id AS user_id, u.username, u.display_name, u.disabled,
                  c.*
           FROM tickets t
           JOIN users u ON u.id = t.user_id
           JOIN characters c ON c.id = t.character_id
           WHERE t.token_hash = ?`,
        )
        .get(sha256(ticket));

      if (!row) {
        throw new AppError(401, 'TICKET_INVALID', '入场票据无效');
      }
      if (row.redeemed_at) {
        throw new AppError(409, 'TICKET_USED', '入场票据已使用');
      }
      if (row.expires_at <= now) {
        throw new AppError(401, 'TICKET_EXPIRED', '入场票据已过期');
      }
      if (row.disabled) {
        throw new AppError(403, 'ACCOUNT_DISABLED', '账号已停用');
      }

      const character = mapCharacter(row);
      character.worldId = row.world_id;
      if (typeof validateCharacter === 'function') {
        validateCharacter(character);
      }
      const update = this.db
        .prepare(
          `UPDATE tickets SET redeemed_at = ?
           WHERE token_hash = ? AND redeemed_at IS NULL`,
        )
        .run(now, row.token_hash);
      if (update.changes !== 1) {
        throw new AppError(409, 'TICKET_USED', '入场票据已使用');
      }
      const user = {
        id: row.user_id,
        username: row.username,
        displayName: row.display_name,
      };
      this.db.exec('COMMIT');
      return { user, character };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  saveCharacterPosition(characterId, x, y) {
    this.db
      .prepare(
        `UPDATE characters
         SET x = ?, y = ?, version = version + 1, saved_at = ?
         WHERE id = ?`,
      )
      .run(x, y, Date.now(), characterId);
  }

  getCharacter(characterId, userId = null) {
    const row = userId === null
      ? this.db.prepare('SELECT * FROM characters WHERE id = ?').get(characterId)
      : this.db
        .prepare('SELECT * FROM characters WHERE id = ? AND user_id = ?')
        .get(characterId, userId);
    return mapCharacter(row);
  }

  saveCharacterSpellbook(characterId, spellbook) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const row = this.db
        .prepare('SELECT initial_state_json FROM characters WHERE id = ?')
        .get(characterId);
      if (!row) {
        throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
      }
      let initialState = {};
      if (row.initial_state_json) {
        try {
          const parsed = JSON.parse(row.initial_state_json);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            initialState = parsed;
          }
        } catch {
          initialState = {};
        }
      }
      initialState.spellbook = spellbook;
      this.db
        .prepare(
          `UPDATE characters
           SET initial_state_json = ?, version = version + 1, saved_at = ?
           WHERE id = ?`,
        )
        .run(JSON.stringify(initialState), Date.now(), characterId);
      this.db.exec('COMMIT');
      return this.getCharacter(characterId);
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  deleteCharacter(characterId, userId) {
    const result = this.db
      .prepare('DELETE FROM characters WHERE id = ? AND user_id = ?')
      .run(characterId, userId);
    return result.changes === 1;
  }

  saveCharacterRuntime(characterId, state) {
    const skillXp = Number.isSafeInteger(state.skillXp)
      ? Math.max(0, state.skillXp)
      : null;
    const skillXpPortion = Number.isSafeInteger(state.skillXpPortion)
      ? Math.min(100, Math.max(0, state.skillXpPortion))
      : null;
    const skillCooldowns = state.skillCooldowns === undefined
      ? null
      : JSON.stringify(parseSkillCooldowns(state.skillCooldowns));
    this.db
      .prepare(
        `UPDATE characters
         SET world_id = ?, x = ?, y = ?, hp = ?, max_hp = ?, mp = ?, max_mp = ?,
             sp = ?, max_sp = ?, level = ?, xp = ?, gold = ?, skill_points = ?,
             skill_xp = COALESCE(?, skill_xp),
             skill_xp_portion = COALESCE(?, skill_xp_portion),
             skill_cooldowns_json = COALESCE(?, skill_cooldowns_json),
             learned_skills_json = ?, version = version + 1, saved_at = ?
         WHERE id = ?`,
      )
      .run(
        String(state.worldId),
        state.x,
        state.y,
        state.hp,
        state.maxHp,
        state.mp,
        state.maxMp,
        state.sp,
        state.maxSp,
        state.level,
        state.xp,
        state.gold,
        state.skillPoints,
        skillXp,
        skillXpPortion,
        skillCooldowns,
        JSON.stringify(state.learnedSkills ?? []),
        Date.now(),
        characterId,
      );
  }

  teleportCharacter(characterId, { worldId, x, y }) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = this.db
        .prepare(
          `UPDATE characters
           SET world_id = ?, x = ?, y = ?, version = version + 1, saved_at = ?
           WHERE id = ?`,
        )
        .run(String(worldId), x, y, Date.now(), characterId);
      if (result.changes !== 1) {
        throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
      }
      this.db.exec('COMMIT');
      return this.getCharacter(characterId);
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  spendSkillPoint(characterId, expectedSkillPoints, learnedSkills, spellbook = null) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const row = this.db
        .prepare(
          'SELECT skill_points, initial_state_json FROM characters WHERE id = ?',
        )
        .get(characterId);
      if (!row) {
        throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
      }
      if (row.skill_points !== expectedSkillPoints || row.skill_points < 1) {
        throw new AppError(409, 'SKILL_POINT_CHANGED', '技能点已发生变化，请重试');
      }
      let initialStateJson = row.initial_state_json;
      if (spellbook && row.initial_state_json) {
        try {
          const parsed = JSON.parse(row.initial_state_json);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            parsed.spellbook = spellbook;
            initialStateJson = JSON.stringify(parsed);
          }
        } catch {
          initialStateJson = row.initial_state_json;
        }
      }
      this.db
        .prepare(
          `UPDATE characters
           SET skill_points = skill_points - 1, learned_skills_json = ?,
               initial_state_json = ?, version = version + 1, saved_at = ?
           WHERE id = ?`,
        )
        .run(
          JSON.stringify(learnedSkills),
          initialStateJson,
          Date.now(),
          characterId,
        );
      this.db.exec('COMMIT');
      return this.getCharacter(characterId);
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  saveCharacterState(characterId, state) {
    this.db
      .prepare(
        `UPDATE characters
         SET x = ?, y = ?, hp = ?, max_hp = ?, level = ?, xp = ?, gold = ?,
             version = version + 1, saved_at = ?
         WHERE id = ?`,
      )
      .run(
        state.x,
        state.y,
        state.hp,
        state.maxHp,
        state.level,
        state.xp,
        state.gold,
        Date.now(),
        characterId,
      );
  }

  awardProgress(characterId, { xp, gold, xpForNextLevel }) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const row = this.db
        .prepare('SELECT level, xp, gold FROM characters WHERE id = ?')
        .get(characterId);
      if (!row) {
        throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
      }
      let level = row.level;
      let totalXp = row.xp + xp;
      let leveledUp = false;
      while (totalXp >= xpForNextLevel(level)) {
        totalXp -= xpForNextLevel(level);
        level += 1;
        leveledUp = true;
      }
      const goldTotal = row.gold + gold;
      this.db
        .prepare(
          `UPDATE characters
           SET level = ?, xp = ?, gold = ?, version = version + 1, saved_at = ?
           WHERE id = ?`,
        )
        .run(level, totalXp, goldTotal, Date.now(), characterId);
      this.db.exec('COMMIT');
      return {
        level,
        xp: totalXp,
        gold: goldTotal,
        leveledUp,
      };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  getInventory(characterId) {
    return this.db
      .prepare(
        `SELECT id, character_id, item_key, quantity, slot, equipped_slot,
                instance_color,
                acquired_at, updated_at
         FROM inventory_items
         WHERE character_id = ?
         ORDER BY slot ASC, id ASC`,
      )
      .all(characterId);
  }

  getCharacterQuests(characterId) {
    return this.db
      .prepare(
        `SELECT quest_id, status, progress_json, accepted_at, updated_at,
                ready_at, rewarded_at
         FROM character_quests
         WHERE character_id = ?
         ORDER BY quest_id ASC`,
      )
      .all(characterId)
      .map(mapCharacterQuest);
  }

  acceptQuest(characterId, { questId, progress = {}, now = Date.now() } = {}) {
    const normalizedQuestId = typeof questId === 'string' ? questId.trim() : '';
    if (!normalizedQuestId) {
      throw new AppError(400, 'INVALID_QUEST_ID', '任务编号无效');
    }
    if (!progress || typeof progress !== 'object' || Array.isArray(progress)) {
      throw new AppError(400, 'INVALID_QUEST_PROGRESS', '任务进度格式无效');
    }
    if (!Number.isSafeInteger(now) || now < 0) {
      throw new AppError(400, 'INVALID_TIMESTAMP', '任务时间无效');
    }

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const character = this.db
        .prepare('SELECT id FROM characters WHERE id = ?')
        .get(characterId);
      if (!character) {
        throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
      }
      const existing = this.db
        .prepare(
          `SELECT quest_id, status, progress_json, accepted_at, updated_at,
                  ready_at, rewarded_at
           FROM character_quests
           WHERE character_id = ? AND quest_id = ?`,
        )
        .get(characterId, normalizedQuestId);
      if (existing) {
        if (existing.status === 'rewarded') {
          throw new AppError(409, 'QUEST_ALREADY_REWARDED', '任务奖励已领取');
        }
        throw new AppError(409, 'QUEST_ALREADY_ACCEPTED', '任务已经接取');
      }
      this.db
        .prepare(
          `INSERT INTO character_quests
           (character_id, quest_id, status, progress_json, accepted_at, updated_at)
           VALUES (?, ?, 'active', ?, ?, ?)`,
        )
        .run(
          characterId,
          normalizedQuestId,
          JSON.stringify(progress),
          now,
          now,
        );
      const row = this.db
        .prepare(
          `SELECT quest_id, status, progress_json, accepted_at, updated_at,
                  ready_at, rewarded_at
           FROM character_quests
           WHERE character_id = ? AND quest_id = ?`,
        )
        .get(characterId, normalizedQuestId);
      this.db.exec('COMMIT');
      return {
        quest: mapCharacterQuest(row),
        quests: this.getCharacterQuests(characterId),
      };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  addInventoryItemsInTransaction(characterId, additions, definitions, maxSlots) {
    const now = Date.now();
    const rows = this.db
        .prepare(
          `SELECT id, item_key, quantity, slot, instance_color
           FROM inventory_items WHERE character_id = ? ORDER BY slot ASC`,
        )
        .all(characterId);
    const usedSlots = new Set(rows.map((row) => row.slot));

    const firstFreeSlot = () => {
      for (let slot = 0; slot < maxSlots; slot += 1) {
        if (!usedSlots.has(slot)) {
          usedSlots.add(slot);
          return slot;
        }
      }
      throw new AppError(409, 'INVENTORY_FULL', '背包已满');
    };

    for (const addition of additions) {
      const definition = definitions[addition.itemKey];
      if (!definition) {
        throw new AppError(400, 'UNKNOWN_ITEM', '未知物品');
      }
      let remaining = addition.quantity;
      if (!Number.isSafeInteger(remaining) || remaining < 1) {
        throw new AppError(400, 'INVALID_ITEM_QUANTITY', '物品数量无效');
      }

      if (definition.stackable) {
        for (const row of rows) {
          if (row.item_key !== addition.itemKey || row.quantity >= definition.maxStack) {
            continue;
          }
          const moved = Math.min(definition.maxStack - row.quantity, remaining);
          row.quantity += moved;
          remaining -= moved;
          this.db
            .prepare(
              'UPDATE inventory_items SET quantity = ?, updated_at = ? WHERE id = ?',
            )
            .run(row.quantity, now, row.id);
          if (remaining === 0) {
            break;
          }
        }
      }

      while (remaining > 0) {
        const stack = definition.stackable
          ? Math.min(definition.maxStack, remaining)
          : 1;
        const slot = firstFreeSlot();
        const result = this.db
          .prepare(
            `INSERT INTO inventory_items
             (character_id, item_key, quantity, slot, equipped_slot, acquired_at, updated_at)
             VALUES (?, ?, ?, ?, NULL, ?, ?)`,
          )
          .run(characterId, addition.itemKey, stack, slot, now, now);
        rows.push({
          id: Number(result.lastInsertRowid),
          item_key: addition.itemKey,
          quantity: stack,
          slot,
          instance_color: 0,
        });
        remaining -= stack;
        if (!definition.stackable && remaining > 0) {
          throw new AppError(400, 'INVALID_ITEM_QUANTITY', '非堆叠物品数量必须为 1');
        }
      }
    }
    return this.getInventory(characterId);
  }

  addInventoryItems(characterId, additions, definitions, maxSlots) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const inventory = this.addInventoryItemsInTransaction(
        characterId,
        additions,
        definitions,
        maxSlots,
      );
      this.db.exec('COMMIT');
      return inventory;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  setInventoryItemInstanceColor(
    characterId,
    inventoryItemId,
    instanceColor,
    now = Date.now(),
  ) {
    const color = Number(instanceColor);
    if (!Number.isInteger(color) || color < 0 || color > 0x3f) {
      throw new AppError(400, 'INVALID_INSTANCE_COLOR', '物品实例颜色索引必须是 0–63');
    }
    const result = this.db
      .prepare(
        `UPDATE inventory_items
         SET instance_color = ?, updated_at = ?
         WHERE id = ? AND character_id = ?`,
      )
      .run(color, now, inventoryItemId, characterId);
    if (result.changes === 0) {
      throw new AppError(404, 'INVENTORY_ITEM_NOT_FOUND', '背包物品不存在');
    }
    return this.getInventory(characterId)
      .find((row) => row.id === Number(inventoryItemId)) ?? null;
  }

  updateCharacterRuntimeInTransaction(characterId, state, now) {
    const skillXp = Number.isSafeInteger(state.skillXp)
      ? Math.max(0, state.skillXp)
      : null;
    const skillXpPortion = Number.isSafeInteger(state.skillXpPortion)
      ? Math.min(100, Math.max(0, state.skillXpPortion))
      : null;
    const skillCooldowns = state.skillCooldowns === undefined
      ? null
      : JSON.stringify(parseSkillCooldowns(state.skillCooldowns));
    const result = this.db
      .prepare(
        `UPDATE characters
         SET world_id = ?, x = ?, y = ?, hp = ?, max_hp = ?, mp = ?, max_mp = ?,
             sp = ?, max_sp = ?, level = ?, xp = ?, gold = ?, skill_points = ?,
             skill_xp = COALESCE(?, skill_xp),
             skill_xp_portion = COALESCE(?, skill_xp_portion),
             skill_cooldowns_json = COALESCE(?, skill_cooldowns_json),
             learned_skills_json = ?, version = version + 1, saved_at = ?
         WHERE id = ?`,
      )
      .run(
        String(state.worldId),
        state.x,
        state.y,
        state.hp,
        state.maxHp,
        state.mp,
        state.maxMp,
        state.sp,
        state.maxSp,
        state.level,
        state.xp,
        state.gold,
        state.skillPoints,
        skillXp,
        skillXpPortion,
        skillCooldowns,
        JSON.stringify(state.learnedSkills ?? []),
        now,
        characterId,
      );
    if (result.changes !== 1) {
      throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
    }
  }

  applyCombatReward(
    characterId,
    state,
    additions,
    definitions,
    maxSlots,
    questUpdate = null,
  ) {
    const now = Date.now();
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.updateCharacterRuntimeInTransaction(characterId, state, now);
      const inventory = additions.length > 0
        ? this.addInventoryItemsInTransaction(
            characterId,
            additions,
            definitions,
            maxSlots,
          )
        : this.getInventory(characterId);
      let quest = null;
      if (questUpdate) {
        const questId = typeof questUpdate.questId === 'string'
          ? questUpdate.questId.trim()
          : '';
        const questStatus = questUpdate.status;
        if (
          !questId
          || (questStatus !== 'active' && questStatus !== 'ready')
          || !questUpdate.progress
          || typeof questUpdate.progress !== 'object'
          || Array.isArray(questUpdate.progress)
        ) {
          throw new AppError(400, 'INVALID_QUEST_UPDATE', '任务进度更新无效');
        }
        const questNow = Number.isSafeInteger(questUpdate.now) && questUpdate.now >= 0
          ? questUpdate.now
          : now;
        const result = this.db
          .prepare(
            `UPDATE character_quests
             SET progress_json = ?, status = ?, updated_at = ?,
                 ready_at = CASE
                   WHEN ? = 'ready' THEN COALESCE(ready_at, ?)
                   ELSE ready_at
                 END
             WHERE character_id = ? AND quest_id = ? AND status = 'active'`,
          )
          .run(
            JSON.stringify(questUpdate.progress),
            questStatus,
            questNow,
            questStatus,
            questNow,
            characterId,
            questId,
          );
        if (result.changes !== 1) {
          throw new AppError(409, 'QUEST_STATE_CHANGED', '任务状态已发生变化');
        }
        const row = this.db
          .prepare(
            `SELECT quest_id, status, progress_json, accepted_at, updated_at,
                    ready_at, rewarded_at
             FROM character_quests
             WHERE character_id = ? AND quest_id = ?`,
          )
          .get(characterId, questId);
        quest = mapCharacterQuest(row);
      }
      this.db.exec('COMMIT');
      return {
        character: this.getCharacter(characterId),
        inventory,
        quest,
      };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  buyFromMerchant(
    characterId,
    {
      itemKey,
      quantity,
      unitPrice,
      definition,
      maxSlots,
      now = Date.now(),
    } = {},
  ) {
    const normalizedItemKey = typeof itemKey === 'string' ? itemKey.trim() : '';
    if (!normalizedItemKey) {
      throw new AppError(400, 'UNKNOWN_ITEM', '未知物品');
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw new AppError(400, 'INVALID_ITEM_QUANTITY', '物品数量无效');
    }
    if (!Number.isSafeInteger(unitPrice) || unitPrice < 1) {
      throw new AppError(400, 'INVALID_ITEM_PRICE', '物品价格无效');
    }
    if (!definition || typeof definition !== 'object' || Array.isArray(definition)) {
      throw new AppError(400, 'UNKNOWN_ITEM', '未知物品');
    }
    if (!Number.isSafeInteger(maxSlots) || maxSlots < 1) {
      throw new AppError(400, 'INVALID_INVENTORY_CAPACITY', '背包容量无效');
    }
    const spent = quantity * unitPrice;
    if (!Number.isSafeInteger(spent) || spent < 1) {
      throw new AppError(400, 'INVALID_ITEM_PRICE', '物品总价无效');
    }
    if (!Number.isSafeInteger(now) || now < 0) {
      throw new AppError(400, 'INVALID_TIMESTAMP', '交易时间无效');
    }

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const row = this.db
        .prepare('SELECT id, gold FROM characters WHERE id = ?')
        .get(characterId);
      if (!row) {
        throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
      }
      if (row.gold < spent) {
        throw new AppError(409, 'INSUFFICIENT_GOLD', '金币不足');
      }
      const additions = Array.from(
        { length: quantity },
        () => ({ itemKey: normalizedItemKey, quantity: 1 }),
      );
      const inventory = this.addInventoryItemsInTransaction(
        characterId,
        additions,
        {
          [normalizedItemKey]: {
            ...definition,
            stackable: false,
            maxStack: 1,
          },
        },
        maxSlots,
      );
      const gold = row.gold - spent;
      const update = this.db
        .prepare(
          `UPDATE characters
           SET gold = ?, version = version + 1, saved_at = ?
           WHERE id = ?`,
        )
        .run(gold, now, characterId);
      if (update.changes !== 1) {
        throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
      }
      this.db.exec('COMMIT');
      return {
        character: this.getCharacter(characterId),
        inventory,
        spent,
        gold,
        itemKey: normalizedItemKey,
        quantity,
      };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  sellInventoryItem(
    characterId,
    {
      inventoryItemId,
      quantity,
      unitPrice,
      now = Date.now(),
    } = {},
  ) {
    if (!Number.isSafeInteger(inventoryItemId) || inventoryItemId < 1) {
      throw new AppError(400, 'INVALID_INVENTORY_ITEM', '背包物品编号无效');
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw new AppError(400, 'INVALID_ITEM_QUANTITY', '物品数量无效');
    }
    if (!Number.isSafeInteger(unitPrice) || unitPrice < 1) {
      throw new AppError(400, 'INVALID_ITEM_PRICE', '物品价格无效');
    }
    const earned = quantity * unitPrice;
    if (!Number.isSafeInteger(earned) || earned < 1) {
      throw new AppError(400, 'INVALID_ITEM_PRICE', '物品总价无效');
    }
    if (!Number.isSafeInteger(now) || now < 0) {
      throw new AppError(400, 'INVALID_TIMESTAMP', '交易时间无效');
    }

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const character = this.db
        .prepare('SELECT id, gold FROM characters WHERE id = ?')
        .get(characterId);
      if (!character) {
        throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
      }
      const item = this.db
        .prepare(
          `SELECT id, item_key, quantity, equipped_slot
           FROM inventory_items
           WHERE id = ? AND character_id = ?`,
        )
        .get(inventoryItemId, characterId);
      if (!item) {
        throw new AppError(404, 'ITEM_NOT_FOUND', '物品不存在');
      }
      if (item.equipped_slot) {
        throw new AppError(409, 'ITEM_EQUIPPED', '已装备物品不能出售');
      }
      if (item.quantity < quantity) {
        throw new AppError(409, 'ITEM_INSUFFICIENT', '物品数量不足');
      }
      if (item.quantity === quantity) {
        this.db.prepare('DELETE FROM inventory_items WHERE id = ?').run(item.id);
      } else {
        this.db
          .prepare(
            `UPDATE inventory_items
             SET quantity = quantity - ?, updated_at = ?
             WHERE id = ?`,
          )
          .run(quantity, now, item.id);
      }
      const gold = character.gold + earned;
      const update = this.db
        .prepare(
          `UPDATE characters
           SET gold = ?, version = version + 1, saved_at = ?
           WHERE id = ?`,
        )
        .run(gold, now, characterId);
      if (update.changes !== 1) {
        throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
      }
      this.db.exec('COMMIT');
      return {
        character: this.getCharacter(characterId),
        inventory: this.getInventory(characterId),
        earned,
        gold,
        itemKey: item.item_key,
        quantity,
        inventoryItemId: item.id,
      };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  turnInQuest(
    characterId,
    {
      questId,
      state,
      now = Date.now(),
    } = {},
  ) {
    const normalizedQuestId = typeof questId === 'string' ? questId.trim() : '';
    if (!normalizedQuestId) {
      throw new AppError(400, 'INVALID_QUEST_ID', '任务编号无效');
    }
    if (!state || typeof state !== 'object') {
      throw new AppError(400, 'INVALID_CHARACTER_STATE', '角色状态无效');
    }
    if (!Number.isSafeInteger(now) || now < 0) {
      throw new AppError(400, 'INVALID_TIMESTAMP', '任务时间无效');
    }

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const quest = this.db
        .prepare(
          `SELECT quest_id, status, progress_json, accepted_at, updated_at,
                  ready_at, rewarded_at
           FROM character_quests
           WHERE character_id = ? AND quest_id = ?`,
        )
        .get(characterId, normalizedQuestId);
      if (!quest) {
        throw new AppError(404, 'QUEST_NOT_FOUND', '任务不存在');
      }
      if (quest.status === 'active') {
        throw new AppError(409, 'QUEST_NOT_READY', '任务目标尚未完成');
      }
      if (quest.status === 'rewarded') {
        throw new AppError(409, 'QUEST_ALREADY_REWARDED', '任务奖励已领取');
      }
      const questUpdate = this.db
        .prepare(
          `UPDATE character_quests
           SET status = 'rewarded', rewarded_at = ?, updated_at = ?
           WHERE character_id = ? AND quest_id = ? AND status = 'ready'`,
        )
        .run(now, now, characterId, normalizedQuestId);
      if (questUpdate.changes !== 1) {
        throw new AppError(409, 'QUEST_STATE_CHANGED', '任务状态已发生变化');
      }
      this.updateCharacterRuntimeInTransaction(characterId, state, now);
      this.db.exec('COMMIT');
      const rewarded = this.db
        .prepare(
          `SELECT quest_id, status, progress_json, accepted_at, updated_at,
                  ready_at, rewarded_at
           FROM character_quests
           WHERE character_id = ? AND quest_id = ?`,
        )
        .get(characterId, normalizedQuestId);
      return {
        character: this.getCharacter(characterId),
        inventory: this.getInventory(characterId),
        quest: mapCharacterQuest(rewarded),
      };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  consumeInventoryItem(characterId, itemId, quantity = 1, expectedQuantity = null) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const row = this.db
        .prepare(
          `SELECT id, item_key, quantity, equipped_slot
           FROM inventory_items WHERE id = ? AND character_id = ?`,
        )
        .get(itemId, characterId);
      if (!row) {
        throw new AppError(404, 'ITEM_NOT_FOUND', '物品不存在');
      }
      if (row.equipped_slot) {
        throw new AppError(409, 'ITEM_EQUIPPED', '已装备物品不能直接消耗');
      }
      if (expectedQuantity !== null && row.quantity !== expectedQuantity) {
        throw new AppError(409, 'ITEM_CHANGED', '物品数量已变化，请刷新背包');
      }
      if (row.quantity < quantity) {
        throw new AppError(409, 'ITEM_INSUFFICIENT', '物品数量不足');
      }
      if (row.quantity === quantity) {
        this.db.prepare('DELETE FROM inventory_items WHERE id = ?').run(row.id);
      } else {
        this.db
          .prepare(
            'UPDATE inventory_items SET quantity = quantity - ?, updated_at = ? WHERE id = ?',
          )
          .run(quantity, Date.now(), row.id);
      }
      this.db.exec('COMMIT');
      return { itemKey: row.item_key, consumed: quantity };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  equipInventoryItem(characterId, itemId, equipSlot) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const item = this.db
        .prepare('SELECT id FROM inventory_items WHERE id = ? AND character_id = ?')
        .get(itemId, characterId);
      if (!item) {
        throw new AppError(404, 'ITEM_NOT_FOUND', '物品不存在');
      }
      this.db
        .prepare(
          `UPDATE inventory_items SET equipped_slot = NULL, updated_at = ?
           WHERE character_id = ? AND equipped_slot = ?`,
        )
        .run(Date.now(), characterId, equipSlot);
      this.db
        .prepare(
          'UPDATE inventory_items SET equipped_slot = ?, updated_at = ? WHERE id = ?',
        )
        .run(equipSlot, Date.now(), itemId);
      this.db.exec('COMMIT');
      return this.getInventory(characterId);
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  unequipInventorySlot(characterId, equipSlot) {
    const result = this.db
      .prepare(
        `UPDATE inventory_items SET equipped_slot = NULL, updated_at = ?
         WHERE character_id = ? AND equipped_slot = ?`,
      )
      .run(Date.now(), characterId, equipSlot);
    return result.changes > 0 ? this.getInventory(characterId) : null;
  }

  saveChat(worldId, characterId, text, createdAt = Date.now()) {
    this.db
      .prepare(
        `INSERT INTO chat_messages (world_id, character_id, text, created_at)
         VALUES (?, ?, ?, ?)`,
      )
      .run(worldId, characterId, text, createdAt);
  }

  close() {
    this.db.close();
  }
}
