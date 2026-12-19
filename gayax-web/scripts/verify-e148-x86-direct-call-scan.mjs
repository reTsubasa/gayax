const PREFIX_BYTES = new Set([
  0x26, 0x2e, 0x36, 0x3e, 0x64, 0x65, 0x67, 0xf0, 0xf2, 0xf3,
]);

function signedByte(value) {
  return (value << 24) >> 24;
}

function ensureByte(buffer, position, label) {
  if (!Number.isInteger(position) || position < 0 || position >= buffer.length) {
    throw new RangeError(`x86 ${label} out of range at offset ${position}`);
  }
}

export function decodeX86Instruction(
  buffer,
  position,
  imageBase = position,
) {
  if (!Buffer.isBuffer(buffer) && !(buffer instanceof Uint8Array)) {
    throw new TypeError('x86 decoder requires a Buffer or Uint8Array');
  }
  if (!Number.isInteger(position) || position < 0 || position >= buffer.length) {
    throw new RangeError(`x86 instruction offset out of range: ${position}`);
  }
  const instructionStart = position;
  let cursor = position;
  let operandSize = 32;
  while (
    cursor < buffer.length
    && (buffer[cursor] === 0x66 || PREFIX_BYTES.has(buffer[cursor]))
  ) {
    if (buffer[cursor] === 0x66) operandSize = 16;
    cursor += 1;
  }
  ensureByte(buffer, cursor, 'opcode');
  const opcode = buffer[cursor];
  cursor += 1;
  let mnemonic = '';
  let target = null;
  const skip = (bits = operandSize) => {
    if (!Number.isInteger(bits) || bits % 8 !== 0) {
      throw new RangeError(`x86 immediate width must be whole bytes: ${bits}`);
    }
    cursor += bits / 8;
  };
  const decodeModRm = () => {
    ensureByte(buffer, cursor, 'ModRM');
    const modRm = buffer[cursor];
    cursor += 1;
    const mode = modRm >> 6;
    const registerOrMemory = modRm & 7;
    if (mode === 3) return modRm >> 3;
    if (registerOrMemory === 4) {
      ensureByte(buffer, cursor, 'SIB');
      const sib = buffer[cursor];
      cursor += 1;
      if ((sib & 7) === 5 && mode === 0) cursor += 4;
    } else if (registerOrMemory === 5 && mode === 0) {
      cursor += 4;
    }
    if (mode === 1) cursor += 1;
    else if (mode === 2) cursor += 4;
    return modRm >> 3;
  };

  if (opcode === 0x0f) {
    ensureByte(buffer, cursor, '0F second opcode');
    const secondOpcode = buffer[cursor];
    cursor += 1;
    if (secondOpcode >= 0x80 && secondOpcode <= 0x8f) {
      ensureByte(buffer, cursor + 3, 'Jcc rel32');
      const displacement = buffer.readInt32LE(cursor);
      cursor += 4;
      target = imageBase + cursor + displacement;
      mnemonic = 'jcc';
    } else if ([0x31, 0xa2, 0x05, 0x0b].includes(secondOpcode)) {
      mnemonic = `op0f${secondOpcode.toString(16)}`;
    } else if ([0xb6, 0xb7, 0xbe, 0xbf].includes(secondOpcode)) {
      decodeModRm();
      mnemonic = secondOpcode >= 0xbe ? 'movsx' : 'movzx';
    } else if (secondOpcode === 0xaf) {
      decodeModRm();
      mnemonic = 'imul';
    } else if (
      (secondOpcode >= 0x40 && secondOpcode <= 0x4f)
      || (secondOpcode >= 0x90 && secondOpcode <= 0x9f)
      || [0xa3, 0xb3, 0xab].includes(secondOpcode)
    ) {
      decodeModRm();
      mnemonic = `op0f${secondOpcode.toString(16)}`;
    } else if ([0xba, 0xc2, 0xc4, 0xc5, 0xc6].includes(secondOpcode)) {
      decodeModRm();
      skip(8);
      mnemonic = `op0f${secondOpcode.toString(16)}`;
    } else {
      decodeModRm();
      mnemonic = `op0f${secondOpcode.toString(16)}`;
    }
  } else if (opcode >= 0xb8 && opcode <= 0xbf) {
    skip();
    mnemonic = 'mov';
  } else if (opcode >= 0xb0 && opcode <= 0xb7) {
    skip(8);
    mnemonic = 'mov';
  } else if (
    (opcode >= 0x40 && opcode <= 0x5f)
    || opcode === 0x90
    || (opcode >= 0x91 && opcode <= 0x9f)
    || [0x60, 0x61, 0x98, 0xc3, 0xc8, 0xc9, 0xcb, 0xcc, 0xce, 0xcf]
      .includes(opcode)
  ) {
    mnemonic = `op${opcode.toString(16)}`;
    if (opcode === 0xc8) {
      ensureByte(buffer, cursor + 2, 'ENTER immediate');
      cursor += 3;
    }
  } else if (opcode >= 0x70 && opcode <= 0x7f) {
    ensureByte(buffer, cursor, 'Jcc rel8');
    const displacement = signedByte(buffer[cursor]);
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'jcc';
  } else if ([0x04, 0x0c, 0x14, 0x1c, 0x24, 0x2c, 0x34, 0x3c].includes(opcode)) {
    skip(8);
    mnemonic = 'arithmetic';
  } else if ([0x05, 0x0d, 0x15, 0x1d, 0x25, 0x2d, 0x35, 0x3d].includes(opcode)) {
    skip();
    mnemonic = 'arithmetic';
  } else if (opcode <= 0x3b && (opcode & 7) < 6) {
    decodeModRm();
    mnemonic = 'arithmetic';
  } else if (opcode >= 0x80 && opcode <= 0x83) {
    decodeModRm();
    skip(opcode === 0x81 ? operandSize : 8);
    mnemonic = 'group1';
  } else if (opcode === 0x84 || opcode === 0x85) {
    decodeModRm();
    mnemonic = 'test';
  } else if (opcode === 0x86 || opcode === 0x87) {
    decodeModRm();
    mnemonic = 'xchg';
  } else if (opcode >= 0x88 && opcode <= 0x8b) {
    decodeModRm();
    mnemonic = 'mov';
  } else if (opcode === 0x8d) {
    decodeModRm();
    mnemonic = 'lea';
  } else if (opcode === 0x8f) {
    decodeModRm();
    mnemonic = 'pop';
  } else if (opcode === 0x68) {
    skip();
    mnemonic = 'push';
  } else if (opcode === 0x6a) {
    skip(8);
    mnemonic = 'push';
  } else if (opcode === 0x69) {
    decodeModRm();
    skip();
    mnemonic = 'imul';
  } else if (opcode === 0x6b) {
    decodeModRm();
    skip(8);
    mnemonic = 'imul';
  } else if (opcode === 0x63) {
    decodeModRm();
    mnemonic = 'arpl';
  } else if (opcode >= 0xa0 && opcode <= 0xa3) {
    skip(32);
    mnemonic = 'mov';
  } else if (opcode === 0xa8 || opcode === 0xa9) {
    skip(opcode === 0xa8 ? 8 : operandSize);
    mnemonic = 'test';
  } else if (opcode >= 0xa4 && opcode <= 0xaf) {
    mnemonic = 'string';
  } else if (opcode === 0xc0 || opcode === 0xc1) {
    decodeModRm();
    skip(8);
    mnemonic = 'shift';
  } else if (opcode >= 0xd0 && opcode <= 0xd3) {
    decodeModRm();
    mnemonic = 'shift';
  } else if (opcode === 0xc6 || opcode === 0xc7) {
    decodeModRm();
    skip(opcode === 0xc6 ? 8 : operandSize);
    mnemonic = 'mov';
  } else if (opcode === 0xc2) {
    skip(16);
    mnemonic = 'ret';
  } else if (opcode === 0xcd) {
    skip(8);
    mnemonic = 'int';
  } else if (opcode === 0xe8 || opcode === 0xe9) {
    ensureByte(buffer, cursor + 3, 'relative branch');
    const displacement = buffer.readInt32LE(cursor);
    cursor += 4;
    target = imageBase + cursor + displacement;
    mnemonic = opcode === 0xe8 ? 'call' : 'jmp';
  } else if (opcode === 0xea) {
    skip(48);
    mnemonic = 'jmp';
  } else if (opcode === 0xeb) {
    ensureByte(buffer, cursor, 'JMP rel8');
    const displacement = signedByte(buffer[cursor]);
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'jmp';
  } else if (opcode >= 0xe0 && opcode <= 0xe3) {
    ensureByte(buffer, cursor, 'LOOP rel8');
    const displacement = signedByte(buffer[cursor]);
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'loop';
  } else if (opcode === 0xf6 || opcode === 0xf7) {
    const register = decodeModRm();
    if (register <= 1) skip(opcode === 0xf6 ? 8 : operandSize);
    mnemonic = 'unary';
  } else if (opcode === 0xfe || opcode === 0xff) {
    decodeModRm();
    mnemonic = 'group3';
  } else if (opcode >= 0xd8 && opcode <= 0xdf) {
    decodeModRm();
    mnemonic = 'x87';
  } else if (opcode <= 0x3f && (opcode & 7) >= 6) {
    mnemonic = `group${opcode.toString(16)}`;
  } else {
    return {
      offset: instructionStart,
      va: imageBase + instructionStart,
      length: 1,
      opcode,
      mnemonic: 'db',
      target: null,
      directCallTarget: null,
      bytesHex: buffer
        .subarray(instructionStart, instructionStart + 1)
        .toString('hex'),
      valid: false,
    };
  }

  const length = cursor - instructionStart;
  if (length <= 0 || cursor > buffer.length) {
    throw new RangeError(
      `decoded x86 instruction exceeds buffer at offset ${instructionStart}`,
    );
  }
  const directCallTarget = opcode === 0xe8 ? target : null;
  return {
    offset: instructionStart,
    va: imageBase + instructionStart,
    length,
    opcode,
    mnemonic,
    target,
    directCallTarget,
    bytesHex: buffer
      .subarray(instructionStart, instructionStart + length)
      .toString('hex'),
    valid: mnemonic !== 'db',
  };
}

