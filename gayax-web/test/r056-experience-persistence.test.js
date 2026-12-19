import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { GameDatabase } from '../src/db.js';
import {
  applyXpAndLevels,
  experienceProgress,
  skillExperienceProgress,
  splitExperienceReward,
} from '../src/gameplay-engine.js';

function runtimeState(character, overrides = {}) {
  return {
    worldId: character.worldId,
    x: character.x,
    y: character.y,
    hp: character.hp,
    maxHp: character.maxHp,
    mp: character.mp,
    maxMp: character.maxMp,
    sp: character.sp,
    maxSp: character.maxSp,
    level: character.level,
    xp: character.xp,
    skillXp: character.skillXp,
    skillXpPortion: character.skillXpPortion,
    gold: character.gold,
    skillPoints: character.skillPoints,
    learnedSkills: character.learnedSkills,
    ...overrides,
  };
}

function createCharacter(database, name) {
  const user = database.registerUser({
    username: `${name.toLowerCase()}_r056`,
    displayName: name,
    password: 'test-password-123',
  });
  return database.createCharacter({
    userId: user.id,
    worldId: '199',
    name: `${name}角色`,
    color: '#65d6c4',
    spawn: { x: 100, y: 120 },
    maxPerWorld: 3,
    initialization: {
      raceId: 1,
      classId: 1,
      genderId: 1,
      resources: { hp: 218, mp: 50, sp: 40 },
      skillIds: [],
      skillPoints: 1,
      defaultItems: [],
    },
  });
}

test('人物经验、技能经验拆分与派生进度使用原版表边界', () => {
  assert.deepEqual(
    experienceProgress({ level: 1, xp: 7 }),
    {
      level: 1,
      xp: 7,
      xpInLevel: 7,
      xpRequired: 12,
      xpRemaining: 5,
      xpPercent: 58.33,
      levelCapReached: false,
      effectiveMaxLevel: 100,
      source: 'imports/gayax-content.json:levelTables.expGuideline',
    },
  );

  assert.deepEqual(splitExperienceReward({
    totalXp: 80,
    skillExpPortion: 40,
  }), {
    totalXp: 80,
    xp: 48,
    levelXp: 48,
    skillXp: 32,
    skillExpPortion: 40,
  });
  assert.equal(
    splitExperienceReward({ totalXp: 84, skillExpPortion: 0 }).skillXp,
    0,
  );
  assert.equal(
    splitExperienceReward({ totalXp: 84, skillExpPortion: 100 }).xp,
    0,
  );

  const initialSkill = skillExperienceProgress({ skillXp: 0 });
  assert.equal(initialSkill.skillLevel, 1);
  assert.equal(initialSkill.skillXpRequired, 21);
  assert.equal(initialSkill.skillXpInLevel, 0);
  assert.equal(initialSkill.skillXpPercent, 0);
  assert.equal(initialSkill.derivedMastery, true);

  const levelTwoSkill = skillExperienceProgress({ skillXp: 21 });
  assert.equal(levelTwoSkill.skillLevel, 2);
  assert.equal(levelTwoSkill.skillXpRequired, 31);
  assert.equal(levelTwoSkill.skillXpTotalRequired, 52);

  const cappedSkill = skillExperienceProgress({
    skillXp: 30,
    skillTable: [
      { level: 1, point: 10, sum: 0 },
      { level: 2, point: 20, sum: 10 },
    ],
  });
  assert.equal(cappedSkill.skillLevel, 2);
  assert.equal(cappedSkill.skillLevelCapReached, true);
  assert.equal(cappedSkill.skillXpRequired, 0);
  assert.equal(cappedSkill.skillXpPercent, 100);
});

test('角色升级同时累计技能经验，满级仅封顶人物经验', () => {
  const progression = applyXpAndLevels({
    character: {
      level: 1,
      xp: 7,
      skillXp: 18,
      hp: 10,
      mp: 5,
      sp: 5,
    },
    xpGain: 10,
    skillXpGain: 3,
  });
  assert.equal(progression.level, 2);
  assert.equal(progression.xp, 5);
  assert.equal(progression.xpRequired, 20);
  assert.equal(progression.xpPercent, 25);
  assert.equal(progression.skillXp, 21);
  assert.equal(progression.skillLevel, 2);
  assert.equal(progression.skillXpRequired, 31);
  assert.equal(progression.diagnostics.skillExperiencePersistence, 'character-wide-pool');

  const capped = applyXpAndLevels({
    character: {
      level: 100,
      xp: 0,
      skillXp: 18,
      hp: 10,
      mp: 5,
      sp: 5,
    },
    xpGain: 50,
    skillXpGain: 5,
  });
  assert.equal(capped.level, 100);
  assert.equal(capped.xp, 0);
  assert.equal(capped.xpDiscardedAtCap, 50);
  assert.equal(capped.xpRequired, 0);
  assert.equal(capped.xpPercent, 100);
  assert.equal(capped.skillXp, 23);
  assert.equal(capped.skillXpInLevel, 2);
  assert.equal(capped.skillXpPercent, 6.45);
});

