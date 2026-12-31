import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { setDiscordEnabled } from '../src/config';
import { init } from '../src/integrations/discord-presence';
import { quit } from './mocks/appLifecycle';
import { FakePlayer } from './mocks/player';

// discord-presence.test.ts replaces the library with a fake that behaves like
// the version it was written for, so it passes whatever an update changes. Here
// the real library talks to a socket.

const HANDSHAKE = 0;
const FRAME = 1;
const PING = 3;
const PONG = 4;
const HEADER_SIZE = 8;

interface Request {
  cmd: string;
  nonce: string;
  args: { activity?: { details: string } };
}

function encode(opcode: number, data: unknown): Buffer {
  const body = Buffer.from(JSON.stringify(data));
  const header = Buffer.alloc(HEADER_SIZE);
  header.writeUInt32LE(opcode, 0);
  header.writeUInt32LE(body.length, 4);
  return Buffer.concat([header, body]);
}

/** The part of Discord that Tonic talks to. */
class FakeDiscord {
  /** The song titles it was asked to show. */
  readonly songs: string[] = [];
  private server: net.Server | undefined;
  private readonly sockets = new Set<net.Socket>();

  constructor(private readonly socketPath: string) {}

  async start(): Promise<void> {
    const server = net.createServer(socket => this.accept(socket));
    this.server = server;
    await new Promise<void>(resolve => server.listen(this.socketPath, resolve));
  }

  /** Ends as Discord does when it is closed: the connection breaks off without a message. */
  async end(): Promise<void> {
    const server = this.server;
    if (!server) return;
    this.server = undefined;
    const closed = new Promise<void>(resolve => server.close(() => resolve()));
    for (const socket of this.sockets) socket.destroy();
    await closed;
  }

  private accept(socket: net.Socket): void {
    this.sockets.add(socket);
    socket.on('close', () => this.sockets.delete(socket));
    let buffer = Buffer.alloc(0);
    socket.on('data', chunk => {
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length >= HEADER_SIZE) {
        const end = HEADER_SIZE + buffer.readUInt32LE(4);
        if (buffer.length < end) return;
        this.answer(socket, buffer.readUInt32LE(0), buffer.toString('utf8', HEADER_SIZE, end));
        buffer = buffer.subarray(end);
      }
    });
  }

  private answer(socket: net.Socket, opcode: number, body: string): void {
    if (opcode === HANDSHAKE) {
      const data = { v: 1, config: {}, user: { id: '1', username: 'test' } };
      socket.write(encode(FRAME, { cmd: 'DISPATCH', evt: 'READY', nonce: null, data }));
    } else if (opcode === PING) {
      socket.write(encode(PONG, JSON.parse(body)));
    } else if (opcode === FRAME) {
      const { cmd, nonce, args } = JSON.parse(body) as Request;
      if (args.activity) this.songs.push(args.activity.details);
      socket.write(encode(FRAME, { cmd, evt: null, nonce, data: args.activity ?? null }));
    }
  }
}

describe('discord presence with the real library', () => {
  let dir: string;
  let discord: FakeDiscord;

  beforeEach(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tonic-'));
    // The library looks for Discord in this folder, so it can't reach a real one.
    vi.stubEnv('XDG_RUNTIME_DIR', dir);
    discord = new FakeDiscord(path.join(dir, 'discord-ipc-0'));
    await discord.start();
  });

  afterEach(async () => {
    quit();
    await discord.end();
    vi.unstubAllEnvs();
    fs.rmSync(dir, { recursive: true });
  });

  // Don't start another song while Discord is closed: a library that misses the
  // end of the connection then blocks the whole test run instead of failing.
  it('shows the song again after Discord was closed and reopened', async () => {
    setDiscordEnabled(true);
    const player = new FakePlayer();
    init({ player, getMainWindow: () => null });
    player.emitNowPlaying({ name: 'Blue Monday' });

    await vi.waitFor(() => expect(discord.songs).toEqual(['Blue Monday']), 4000);
    await discord.end();
    await discord.start();
    await vi.waitFor(() => expect(discord.songs).toEqual(['Blue Monday', 'Blue Monday']), 6000);
  }, 15_000);
});
