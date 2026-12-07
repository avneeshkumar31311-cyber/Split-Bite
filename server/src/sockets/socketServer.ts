import type { Server as HttpServer } from 'node:http';
import type { ClientToServerEvents, ServerToClientEvents } from '@splitbite/shared';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { mapRoomToDTO } from '../services/roomMapper.js';
import { getFullRoomByCode } from '../services/roomService.js';
import { verifyAuthToken } from '../utils/jwt.js';

let ioInstance: Server<ClientToServerEvents, ServerToClientEvents> | null = null;

// roomCode -> userId -> Set<socketId>
const roomPresence = new Map<string, Map<string, Set<string>>>();

export function getOnlineUserIds(roomCode: string): string[] {
  const users = roomPresence.get(roomCode.toUpperCase());
  if (!users) return [];
  return [...users.entries()].filter(([, sockets]) => sockets.size > 0).map(([uid]) => uid);
}

function addPresence(roomCode: string, userId: string, socketId: string): void {
  const code = roomCode.toUpperCase();
  if (!roomPresence.has(code)) {
    roomPresence.set(code, new Map());
  }
  const users = roomPresence.get(code)!;
  if (!users.has(userId)) {
    users.set(userId, new Set());
  }
  users.get(userId)!.add(socketId);
}

function removePresence(roomCode: string, userId: string, socketId: string): void {
  const code = roomCode.toUpperCase();
  const users = roomPresence.get(code);
  if (!users) return;
  const sockets = users.get(userId);
  if (!sockets) return;
  sockets.delete(socketId);
  if (sockets.size === 0) {
    users.delete(userId);
  }
  if (users.size === 0) {
    roomPresence.delete(code);
  }
}

export function getIO(): Server<ClientToServerEvents, ServerToClientEvents> | null {
  return ioInstance;
}

export function initSocketServer(httpServer: HttpServer) {
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
      origin: env.CLIENT_URL.split(',').map((s) => s.trim()),
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        typeof socket.handshake.auth?.token === 'string'
          ? socket.handshake.auth.token
          : undefined;

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const payload = verifyAuthToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { id: true, name: true },
      });
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.data.userId = user.id;
      socket.data.userName = user.name;
      socket.data.joinedRooms = new Set<string>();
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;

    socket.on('room:join', async ({ roomCode }, ack) => {
      try {
        const code = roomCode.trim().toUpperCase();
        const fullRoom = await getFullRoomByCode(code);
        const isMember = fullRoom.participants.some((p) => p.userId === userId);
        if (!isMember) {
          ack?.({ ok: false, error: 'Not a participant of this room' });
          return;
        }

        await socket.join(`room:${code}`);
        (socket.data.joinedRooms as Set<string>).add(code);
        addPresence(code, userId, socket.id);

        const onlineUserIds = getOnlineUserIds(code);
        socket.emit('room:sync', {
          room: mapRoomToDTO(fullRoom),
          onlineUserIds,
        });
        socket.to(`room:${code}`).emit('participant:presence', { onlineUserIds });
        ack?.({ ok: true });
      } catch (err) {
        ack?.({
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to join room socket',
        });
      }
    });

    socket.on('room:leave', ({ roomCode }) => {
      const code = roomCode.trim().toUpperCase();
      void socket.leave(`room:${code}`);
      (socket.data.joinedRooms as Set<string>).delete(code);
      removePresence(code, userId, socket.id);
      io.to(`room:${code}`).emit('participant:presence', {
        onlineUserIds: getOnlineUserIds(code),
      });
    });

    socket.on('disconnect', () => {
      const joined = (socket.data.joinedRooms as Set<string>) ?? new Set();
      for (const code of joined) {
        removePresence(code, userId, socket.id);
        io.to(`room:${code}`).emit('participant:presence', {
          onlineUserIds: getOnlineUserIds(code),
        });
      }
    });
  });

  ioInstance = io;
  return io;
}
