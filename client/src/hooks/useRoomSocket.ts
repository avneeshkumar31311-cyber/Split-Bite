import { useEffect, useState } from 'react';
import type { ClientToServerEvents, ServerToClientEvents } from '@splitbite/shared';
import { io, type Socket } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';
import { useRoomStore } from '../store/roomStore';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

export function useRoomSocket(roomCode: string | undefined) {
  const token = useAuthStore((s) => s.token);
  const { setRoom, setOnlineUserIds, setFinalizedData, updateSettlement } = useRoomStore();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!roomCode || !token) return;

    const code = roomCode.toUpperCase();
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
    });

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('room:join', { roomCode: code });
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('room:sync', ({ room, onlineUserIds }) => {
      setRoom(room);
      setOnlineUserIds(onlineUserIds);
    });

    socket.on('participant:joined', ({ onlineUserIds }) => {
      setOnlineUserIds(onlineUserIds);
    });

    socket.on('participant:presence', ({ onlineUserIds }) => {
      setOnlineUserIds(onlineUserIds);
    });

    socket.on('cart:updated', ({ room }) => {
      setRoom(room);
    });

    socket.on('room:locked', ({ room }) => {
      setRoom(room);
    });

    socket.on('room:unlocked', ({ room }) => {
      setRoom(room);
    });

    socket.on('bill:finalized', ({ room, snapshot, settlements }) => {
      setFinalizedData(room, snapshot, settlements);
    });

    socket.on('settlement:updated', ({ settlement }) => {
      updateSettlement(settlement);
    });

    return () => {
      socket.emit('room:leave', { roomCode: code });
      socket.disconnect();
      setConnected(false);
    };
  }, [roomCode, token, setRoom, setOnlineUserIds, setFinalizedData, updateSettlement]);

  return { connected };
}
