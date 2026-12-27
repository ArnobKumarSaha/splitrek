import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatRoomLink, parseRoomLink, parseServer } from '../src/index.ts';

const secret = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMN-_1';

test('a link survives being pasted inside a message', () => {
  const room = { server: 'https://trips.example.com/splitrek', secret };
  assert.deepEqual(parseRoomLink(formatRoomLink(room)), room);
  assert.deepEqual(parseRoomLink(`Join us: ${formatRoomLink(room)}\nSee you!`), room);
});

test('cut, extended or foreign links are refused', () => {
  const link = `https://trips.example.com/join#${secret}`;
  for (const text of ['', link.slice(0, -1), `${link}x`, link.replace('#', '?'), link.replace('/join', '/other')]) {
    assert.equal(parseRoomLink(text), null, text);
  }
});

test('plain http works on a local network only', () => {
  assert.equal(parseServer(' Trips.Example.com/ '), 'https://trips.example.com');
  assert.equal(parseServer('http://192.168.1.4:8080/'), 'http://192.168.1.4:8080');
  for (const text of ['', 'http://trips.example.com', 'http://10.example.com', 'http://localhost.example.com', 'ftp://a.b', 'a b']) {
    assert.equal(parseServer(text), null, text);
  }
});
