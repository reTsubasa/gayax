export const CHARACTER_MESH_PACKAGE_SCHEMA = 1;
export const CHARACTER_MESH_PACKAGE_FORMAT = 'gayax-static-mesh-v1';
export const CHARACTER_MESH_COORDINATE_SYSTEM = Object.freeze({
  source: 'nif-z-up-right-handed',
  target: 'webgl-y-up-right-handed',
  transform: '(x, y, z) -> (x, z, -y)',
  determinant: 1,
  sourceUnits: 'original-client-units',
});

const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const BASE64_LOOKUP = new Uint8Array(256).fill(255);
for (let index = 0; index < BASE64_ALPHABET.length; index += 1) {
  BASE64_LOOKUP[BASE64_ALPHABET.charCodeAt(index)] = index;
}

function toUint8Array(value) {
  if (value instanceof Uint8Array) {
    return value;
  }
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  }
  if (value instanceof ArrayBuffer) {
    return new Uint8Array(value);
  }
  if (Array.isArray(value)) {
    return Uint8Array.from(value);
  }
  throw new TypeError('需要 Uint8Array、ArrayBuffer 或字节数组');
}

export function encodeBase64(value) {
  const bytes = toUint8Array(value);
  const parts = [];
  let part = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index];
    const hasSecond = index + 1 < bytes.length;
    const hasThird = index + 2 < bytes.length;
    const second = hasSecond ? bytes[index + 1] : 0;
    const third = hasThird ? bytes[index + 2] : 0;
    part += BASE64_ALPHABET[first >> 2];
    part += BASE64_ALPHABET[((first & 0x03) << 4) | (second >> 4)];
    part += hasSecond
      ? BASE64_ALPHABET[((second & 0x0f) << 2) | (third >> 6)]
      : '=';
    part += hasThird ? BASE64_ALPHABET[third & 0x3f] : '=';
    if (part.length >= 8192) {
      parts.push(part);
      part = '';
    }
  }
  if (part.length > 0) {
    parts.push(part);
  }
  return parts.join('');
}

export function decodeBase64(value) {
  if (typeof value !== 'string') {
    throw new TypeError('Base64 输入必须是字符串');
  }
  if (value.length % 4 !== 0) {
    throw new SyntaxError('Base64 长度必须是 4 的倍数');
  }
  if (value.length === 0) {
    return new Uint8Array(0);
  }
  let padding = 0;
  if (value.endsWith('==')) {
    padding = 2;
  } else if (value.endsWith('=')) {
    padding = 1;
  }
  const output = new Uint8Array((value.length / 4) * 3 - padding);
  let outputIndex = 0;
  for (let index = 0; index < value.length; index += 4) {
    const code0 = value.charCodeAt(index);
    const code1 = value.charCodeAt(index + 1);
    const code2 = value.charCodeAt(index + 2);
    const code3 = value.charCodeAt(index + 3);
    const digit0 = BASE64_LOOKUP[code0];
    const digit1 = BASE64_LOOKUP[code1];
    if (digit0 === 255 || digit1 === 255) {
      throw new SyntaxError('Base64 含无效字符');
    }
    const isLast = index + 4 === value.length;
    const pad2 = code2 === 61;
    const pad3 = code3 === 61;
    if ((pad2 || pad3) && (!isLast || (pad2 && !pad3))) {
      throw new SyntaxError('Base64 填充符位置无效');
    }
    const digit2 = pad2 ? 0 : BASE64_LOOKUP[code2];
    const digit3 = pad3 ? 0 : BASE64_LOOKUP[code3];
    if (digit2 === 255 || digit3 === 255) {
      throw new SyntaxError('Base64 含无效字符');
    }
    const combined =
      (digit0 << 18) | (digit1 << 12) | (digit2 << 6) | digit3;
    output[outputIndex] = (combined >> 16) & 0xff;
    outputIndex += 1;
    if (!pad2) {
      output[outputIndex] = (combined >> 8) & 0xff;
      outputIndex += 1;
    }
    if (!pad3) {
      output[outputIndex] = combined & 0xff;
      outputIndex += 1;
    }
  }
  return output;
}

export function encodeFloat32ArrayBase64(values) {
  const typed = values instanceof Float32Array
    ? values
    : Float32Array.from(values);
  const bytes = new Uint8Array(typed.length * 4);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let index = 0; index < typed.length; index += 1) {
    view.setFloat32(index * 4, typed[index], true);
  }
  return encodeBase64(bytes);
}

