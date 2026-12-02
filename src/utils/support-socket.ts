import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../components/store/auth';

function getSocketBaseUrl(): string {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
  try {
    const parsed = new URL(apiUrl);
    return parsed.origin;
  } catch {
    return apiUrl.replace(/\/api\/v1\/?$/, '');
  }
}

export function useAdminSupportSocket(activeConversationId?: string | null) {
  const storeToken = useAuthStore((state) => state.accessToken);
  const accessToken =
    storeToken ||
    (typeof window !== 'undefined'
      ? localStorage.getItem('accessToken') || localStorage.getItem('admin_token')
      : null);

  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);

  useEffect(() => {
    if (!accessToken) return;

    const socket = io(getSocketBaseUrl(), {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      if (activeConversationId) {
        socket.emit('join_conversation', activeConversationId);
      }
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
      setOnlineUserIds([]);
    });

    socket.on('online_users', (payload: { userIds?: string[] }) => {
      setOnlineUserIds(Array.isArray(payload?.userIds) ? payload.userIds : []);
    });

    socket.on('presence_update', (payload: { userId: string; isOnline: boolean }) => {
      if (!payload?.userId) return;
      setOnlineUserIds((prev) => {
        if (payload.isOnline) {
          return prev.includes(payload.userId) ? prev : [...prev, payload.userId];
        }
        return prev.filter((id) => id !== payload.userId);
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
      setOnlineUserIds([]);
    };
  }, [accessToken]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !activeConversationId) return;
    if (socket.connected) {
      socket.emit('join_conversation', activeConversationId);
    }
    return () => {
      if (socket.connected) {
        socket.emit('leave_conversation', activeConversationId);
      }
    };
  }, [activeConversationId]);

  return {
    socket: socketRef.current,
    isConnected,
    onlineUserIds,
  };
}
