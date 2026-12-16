function round(value, digits = 4) {
  return Number.isFinite(value) ? Number(value.toFixed(digits)) : value;
}

function nullableText(value) {
  const text = String(value ?? '').trim();
  return text || null;
}

function columnByName(table, name) {
  const column = table.columns.find((candidate) => candidate.name === name);
  if (!column) {
    throw new Error(`MySQL 表缺少列 ${name}`);
  }
  return column;
}

function enumLabel(table, name, value) {
  return columnByName(table, name).intervalLabels[value - 1] ?? null;
}

function setLabels(table, name, mask) {
  const column = columnByName(table, name);
  const bits = BigInt(mask);
  return column.intervalLabels.filter(
    (_, index) => ((bits >> BigInt(index)) & 1n) === 1n,
  );
}

function catalog(table, names) {
  return Object.fromEntries(
    names.map((name) => [
      name,
      [...columnByName(table, name).intervalLabels],
    ]),
  );
}

function normalizeItems(table, itemsById) {
  return table.rows.map((row) => {
    const localizedName = itemsById.get(row.ItemID)?.name ?? null;
    const sourceName = nullableText(row.nativename);
    const englishName = nullableText(row.engname);
    return {
      id: row.ItemID,
      name: localizedName ?? englishName ?? sourceName,
      localizedName,
      sourceName,
      englishName,
      category: enumLabel(table, 'category', row.category),
      attributeMask: row.attribute,
      raceMask: row.race,
      classMask: row.class,
      compatibleLevel: row.compatible_level,
      weight: round(row.weight, 4),
      size: enumLabel(table, 'size', row.size),
      cost: row.cost,
      costReduction: row.cost_reduction,
      lightLastingTime: row.light_lasting_time,
      weaponType: enumLabel(table, 'weapon_type', row.weapon_type),
      attackType: enumLabel(table, 'attack_type', row.attack_type),
      weaponDamage: {
        min: row.weapon_damage_min,
        max: row.weapon_damage_max,
      },
      attackDelay: row.attack_delay,
      attackRange: row.attack_range,
      equipmentSlotMask: row.slot,
      armorAc: row.armor_ac,
      maxDurability: row.max_durability,
      setNumber: row.set_number,
      stats: {
        str: row.STR,
        mnt: row.MNT,
        dex: row.DEX,
        vit: row.VIT,
        cha: row.CHA,
        wind: row.wind,
        fire: row.fire,
        earth: row.earth,
        spirit: row.spirit,
        water: row.water,
        hp: row.HP,
        mp: row.MP,
        vp: row.VP,
      },
      adjustments: {
        melee: row.melee_adj,
        castingDelay: row.casting_dly_adj,
        speed: row.speed_adj,
      },
      elementalDamage: {
        wind: row.dmg_wind,
        fire: row.dmg_fire,
        earth: row.dmg_earth,
        spirit: row.dmg_spirit,
        water: row.dmg_water,
      },
      skills: Array.from({ length: 8 }, (_, index) => ({
        slot: index + 1,
        skillId: row[`skill_id_${index + 1}`],
        adjustment: row[`skill_adj_${index + 1}`],
      })).filter((entry) => entry.skillId !== 0 || entry.adjustment !== 0),
      foodFillRate: row.food_fill_rate,
      waterFillRate: row.water_fill_rate,
      alcoholRate: row.alcohol_rate,
      slotNumber: row.slot_number,
      weightReduction: row.weight_reduction,
      maxSlotSize: enumLabel(table, 'max_slot_size', row.max_slot_size),
      stringNameId: row.name,
      model: row.model,
      icon: row.icon,
      look: {
        model: row.look_model,
        texture: row.look_texture,
        effect: row.look_effect,
        sound: row.look_sound,
        transition: row.look_trans,
        objectColor: row.look_objectcolor,
        feature: row.look_feature,
      },
      spell: {
        type: row.spell_type,
        id: row.spell_id,
      },
      arts: [1, 2, 3].map((slot) => ({
        slot,
        id: row[`art_id_${slot}`],
        value: row[`art_value_${slot}`],
      })),
      artGrade: enumLabel(table, 'art_grade', row.art_grade),
      level: row.level,
      proc: {
        id: row.item_proc_id,
        category: enumLabel(table, 'proc_category', row.proc_category),
        maxCharge: row.charge_maxcounter,
        skillId: row.proc_skill,
        probability: row.proc_probability,
      },
      nameColor: row.name_color,
      decomposeItemId: row.DecomposeID,
      imageFile: nullableText(row.image_file),
      sourceDescription: nullableText(row.description),
    };
  });
}