test('旧版 characters 表兼容迁移新增技能经验列且缺省写入不覆盖已有值', () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'gayax-r056-'));
  const dbPath = path.join(directory, 'legacy.sqlite');
  try {
    const legacy = new DatabaseSync(dbPath);
    legacy.exec(`
      CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE COLLATE NOCASE,
        display_name TEXT NOT NULL,
        password_salt TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        disabled INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE characters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        world_id TEXT NOT NULL,
        name TEXT NOT NULL COLLATE NOCASE,
        color TEXT NOT NULL,
        x REAL NOT NULL,
        y REAL NOT NULL,
        level INTEGER NOT NULL DEFAULT 1,
        xp INTEGER NOT NULL DEFAULT 0,
        hp INTEGER NOT NULL DEFAULT 100,
        max_hp INTEGER NOT NULL DEFAULT 100,
        gold INTEGER NOT NULL DEFAULT 0,
        version INTEGER NOT NULL DEFAULT 1,
        saved_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        UNIQUE(world_id, name)
      );
      INSERT INTO users
        (id, username, display_name, password_salt, password_hash, created_at)
        VALUES (1, 'legacy', 'Legacy', 'salt', 'hash', 1);
      INSERT INTO characters
        (id, user_id, world_id, name, color, x, y, level, xp, hp, max_hp,
         gold, saved_at, created_at)
        VALUES (1, 1, '199', '旧角色', '#fff', 10, 20, 1, 3, 100, 100,
                0, 1, 1);
    `);
    legacy.close();

    const database = new GameDatabase(dbPath);
    try {
      const columns = database.db
        .prepare('PRAGMA table_info(characters)')
        .all()
        .map((row) => row.name);
      assert.ok(columns.includes('skill_xp'));
      assert.ok(columns.includes('skill_xp_portion'));

      const migrated = database.getCharacter(1);
      assert.equal(migrated.skillXp, 0);
      assert.equal(migrated.skillXpPortion, 40);

      database.saveCharacterRuntime(1, runtimeState(migrated, {
        skillXp: 21,
        skillXpPortion: 40,
      }));
      assert.equal(database.getCharacter(1).skillXp, 21);

      database.saveCharacterRuntime(1, {
        worldId: migrated.worldId,
        x: migrated.x,
        y: migrated.y,
        hp: migrated.hp,
        maxHp: migrated.maxHp,
        mp: migrated.mp ?? 0,
        maxMp: migrated.maxMp ?? 0,
        sp: migrated.sp ?? 0,
        maxSp: migrated.maxSp ?? 0,
        level: migrated.level,
        xp: migrated.xp,
        gold: migrated.gold,
        skillPoints: migrated.skillPoints,
        learnedSkills: migrated.learnedSkills,
      });
      assert.equal(database.getCharacter(1).skillXp, 21);
      assert.equal(database.getCharacter(1).skillXpPortion, 40);
    } finally {
      database.close();
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('战斗奖励与任务交付事务持久化技能经验并支持重读', () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'gayax-r056-save-'));
  const dbPath = path.join(directory, 'save.sqlite');
  let database = new GameDatabase(dbPath);
  try {
    const character = createCharacter(database, 'Progress');
    database.acceptQuest(character.id, {
      questId: 'sandbox-frontier-trial',
      progress: { kills: 0 },
      now: 1_800_000_000_050,
    });
    const combat = database.applyCombatReward(
      character.id,
      runtimeState(character, {
        xp: 7,
        skillXp: 33,
        gold: 12,
      }),
      [],
      {},
      24,
      {
        questId: 'sandbox-frontier-trial',
        status: 'ready',
        progress: { kills: 3 },
        now: 1_800_000_000_100,
      },
    );
    assert.equal(combat.character.xp, 7);
    assert.equal(combat.character.skillXp, 33);
    assert.equal(combat.character.skillXpPortion, 40);

    const turnedIn = database.turnInQuest(character.id, {
      questId: 'sandbox-frontier-trial',
      state: runtimeState(combat.character, {
        xp: 13,
        skillXp: 49,
        gold: 132,
      }),
      now: 1_800_000_000_200,
    });
    assert.equal(turnedIn.quest.status, 'rewarded');
    assert.equal(turnedIn.character.xp, 13);
    assert.equal(turnedIn.character.skillXp, 49);
    assert.equal(turnedIn.character.skillXpPortion, 40);

    database.close();
    database = null;
    const reopened = new GameDatabase(dbPath);
    try {
      const restored = reopened.getCharacter(character.id);
      assert.equal(restored.xp, 13);
      assert.equal(restored.skillXp, 49);
      assert.equal(restored.skillXpPortion, 40);
    } finally {
      reopened.close();
    }
  } finally {
    database?.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