export function decodeFloat32ArrayBase64(value) {
  const bytes = decodeBase64(value);
  if (bytes.byteLength % 4 !== 0) {
    throw new RangeError('Float32Array Base64 字节数不是 4 的倍数');
  }
  const result = new Float32Array(bytes.byteLength / 4);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let index = 0; index < result.length; index += 1) {
    result[index] = view.getFloat32(index * 4, true);
  }
  return result;
}

export function encodeUint16ArrayBase64(values) {
  const typed = values instanceof Uint16Array
    ? values
    : Uint16Array.from(values);
  const bytes = new Uint8Array(typed.length * 2);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let index = 0; index < typed.length; index += 1) {
    view.setUint16(index * 2, typed[index], true);
  }
  return encodeBase64(bytes);
}

export function decodeUint16ArrayBase64(value) {
  const bytes = decodeBase64(value);
  if (bytes.byteLength % 2 !== 0) {
    throw new RangeError('Uint16Array Base64 字节数不是 2 的倍数');
  }
  const result = new Uint16Array(bytes.byteLength / 2);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let index = 0; index < result.length; index += 1) {
    result[index] = view.getUint16(index * 2, true);
  }
  return result;
}

export function transformNifPointToYUp(point) {
  const [x, y, z] = point;
  return [x, z, -y];
}

export function transformNifDirectionToYUp(direction) {
  const [x, y, z] = direction;
  return [x, z, -y];
}

export function encodePrimitiveBuffers({
  positions,
  normals,
  uvs,
  indices,
}) {
  return {
    positions: encodeFloat32ArrayBase64(positions),
    normals: encodeFloat32ArrayBase64(normals),
    uvs: encodeFloat32ArrayBase64(uvs),
    indices: encodeUint16ArrayBase64(indices),
  };
}

export function decodePrimitiveGeometry(primitive) {
  if (!primitive || typeof primitive !== 'object' || !primitive.buffers) {
    throw new TypeError('模型 primitive 缺少 buffers');
  }
  return {
    positions: decodeFloat32ArrayBase64(primitive.buffers.positions),
    normals: decodeFloat32ArrayBase64(primitive.buffers.normals),
    uvs: decodeFloat32ArrayBase64(primitive.buffers.uvs),
    indices: decodeUint16ArrayBase64(primitive.buffers.indices),
  };
}

export function validatePrimitiveGeometry(primitive, geometry) {
  const {
    positions,
    normals,
    uvs,
    indices,
  } = geometry;
  if (positions.length % 3 !== 0) {
    throw new RangeError(`${primitive.id} positions 长度不是 3 的倍数`);
  }
  if (normals.length !== positions.length) {
    throw new RangeError(`${primitive.id} normals 与 positions 长度不一致`);
  }
  const vertexCount = positions.length / 3;
  if (uvs.length !== vertexCount * 2) {
    throw new RangeError(`${primitive.id} uvs 长度与顶点数不一致`);
  }
  if (indices.length % 3 !== 0) {
    throw new RangeError(`${primitive.id} indices 长度不是 3 的倍数`);
  }
  for (let index = 0; index < positions.length; index += 1) {
    if (!Number.isFinite(positions[index])) {
      throw new RangeError(`${primitive.id} positions[${index}] 非有限值`);
    }
  }
  for (let index = 0; index < normals.length; index += 1) {
    if (!Number.isFinite(normals[index])) {
      throw new RangeError(`${primitive.id} normals[${index}] 非有限值`);
    }
  }
  for (let index = 0; index < uvs.length; index += 1) {
    if (!Number.isFinite(uvs[index])) {
      throw new RangeError(`${primitive.id} uvs[${index}] 非有限值`);
    }
  }
  for (let index = 0; index < indices.length; index += 1) {
    if (indices[index] >= vertexCount) {
      throw new RangeError(
        `${primitive.id} index[${index}]=${indices[index]} 越界，顶点数 ${vertexCount}`,
      );
    }
  }
  return {
    vertexCount,
    triangleCount: indices.length / 3,
  };
}

export function decodeCharacterModelPackage(modelPackage) {
  if (
    !modelPackage
    || modelPackage.schema !== CHARACTER_MESH_PACKAGE_SCHEMA
    || modelPackage.format !== CHARACTER_MESH_PACKAGE_FORMAT
  ) {
    throw new TypeError('不是受支持的 Gayax 角色网格模型包');
  }
  return {
    ...modelPackage,
    lods: modelPackage.lods.map((lod) => ({
      ...lod,
      primitives: lod.primitives.map((primitive) => {
        const { buffers, ...metadata } = primitive;
        const geometry = decodePrimitiveGeometry(primitive);
        validatePrimitiveGeometry(primitive, geometry);
        return {
          ...metadata,
          geometry,
        };
      }),
    })),
  };
}