function normalizeMobs(table, mobsById) {
  return table.rows.map((row) => {
    const localizedName = mobsById.get(row.MobID)?.name ?? null;
    const sourceName = nullableText(row.nativename);
    const englishName = nullableText(row.engname);
    const drops = [];
    for (const slot of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
      const itemId = row[`item_id_${slot}`];
      if (itemId !== 0) {
        drops.push({
          slot,
          itemId,
          probability: round(row[`item_pro_${slot}`], 4),
        });
      }
    }
    const factionGroups = [1, 2, 3]
      .filter((slot) => row[`faction_group_${slot}`] !== 0)
      .map((slot) => ({ slot, groupId: row[`faction_group_${slot}`] }));
    const factionEffects = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'a']
      .filter(
        (suffix) =>
          row[`faction_hit_${suffix}`] !== 0 ||
          row[`faction_amount_${suffix}`] !== 0,
      )
      .map((suffix) => ({
        slot: suffix === 'a' ? 10 : Number(suffix),
        hit: row[`faction_hit_${suffix}`],
        amount: row[`faction_amount_${suffix}`],
      }));
    return {
      id: row.MobID,
      name: localizedName ?? englishName ?? sourceName,
      localizedName,
      sourceName,
      englishName,
      level: {
        min: row.level_min,
        max: row.level_max,
      },
      expMod: row.exp_mod,
      type: enumLabel(table, 'type', row.type),
      race: enumLabel(table, 'race', row.race),
      class: enumLabel(table, 'class', row.class),
      gender: enumLabel(table, 'gender', row.gender),
      stats: {
        str: row.STR,
        met: row.MET,
        dex: row.DEX,
        vit: row.VIT,
        cha: row.CHA,
        mok: row.mok,
        hwa: row.hwa,
        toh: row.toh,
        kum: row.kum,
        soo: row.soo,
      },
      resources: {
        hp: row.HP,
        mp: row.MP,
        vp: row.VP,
      },
      ac: row.AC,
      wimpyRate: row.wimpy_rate,
      runSpeed: row.run_speed,
      handDamage: {
        min: row.hand_damage_min,
        max: row.hand_damage_max,
      },
      delay: row.delay,
      aggroRange: row.aggro_range,
      chaseRange: row.chase_range,
      helpRange: row.help_range,
      drops,
      factionGroups,
      factionEffects,
      inclination: [
        enumLabel(table, 'inclination_1', row.inclination_1),
        enumLabel(table, 'inclination_2', row.inclination_2),
      ],
      model: row.model,
      animationType: row.animation_type,
      positionType: enumLabel(table, 'position_type', row.position_type),
      height: row.Height,
      face: row.Face,
      hairStyle: row.HairStyle,
      hairColor: row.HairColor,
      money: row.money,
      activeWeapon: row.active_weapon,
      arts: [1, 2, 3, 4, 5, 6, 7, 8].map((slot) => ({
        slot,
        id: row[`art_id_${slot}`],
      })),
      beardStyle: row.BeardStyle,
      beardColor: row.BeardColor,
      alpha: row.Alpha,
      campExpMod: row.camp_exp_mod,
      subclass: enumLabel(table, 'subclass', row.subclass),
      sayId: row.SayID,
      battlePatternFile: nullableText(row.BattlePatternFile),
      sourceDescription: nullableText(row.d_description),
      sketchFile: nullableText(row.sketch_file),
    };
  });
}

