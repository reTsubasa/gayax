export const RF_W048_SCHEMA =
  'gayax-rf-w048-combat-resource-feedback-v1';

export const RF_W048_EVIDENCE = Object.freeze({
  task: 'RF-W048',
  evidence: Object.freeze(['E151', 'RF-W047']),
  source:
    'E151 client combat feedback: HP may update self or peer, while MP/SP update only self',
  originalWireClaim: false,
  originalHudClaim: false,
  runtimeParityClaim: false,
  residualIds: Object.freeze([
    'RF-W048-R01',
    'RF-W048-R02',
    'RF-W048-R03',
    'RF-W048-R04',
    'RF-W048-R05',
  ]),
});

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isValidActorId(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0;
  }
  if (typeof value === 'bigint') return value > 0n;
  return typeof value === 'string' && value.trim().length > 0;
}

function sameActorId(left, right) {
  if (!isValidActorId(left) || !isValidActorId(right)) return false;
  return String(left) === String(right);
}

function finiteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function validMaximum(value) {
  const numeric = finiteNumber(value);
  return numeric !== null && numeric >= 0 ? numeric : null;
}

function firstValidMaximum(...candidates) {
  for (const candidate of candidates) {
    const maximum = validMaximum(candidate);
    if (maximum !== null) return maximum;
  }
  return null;
}

function clampResource(value, maximum) {
  return Math.max(0, Math.min(maximum, value));
}

function copyRecord(value) {
  return isRecord(value) ? { ...value } : null;
}

function addReason(reasons, code, detail = null) {
  const entry = detail === null ? { code } : { code, detail };
  const serialized = JSON.stringify(entry);
  if (!reasons.some((existing) => JSON.stringify(existing) === serialized)) {
    reasons.push(entry);
  }
}

function resourcePatch() {
  return {
    hp: false,
    maxHp: false,
    mp: false,
    maxMp: false,
    sp: false,
    maxSp: false,
  };
}

function assignMaximum({
  source,
  field,
  rawValue,
  reasons,
  owner,
}) {
  if (rawValue === undefined) return { maximum: validMaximum(source?.[field]), applied: false };
  if (rawValue === null) {
    addReason(reasons, 'null-maximum-ignored', `${owner}.${field}`);
    return { maximum: validMaximum(source?.[field]), applied: false };
  }
  const maximum = validMaximum(rawValue);
  if (maximum === null) {
    addReason(reasons, 'invalid-maximum-ignored', `${owner}.${field}`);
    return { maximum: validMaximum(source?.[field]), applied: false };
  }
  return { maximum, applied: true };
}

function assignCurrent({
  target,
  field,
  rawValue,
  maximum,
  reasons,
  owner,
}) {
  if (rawValue === undefined) return false;
  const numeric = finiteNumber(rawValue);
  if (numeric === null) {
    addReason(reasons, 'invalid-resource-ignored', `${owner}.${field}`);
    return false;
  }
  if (maximum === null) {
    addReason(reasons, 'maximum-unresolved', `${owner}.${field}`);
    return false;
  }
  target[field] = clampResource(numeric, maximum);
  return true;
}

function normalizeResourceRecord(record) {
  return copyRecord(record);
}

function unchangedResult(state, payload, reasons) {
  return Object.freeze({
    schema: RF_W048_SCHEMA,
    applied: Object.freeze(resourcePatch()),
    state,
    diagnostics: Object.freeze({
      attackerIsSelf: false,
      targetIsSelf: false,
      peerResourcesIgnored: false,
      selfResourcesApplied: false,
      reasons: Object.freeze(reasons),
    }),
    evidence: RF_W048_EVIDENCE,
  });
}

