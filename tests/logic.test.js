import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLink } from '../js/imgur.js';
import { crc32, zip } from '../js/zip.js';

test('album, gallery and titled links', () => {
  for (const link of ['AbC12', 'imgur.com/a/AbC12/', 'https://imgur.com/a/my-title-AbC12?x=1', 'https://imgur.com/gallery/AbC12']) {
    assert.deepEqual(parseLink(link), { kind: 'album', id: 'AbC12' }, link);
  }
});

test('page links and direct files', () => {
  assert.deepEqual(parseLink('https://imgur.com/AbC12'), { kind: 'image', id: 'AbC12' });
  assert.equal(parseLink('https://i.imgur.com/AbC12.gifv').file.link, 'https://i.imgur.com/AbC12.mp4');
});

test('other sites are rejected', () => {
  for (const link of ['', 'https://example.com/a/AbC12', 'https://imgur.com.evil.test/x.png', 'not a link']) {
    assert.equal(parseLink(link), null, link);
  }
});

test('ZIP has the right checksum and file count', async () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  const bytes = new Uint8Array(await zip([{ name: 'a.txt', data: new Uint8Array([1]) }]).arrayBuffer());
  assert.equal(new DataView(bytes.buffer).getUint16(bytes.length - 12, true), 1);
});