const SKILL_CLASS_NAMES = [
  'knight',
  'warlock',
  'slaughter',
  'mystic',
  'templar',
  'wizard',
  'rogue',
  'bard',
];

function normalizeSkills(table, skillsById) {
  return table.rows.map((row) => ({
    id: row.SkillID,
    nameId: row.name,
    name: skillsById.get(row.name)?.name ?? null,
    iconId: row.iconid,
    classMask: row.class,
    classLabels: setLabels(table, 'class', row.class),
    classes: Object.fromEntries(
      SKILL_CLASS_NAMES.map((className) => [
        className,
        {
          minLearnLevel: row[`${className}_min_learnlevel`],
          maxSkillLevel: row[`${className}_max_skilllevel`],
          sourceDescription: row[`${className}_description`],
        },
      ]),
    ),
  }));
}

function normalizeNpcSays(table, npcSayTextsById = new Map()) {
  const eventColumns = {
    idle: ['Idle', 'Idle_prob'],
    patrol: ['Patrol', 'Patrol_prob'],
    agro: ['Agro', 'Agro_prob'],
    battle: ['Battle', 'Battle_prob'],
    flee: ['Flee', 'Flee_prob'],
    kill: ['Kill', 'Kill_prob'],
    killed: ['Killed', 'Killed_prob'],
  };
  return table.rows.map((row) => ({
    id: row.SayID,
    description: row.Description,
    events: Object.fromEntries(
      Object.entries(eventColumns).map(([eventName, [linePrefix, probabilityPrefix]]) => [
        eventName,
        [1, 2, 3, 4].map((slot) => ({
          slot,
          lineId: row[`${linePrefix}0${slot}`],
          probability: row[`${probabilityPrefix}0${slot}`],
          text: npcSayTextsById.get(row[`${linePrefix}0${slot}`]) ?? null,
        })),
      ]),
    ),
    idleAnimations: [1, 2, 3, 4].map((slot) => ({
      slot,
      animationId: row[`Idle_ani0${slot}`],
      delay: row[`Idle_delay0${slot}`],
    })),
  }));
}

function normalizeSpawns(tables, playableZoneSet, zoneDataById) {
  const spawnGroups = tables.SpawnGroup.rows
    .filter((row) => playableZoneSet.has(row.ZoneID))
    .map((row) => {
      const zone = zoneDataById.get(row.ZoneID);
      return {
        id: row.SpawnGroupID,
        zoneId: row.ZoneID,
        eventId: row.EventID,
        x: round(row.x, 3),
        y: round(row.y, 3),
        z: round(row.z, 3),
        localX: round(row.x - zone.bounds.minX, 3),
        localY: round(row.y - zone.bounds.minY, 3),
        radius: round(row.radius, 3),
        respawnSeconds: row.respawnsec,
        type: enumLabel(tables.SpawnGroup, 'type', row.type),
        patrolPathId: row.PatrolPathID,
        heading: row.heading,
        linkMobFlag: row.LinkMobFlag,
        linkMobRadius: round(row.LinkMobRadius, 3),
        territoryRadius: round(row.TerritoryRadius, 3),
        mobs: [],
      };
    });
  const byId = new Map(spawnGroups.map((group) => [group.id, group]));
  const roleColumns = {
    castleId: 'CastleID',
    questerId: 'QuesterID',
    masterId: 'MasterID',
    merchantId: 'MerchantID',
    pathId: 'PathID',
    bankerId: 'BankerID',
    binderId: 'BinderID',
    resetMasterId: 'ResetMasterID',
    guildHelperId: 'GuildHelperID',
    itemEnchanterId: 'ItemEnchanterID',
    nationalityOfficerId: 'NationalityOfficerID',
    crafterId: 'CrafterID',
    questProviderId: 'QuestProviderID',
    castleLordId: 'CastleLordID',
  };
  let playableNpcLinks = 0;
  for (const row of tables.NPCSpawn.rows) {
    const group = byId.get(row.SpawnGroupID);
    if (!group) {
      continue;
    }
    const roles = {};
    for (const [role, column] of Object.entries(roleColumns)) {
      if (row[column] !== 0) {
        roles[role] = row[column];
      }
    }
    group.mobs.push({
      npcSpawnId: row.NPCSpawnID,
      mobId: row.MobID,
      weight: row.Weight,
      heading: row.hHeading,
      roles,
    });
    playableNpcLinks += 1;
  }
  return { spawnGroups, playableNpcLinks };
}