export function reduceCombatResourceFeedback(stateValue, payloadValue) {
  const reasons = [];
  const state = isRecord(stateValue) ? stateValue : {};
  if (!isRecord(payloadValue)) {
    addReason(reasons, 'invalid-payload');
    return unchangedResult(state, payloadValue, reasons);
  }
  const payload = payloadValue;
  const selfId = state.selfId;
  const attackerId = payload.attackerId;
  const targetId = payload.targetId;
  const attackerIsSelf = sameActorId(attackerId, selfId);
  const targetIsSelf = sameActorId(targetId, selfId);

  if (!isValidActorId(selfId)) {
    addReason(reasons, 'self-id-missing-or-invalid');
  }
  if (payload.attackerId !== undefined && !isValidActorId(attackerId)) {
    addReason(reasons, 'attacker-id-invalid');
  }
  if (payload.attackerId === undefined) {
    addReason(reasons, 'attacker-id-missing');
  }
  if (payload.targetId !== undefined && !isValidActorId(targetId)) {
    addReason(reasons, 'target-id-invalid');
  }

  const nextSelf = normalizeResourceRecord(state.self);
  const nextPlayerInfo = normalizeResourceRecord(state.playerInfo);
  const nextTarget = normalizeResourceRecord(state.target);
  const applied = resourcePatch();

  if (
    payload.targetHp !== undefined
    || payload.targetMaxHp !== undefined
  ) {
    if (!isValidActorId(targetId)) {
      addReason(reasons, 'target-hp-requires-valid-target-id');
    } else {
      let targetRecord = targetIsSelf
        ? nextSelf
        : nextTarget;
      if (!targetRecord) {
        addReason(reasons, 'target-state-missing', String(targetId));
      } else {
        const currentMax = firstValidMaximum(
          targetRecord.maxHp,
          targetIsSelf ? nextPlayerInfo?.maxHp : null,
        );
        const maximumResult = assignMaximum({
          source: targetRecord,
          field: 'maxHp',
          rawValue: payload.targetMaxHp,
          reasons,
          owner: targetIsSelf ? 'self' : 'target',
        });
        const maximum = firstValidMaximum(
          maximumResult.maximum,
          currentMax,
        );
        if (maximumResult.applied && maximum !== null) {
          targetRecord.maxHp = maximum;
          applied.maxHp = true;
          const existingHp = finiteNumber(targetRecord.hp);
          if (existingHp !== null) {
            const clampedHp = clampResource(existingHp, maximum);
            if (clampedHp !== targetRecord.hp) {
              targetRecord.hp = clampedHp;
              applied.hp = true;
            }
          }
        }
        if (
          assignCurrent({
            target: targetRecord,
            field: 'hp',
            rawValue: payload.targetHp,
            maximum,
            reasons,
            owner: targetIsSelf ? 'self' : 'target',
          })
        ) {
          applied.hp = true;
        }
        if (targetIsSelf) {
          if (nextPlayerInfo) {
            if (applied.hp) {
              nextPlayerInfo.hp = targetRecord.hp;
              applied.hp = true;
            }
            if (applied.maxHp) {
              nextPlayerInfo.maxHp = targetRecord.maxHp;
              applied.maxHp = true;
            }
          }
        } else {
          nextTarget.hp = targetRecord.hp;
          if (targetRecord.maxHp !== undefined) {
            nextTarget.maxHp = targetRecord.maxHp;
          }
        }
      }
    }
  }

  const hasMana = payload.mpAfter !== undefined || payload.maxMp !== undefined;
  const hasStamina = payload.spAfter !== undefined || payload.maxSp !== undefined;
  let selfResourcesApplied = false;
  let peerResourcesIgnored = false;

  if (hasMana || hasStamina) {
    if (!attackerIsSelf) {
      peerResourcesIgnored = true;
      addReason(reasons, 'non-self-resources-ignored');
    } else if (!nextSelf) {
      addReason(reasons, 'self-state-missing');
    } else {
      for (const [resource, maximumField] of [
        ['mp', 'maxMp'],
        ['sp', 'maxSp'],
      ]) {
        const rawMaximum = payload[maximumField];
        const rawCurrent = payload[`${resource}After`];
        const currentMaximum = firstValidMaximum(
          nextSelf[maximumField],
          nextPlayerInfo?.[maximumField],
        );
        const maximumResult = assignMaximum({
          source: nextSelf,
          field: maximumField,
          rawValue: rawMaximum,
          reasons,
          owner: 'self',
        });
        const maximum = firstValidMaximum(
          maximumResult.maximum,
          currentMaximum,
        );
        if (maximumResult.applied && maximum !== null) {
          nextSelf[maximumField] = maximum;
          if (nextPlayerInfo) nextPlayerInfo[maximumField] = maximum;
          applied[maximumField] = true;
          selfResourcesApplied = true;
          const existingResource = finiteNumber(nextSelf[resource]);
          if (existingResource !== null) {
            const clampedResource = clampResource(existingResource, maximum);
            if (clampedResource !== nextSelf[resource]) {
              nextSelf[resource] = clampedResource;
              if (nextPlayerInfo) nextPlayerInfo[resource] = clampedResource;
              applied[resource] = true;
            }
          }
        }
        if (
          assignCurrent({
            target: nextSelf,
            field: resource,
            rawValue: rawCurrent,
            maximum,
            reasons,
            owner: 'self',
          })
        ) {
          if (nextPlayerInfo) nextPlayerInfo[resource] = nextSelf[resource];
          applied[resource] = true;
          selfResourcesApplied = true;
        }
      }
    }
  }

  const changed = Object.values(applied).some(Boolean);
  const nextState = changed
    ? Object.freeze({
        ...state,
        ...(nextSelf ? { self: Object.freeze(nextSelf) } : {}),
        ...(nextPlayerInfo ? { playerInfo: Object.freeze(nextPlayerInfo) } : {}),
        ...(nextTarget ? { target: Object.freeze(nextTarget) } : {}),
      })
    : state;

  return Object.freeze({
    schema: RF_W048_SCHEMA,
    applied: Object.freeze(applied),
    state: nextState,
    diagnostics: Object.freeze({
      attackerIsSelf,
      targetIsSelf,
      peerResourcesIgnored,
      selfResourcesApplied,
      reasons: Object.freeze(reasons),
    }),
    evidence: RF_W048_EVIDENCE,
  });
}

