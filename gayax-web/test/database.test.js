import test from 'node:test';
import assert from 'node:assert/strict';

import { GameDatabase } from '../src/db.js';

test('passwords are salted and one-time tickets cannot be reused', () => {
  const database = new GameDatabase(':memory:');
  try {
    const user = database.registerUser({
      username: 'traveler_01',
      displayName: '旅人一号',
      password: 'correct horse battery staple',
    });
    const stored = database.db
      .prepare('SELECT password_salt, password_hash FROM users WHERE id = ?')
      .get(user.id);
    assert.notEqual(stored.password_hash, 'correct horse battery staple');
    assert.match(stored.password_hash, /^[a-f0-9]{128}$/);
    assert.match(stored.password_salt, /^[a-f0-9]{32}$/);
    assert.equal(database.loginUser('TRAVELER_01', 'correct horse battery staple').id, user.id);
    assert.throws(
      () => database.loginUser('traveler_01', 'wrong password'),
      (error) => error.code === 'INVALID_CREDENTIALS',
    );

    const character = database.createCharacter({
      userId: user.id,
      worldId: '120',
      name: '雪桥旅人',
      color: '#65d6c4',
      spawn: { x: 500, y: 500 },
      maxPerWorld: 3,
    });
    const issued = database.issueTicket({
      userId: user.id,
      characterId: character.id,
      worldId: '120',
      ttlMs: 60_000,
    });
    const redeemed = database.redeemTicket(issued.ticket);
    assert.equal(redeemed.user.id, user.id);
    assert.equal(redeemed.character.id, character.id);
    assert.throws(
      () => database.redeemTicket(issued.ticket),
      (error) => error.code === 'TICKET_USED',
    );
  } finally {
    database.close();
  }
});

test('expired tickets and characters from another world are rejected', () => {
  const database = new GameDatabase(':memory:');
  try {
    const user = database.registerUser({
      username: 'ticket_tester',
      displayName: 'Tester',
      password: 'a-strong-password',
    });
    const character = database.createCharacter({
      userId: user.id,
      worldId: '120',
      name: '票据测试',
      color: '#7cb8ff',
      spawn: { x: 500, y: 500 },
      maxPerWorld: 3,
    });
    assert.throws(
      () =>
        database.issueTicket({
          userId: user.id,
          characterId: character.id,
          worldId: '121',
          ttlMs: 60_000,
        }),
      (error) => error.code === 'WRONG_WORLD',
    );
    const expired = database.issueTicket({
      userId: user.id,
      characterId: character.id,
      worldId: '120',
      ttlMs: -1,
    });
    assert.throws(
      () => database.redeemTicket(expired.ticket),
      (error) => error.code === 'TICKET_EXPIRED',
    );
  } finally {
    database.close();
  }
});