export function normalizeMysqlContent({
  tables,
  playableZoneSet,
  zoneDataById,
  itemsById,
  mobsById,
  skillsById,
  stringNamesById,
  npcSayTextsById = new Map(),
}) {
  const portals = tables.Portal.rows.map((row) => {
    const zone = zoneDataById.get(row.zoneID);
    return {
      id: row.portalID,
      nameId: row.name === 0 ? null : row.name,
      name: row.name === 0 ? null : stringNamesById.get(row.name) ?? null,
      zoneId: row.zoneID,
      playableZone: playableZoneSet.has(row.zoneID),
      x: round(row.x, 3),
      y: round(row.y, 3),
      z: round(row.z, 3),
      localX: zone ? round(row.x - zone.bounds.minX, 3) : null,
      localY: zone ? round(row.y - zone.bounds.minY, 3) : null,
      radius: round(row.radius, 3),
      area: round(row.area, 3),
    };
  });
  const { spawnGroups, playableNpcLinks } = normalizeSpawns(
    tables,
    playableZoneSet,
    zoneDataById,
  );
  const mysqlLocations = tables.Location.rows.map((row) => ({
    id: row.LocationID,
    name: nullableText(row.nativename),
    englishName: nullableText(row.engname),
    zoneId: row.ZoneID,
    x: round(row.x, 3),
    y: round(row.y, 3),
    z: round(row.z, 3),
    radius: round(row.radius, 3),
  }));
  const objectSpawns = tables.ObjectSpawn.rows.map((row) => ({
    id: row.ObjectSpawnId,
    spawnGroupId: row.SpawnGroupId,
    objectId: row.ObjectId,
    castleId: row.CastleId,
  }));
  const goods = tables.Goods.rows.map((row) => ({
    id: row.GoodsID,
    merchantId: row.MerchantID,
    itemId: row.ItemID,
    flag: row.flag,
    quantity: row.num,
  }));
  const enums = {
    item: catalog(tables.Item, [
      'category',
      'attribute',
      'race',
      'class',
      'size',
      'weapon_type',
      'attack_type',
      'slot',
      'luminosity',
      'glowing_effect',
      'max_slot_size',
      'art_grade',
      'proc_category',
    ]),
    mob: catalog(tables.Mob, [
      'type',
      'race',
      'class',
      'gender',
      'inclination_1',
      'inclination_2',
      'position_type',
      'subclass',
    ]),
    spawnGroup: catalog(tables.SpawnGroup, ['type']),
    zoneData: catalog(tables.ZoneData, ['Mode', 'Type']),
    skill: catalog(tables.Skill, ['class']),
  };

  return {
    itemDefinitions: normalizeItems(tables.Item, itemsById),
    mobDefinitions: normalizeMobs(tables.Mob, mobsById),
    skillDefinitions: normalizeSkills(tables.Skill, skillsById),
    npcSayDefinitions: normalizeNpcSays(tables.NPCSay, npcSayTextsById),
    portals,
    spawnGroups,
    playableNpcLinks,
    mysqlLocations,
    objectSpawns,
    goods,
    enums,
  };
}
