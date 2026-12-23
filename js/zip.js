// A minimal ZIP writer. Files are stored uncompressed: images are already compressed.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});

export function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function record(size, fields) {
  const view = new DataView(new ArrayBuffer(size));
  for (const [offset, bytes, value] of fields) {
    if (bytes === 2) view.setUint16(offset, value, true);
    else view.setUint32(offset, value, true);
  }
  return new Uint8Array(view.buffer);
}

/** @param {{name: string, data: Uint8Array}[]} files */
export function zip(files) {
  const encoder = new TextEncoder();
  const body = [];
  const directory = [];
  let offset = 0;
  const date = 0x21; // 1 January 1980, the earliest ZIP can express

  for (const { name, data } of files) {
    const encoded = encoder.encode(name);
    const crc = crc32(data);
    const local = record(30, [[0, 4, 0x04034b50], [4, 2, 20], [6, 2, 0x800], [12, 2, date], [14, 4, crc], [18, 4, data.length], [22, 4, data.length], [26, 2, encoded.length]]);
    const central = record(46, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], [8, 2, 0x800], [14, 2, date], [16, 4, crc], [20, 4, data.length], [24, 4, data.length], [28, 2, encoded.length], [42, 4, offset]]);
    body.push(local, encoded, data);
    directory.push(central, encoded);
    offset += local.length + encoded.length + data.length;
  }

  const size = directory.reduce((total, part) => total + part.length, 0);
  const end = record(22, [[0, 4, 0x06054b50], [8, 2, files.length], [10, 2, files.length], [12, 4, size], [16, 4, offset]]);
  return new Blob([...body, ...directory, end], { type: 'application/zip' });
}
