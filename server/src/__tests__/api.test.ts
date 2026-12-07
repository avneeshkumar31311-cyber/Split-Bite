import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { io as ioClient } from 'socket.io-client';
import { createApp } from '../app.js';
import { prisma } from '../config/prisma.js';
import { initSocketServer } from '../sockets/socketServer.js';

const app = createApp();
let server: http.Server;
let baseUrl: string;

beforeAll(async () => {
  await prisma.$connect();
  server = http.createServer(app);
  initSocketServer(server);
  await new Promise<void>((resolve) => {
    server.listen(0, () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await prisma.$disconnect();
});

describe('SplitBite API & Real-Time Integration', () => {
  let hostToken = '';
  let memberToken = '';
  let roomCode = '';
  let addedItemId = '';
  let settlementId = '';

  it('GET /api/health returns healthy and demo mode metadata', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.provider.mode).toBe('demo');
  });

  it('creates guest sessions for host and member', async () => {
    const hostRes = await request(app)
      .post('/api/auth/guest')
      .send({ name: 'Test Host', upiId: 'testhost@okaxis' });
    expect(hostRes.status).toBe(201);
    hostToken = hostRes.body.data.token;

    const memberRes = await request(app)
      .post('/api/auth/guest')
      .send({ name: 'Test Member' });
    expect(memberRes.status).toBe(201);
    memberToken = memberRes.body.data.token;
  });

  it('creates a room and rejects invalid room codes', async () => {
    const createRes = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ restaurantId: 'demo-rest-1', feeSplitMode: 'PROPORTIONAL' });
    expect(createRes.status).toBe(201);
    roomCode = createRes.body.data.room.code;
    expect(roomCode).toHaveLength(8);

    const badJoin = await request(app)
      .post('/api/rooms/join')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ code: 'NOTFOUND' });
    expect(badJoin.status).toBe(404);
  });

  it('allows member to join and receives Socket.IO room:sync and cart:updated', async () => {
    const joinRes = await request(app)
      .post('/api/rooms/join')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ code: roomCode });
    expect(joinRes.status).toBe(200);
    expect(joinRes.body.data.room.participants).toHaveLength(2);

    const socket = ioClient(baseUrl, {
      auth: { token: memberToken },
      transports: ['websocket'],
    });

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Socket sync timeout')), 4000);
      socket.on('connect', () => {
        socket.emit('room:join', { roomCode });
      });
      socket.on('room:sync', (payload) => {
        clearTimeout(timeout);
        expect(payload.room.code).toBe(roomCode);
        resolve();
      });
      socket.on('connect_error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });

    const cartEventPromise = new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('cart:updated timeout')), 4000);
      socket.on('cart:updated', (payload) => {
        clearTimeout(timeout);
        expect(payload.items.length).toBeGreaterThanOrEqual(1);
        resolve();
      });
    });

    // Idempotent add item (same clientRequestId twice should only add 1 item)
    const reqId = `req-${Date.now()}`;
    const add1 = await request(app)
      .post(`/api/rooms/${roomCode}/items`)
      .set('Authorization', `Bearer ${hostToken}`)
      .send({
        externalItemId: 'item-p1',
        quantity: 1,
        customizations: [],
        isShared: false,
        clientRequestId: reqId,
      });
    expect(add1.status).toBe(201);
    addedItemId = add1.body.data.room.items[0].id;

    await cartEventPromise;
    socket.disconnect();

    const addDup = await request(app)
      .post(`/api/rooms/${roomCode}/items`)
      .set('Authorization', `Bearer ${hostToken}`)
      .send({
        externalItemId: 'item-p1',
        quantity: 1,
        customizations: [],
        isShared: false,
        clientRequestId: reqId,
      });
    expect(addDup.status).toBe(201);
    expect(addDup.body.data.room.items).toHaveLength(1);
  });

  it('prevents unauthorized host operations by member', async () => {
    const lockByMember = await request(app)
      .post(`/api/rooms/${roomCode}/lock`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(lockByMember.status).toBe(403);

    // Member also cannot delete host's item
    const deleteOther = await request(app)
      .delete(`/api/rooms/${roomCode}/items/${addedItemId}`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(deleteOther.status).toBe(403);
  });

  it('adds member item, locks room, prevents edits after lock, and finalizes bill once', async () => {
    const addMemberItem = await request(app)
      .post(`/api/rooms/${roomCode}/items`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        externalItemId: 'item-p3',
        quantity: 1,
        isShared: false,
      });
    expect(addMemberItem.status).toBe(201);

    const lockRes = await request(app)
      .post(`/api/rooms/${roomCode}/lock`)
      .set('Authorization', `Bearer ${hostToken}`);
    expect(lockRes.status).toBe(200);
    expect(lockRes.body.data.room.status).toBe('LOCKED');

    // Adding after lock fails
    const addLocked = await request(app)
      .post(`/api/rooms/${roomCode}/items`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ externalItemId: 'item-p4', quantity: 1 });
    expect(addLocked.status).toBe(400);

    // Finalize order
    const finRes = await request(app)
      .post(`/api/rooms/${roomCode}/bill/finalize`)
      .set('Authorization', `Bearer ${hostToken}`);
    expect(finRes.status).toBe(201);
    expect(finRes.body.data.snapshot.grandTotalPaise).toBeGreaterThan(0);
    expect(finRes.body.data.settlements).toHaveLength(1);
    settlementId = finRes.body.data.settlements[0].id;

    // Duplicate finalization fails with 409
    const finDup = await request(app)
      .post(`/api/rooms/${roomCode}/bill/finalize`)
      .set('Authorization', `Bearer ${hostToken}`);
    expect(finDup.status).toBe(409);

    // Snapshot is persisted
    const snapRes = await request(app)
      .get(`/api/rooms/${roomCode}/bill/snapshot`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(snapRes.status).toBe(200);
    expect(snapRes.body.data.snapshot.id).toBe(finRes.body.data.snapshot.id);
  });

  it('enforces settlement state transitions (PENDING -> CLAIMED_PAID -> CONFIRMED)', async () => {
    // Host cannot claim member's payment
    const badClaim = await request(app)
      .post(`/api/settlements/${settlementId}/claim`)
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ upiRef: 'UTR123' });
    expect(badClaim.status).toBe(403);

    // Member claims payment
    const claimRes = await request(app)
      .post(`/api/settlements/${settlementId}/claim`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ upiRef: 'UTR456789' });
    expect(claimRes.status).toBe(200);
    expect(claimRes.body.data.settlement.status).toBe('CLAIMED_PAID');

    // Member cannot confirm their own payment
    const badConfirm = await request(app)
      .post(`/api/settlements/${settlementId}/confirm`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(badConfirm.status).toBe(403);

    // Host confirms payment -> room transitions to SETTLED
    const confirmRes = await request(app)
      .post(`/api/settlements/${settlementId}/confirm`)
      .set('Authorization', `Bearer ${hostToken}`);
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.data.settlement.status).toBe('CONFIRMED');

    const roomAfter = await request(app)
      .get(`/api/rooms/${roomCode}`)
      .set('Authorization', `Bearer ${hostToken}`);
    expect(roomAfter.body.data.room.status).toBe('SETTLED');
  });
});