export function scanX86SpanDirectCalls(buffer, {
  startVa = 0,
  endInclusive = buffer.length - 1,
} = {}) {
  if (!Buffer.isBuffer(buffer) && !(buffer instanceof Uint8Array)) {
    throw new TypeError('x86 span scanner requires a Buffer or Uint8Array');
  }
  if (buffer.length === 0) {
    throw new RangeError('x86 span scanner requires a non-empty buffer');
  }
  const expectedBytes = endInclusive - startVa + 1;
  if (!Number.isInteger(expectedBytes) || expectedBytes !== buffer.length) {
    throw new RangeError(
      `x86 span bounds ${startVa}..${endInclusive} do not match ${buffer.length} bytes`,
    );
  }
  const instructions = [];
  const directCalls = [];
  let position = 0;
  while (position < buffer.length) {
    const instruction = decodeX86Instruction(buffer, position, startVa);
    instructions.push(instruction);
    if (instruction.directCallTarget !== null) {
      directCalls.push({
        index: instructions.length - 1,
        callerVa: instruction.va,
        resolvedTarget: instruction.directCallTarget,
        bytesHex: instruction.bytesHex,
      });
    }
    position += instruction.length;
  }
  const invalidInstructions = instructions.filter((entry) => !entry.valid);
  if (invalidInstructions.length > 0) {
    throw new Error(
      `x86 span has ${invalidInstructions.length} undecoded byte(s) at `
      + invalidInstructions.map((entry) => `0x${entry.va.toString(16)}`).join(','),
    );
  }
  return {
    startVa,
    endInclusiveVa: endInclusive,
    bytes: buffer.length,
    instructionCount: instructions.length,
    exactEnd: position === buffer.length,
    directCallCount: directCalls.length,
    directCalls,
    instructions,
  };
}
