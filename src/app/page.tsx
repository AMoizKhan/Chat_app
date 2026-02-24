'use client';

import { useState, useEffect, useCallback } from 'react';
import { SocketProvider, useSocket } from '@/context/SocketContext';
import { RoomList, type Room } from '@/components/chat/RoomList';
import { MessageList, type Message } from '@/components/chat/MessageList';
import { MessageInput } from '@/components/chat/MessageInput';
import { OnlineStatus } from '@/components/chat/OnlineStatus';
import { NotificationToast, type NotificationItem } from '@/components/chat/NotificationToast';
import { CreateRoomModal } from '@/components/chat/CreateRoomModal';

const USER_STORAGE_KEY = 'chat-app-user';

type User = { id: string; username: string };

function ChatContent() {
  const { socket, connected } = useSocket();
  const [user, setUser] = useState<User | null>(null);
  const [usernameInput, setUsernameInput] = useState('');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<{ socketId: string; username: string; userId?: string }[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [loading, setLoading] = useState(false);

  // Load user from storage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(USER_STORAGE_KEY);
      if (stored) {
        const u = JSON.parse(stored) as User;
        if (u?.id && u?.username) setUser(u);
      }
    } catch {
      // ignore
    }
  }, []);

  const addNotification = useCallback((item: Omit<NotificationItem, 'id' | 'createdAt'>) => {
    setNotifications((prev) => [
      ...prev.slice(-9),
      { ...item, id: Math.random().toString(36).slice(2), createdAt: Date.now() },
    ]);
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Register user via API and socket
  const registerUser = useCallback(
    async (name: string) => {
      setLoading(true);
      try {
        const res = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: name.trim() }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          alert(data.error || 'Failed to register');
          return;
        }
        const u = (await res.json()) as User;
        setUser(u);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(u));
        socket?.emit('register', { username: u.username, userId: u.id });
      } finally {
        setLoading(false);
      }
    },
    [socket]
  );

  // Fetch rooms
  const fetchRooms = useCallback(async () => {
    const res = await fetch('/api/rooms');
    if (res.ok) {
      const data = await res.json();
      setRooms(data);
    }
  }, []);

  // Fetch messages for current room
  const fetchMessages = useCallback(async (roomId: string) => {
    const res = await fetch(`/api/messages?roomId=${encodeURIComponent(roomId)}`);
    if (res.ok) {
      const data = await res.json();
      setMessages(data);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchRooms();
  }, [user, fetchRooms]);

  // Re-register with socket when user is already logged in and socket connects
  useEffect(() => {
    if (user && connected && socket) {
      socket.emit('register', { username: user.username, userId: user.id });
    }
  }, [user, connected, socket]);

  useEffect(() => {
    if (!currentRoomId) {
      setMessages([]);
      return;
    }
    fetchMessages(currentRoomId);
    socket?.emit('join_room', currentRoomId);
    return () => {
      socket?.emit('leave_room', currentRoomId);
    };
  }, [currentRoomId, socket, fetchMessages]);

  // Socket listeners
  useEffect(() => {
    if (!socket || !user) return;
    socket.on('online_list', (list: { socketId: string; username: string; userId?: string }[]) => {
      setOnlineUsers(list);
    });
    socket.on('user_online', (u: { username: string; userId?: string; socketId: string }) => {
      setOnlineUsers((prev) => {
        if (prev.some((x) => x.username === u.username)) return prev;
        return [...prev, { ...u, socketId: u.socketId || '' }];
      });
    });
    socket.on('user_offline', (u: { username: string }) => {
      setOnlineUsers((prev) => prev.filter((x) => x.username !== u.username));
    });
    socket.on('user_joined_room', (payload: { roomId: string; username: string }) => {
      if (payload.roomId === currentRoomId && payload.username !== user.username) {
        addNotification({ message: `${payload.username} joined the room`, type: 'join', roomId: payload.roomId, username: payload.username });
      }
    });
    socket.on('user_left_room', (payload: { roomId: string; username: string }) => {
      if (payload.roomId === currentRoomId) {
        addNotification({ message: `${payload.username} left the room`, type: 'leave', roomId: payload.roomId, username: payload.username });
      }
    });
    socket.on('new_message', (payload: { roomId: string; username: string; text: string; id?: string; createdAt?: string; attachment?: { url: string; type: 'image' | 'video'; filename?: string } }) => {
      if (payload.roomId === currentRoomId) {
        setMessages((prev) => [
          ...prev,
          {
            id: payload.id || `tmp-${Date.now()}`,
            username: payload.username,
            text: payload.text || '',
            createdAt: payload.createdAt || new Date().toISOString(),
            ...(payload.attachment && { attachment: payload.attachment }),
          },
        ]);
      } else {
        addNotification({
          message: `${payload.username} in another room: ${payload.text.slice(0, 30)}${payload.text.length > 30 ? '…' : ''}`,
          type: 'message',
          roomId: payload.roomId,
          username: payload.username,
        });
      }
    });
    socket.on('user_typing', (payload: { roomId: string; username: string }) => {
      if (payload.roomId === currentRoomId && payload.username !== user.username) {
        setTypingUsers((prev) => (prev.includes(payload.username) ? prev : [...prev, payload.username]));
      }
    });
    socket.on('user_stop_typing', (payload: { roomId: string; username: string }) => {
      if (payload.roomId === currentRoomId) {
        setTypingUsers((prev) => prev.filter((u) => u !== payload.username));
      }
    });
    return () => {
      socket.off('online_list');
      socket.off('user_online');
      socket.off('user_offline');
      socket.off('user_joined_room');
      socket.off('user_left_room');
      socket.off('new_message');
      socket.off('user_typing');
      socket.off('user_stop_typing');
    };
  }, [socket, user, currentRoomId, addNotification]);

  const handleSendMessage = useCallback(
    async (text: string, attachment?: { url: string; type: 'image' | 'video'; filename?: string }) => {
      if (!currentRoomId || !user) return;
      if (!text.trim() && !attachment) return;
      try {
        const res = await fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomId: currentRoomId,
            userId: user.id,
            username: user.username,
            text: text.trim(),
            ...(attachment && { attachment }),
          }),
        });
        if (!res.ok) return;
        const saved = await res.json();
        socket?.emit('send_message', {
          roomId: currentRoomId,
          username: user.username,
          text: saved.text,
          id: saved.id,
          createdAt: saved.createdAt,
          ...(saved.attachment && { attachment: saved.attachment }),
        });
        setMessages((prev) => [
          ...prev,
          {
            id: saved.id,
            username: user.username,
            text: saved.text,
            createdAt: saved.createdAt,
            ...(saved.attachment && { attachment: saved.attachment }),
          },
        ]);
      } catch {
        // ignore
      }
    },
    [currentRoomId, user, socket]
  );

  const handleCreateRoom = useCallback(
    async (name: string) => {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        const room = await res.json();
        setRooms((prev) => [...prev, { id: room.id, name: room.name }]);
        setCurrentRoomId(room.id);
      }
    },
    []
  );

  // Login screen — responsive
  if (!user) {
    return (
      <div className="flex min-h-[100dvh] min-h-screen items-center justify-center bg-slate-100 dark:bg-slate-950 p-4 safe-area-inset">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-700 dark:bg-slate-900 sm:p-8">
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 sm:text-2xl mb-2">Chat App</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Enter your username to start</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (usernameInput.trim()) registerUser(usernameInput.trim());
            }}
          >
            <input
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="Username"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !usernameInput.trim()}
              className="mt-4 w-full rounded-xl bg-indigo-600 py-3 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 touch-manipulation"
            >
              {loading ? 'Joining…' : 'Join Chat'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Mobile: show either room list or chat (single view). Desktop: sidebar + main.
  const showRoomListOnMobile = !currentRoomId;
  const showChatOnMobile = !!currentRoomId;

  return (
    <div className="flex h-[100dvh] h-screen flex-col overflow-hidden bg-slate-100 dark:bg-slate-950">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900 sm:px-4 sm:py-3">
        {/* Mobile: back button when in chat */}
        {currentRoomId ? (
          <button
            type="button"
            onClick={() => setCurrentRoomId(null)}
            className="md:hidden flex items-center gap-2 rounded-lg p-2 -ml-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 touch-manipulation"
            aria-label="Back to rooms"
          >
            <span className="text-xl leading-none" aria-hidden>←</span>
            <span className="font-medium text-slate-800 dark:text-slate-100 truncate max-w-[140px] sm:max-w-[200px]">
              {rooms.find((r) => r.id === currentRoomId)?.name ?? 'Room'}
            </span>
          </button>
        ) : (
          <h1 className="text-base font-semibold text-slate-800 dark:text-slate-100 sm:text-lg truncate">Chat App</h1>
        )}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 sm:px-2.5 text-xs font-medium ${
              connected ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            <span className="hidden sm:inline">{connected ? 'Online' : 'Connecting…'}</span>
          </span>
          <span className="text-sm text-slate-600 dark:text-slate-400 truncate max-w-[80px] sm:max-w-none">{user.username}</span>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Sidebar: hidden on mobile when chat is shown; always visible on md+ */}
        <aside
          className={`shrink-0 flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700
            ${showRoomListOnMobile ? 'flex w-full' : 'hidden'} md:flex md:w-64 md:max-w-[280px]`}
        >
          <RoomList
            rooms={rooms}
            currentRoomId={currentRoomId}
            onSelectRoom={(id) => {
              setCurrentRoomId(id);
            }}
            onCreateRoom={() => setShowCreateRoom(true)}
          />
          <div className="p-2 border-t border-slate-200 dark:border-slate-700 md:max-h-[40%] overflow-hidden flex flex-col min-h-0">
            <OnlineStatus users={onlineUsers} />
          </div>
        </aside>

        {/* Main chat: hidden on mobile when room list is shown; always visible on md+ */}
        <main
          className={`flex-1 flex flex-col min-w-0 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700
            ${showChatOnMobile ? 'flex' : 'hidden'} md:flex md:rounded-l-xl md:border md:border-l-0 shadow-sm`}
        >
          {currentRoomId ? (
            <>
              <div className="hidden md:block border-b border-slate-200 px-4 py-2 dark:border-slate-700 shrink-0">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {rooms.find((r) => r.id === currentRoomId)?.name ?? 'Room'}
                </p>
              </div>
              <MessageList
                messages={messages}
                currentUsername={user.username}
                typingUsers={typingUsers}
              />
              <MessageInput
                onSend={handleSendMessage}
                onTypingStart={() =>
                  socket?.emit('typing_start', { roomId: currentRoomId, username: user.username })
                }
                onTypingStop={() =>
                  socket?.emit('typing_stop', { roomId: currentRoomId, username: user.username })
                }
                disabled={!connected}
              />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-6 text-center text-slate-500 dark:text-slate-400 text-sm sm:text-base">
              Select a room or create one to start chatting
            </div>
          )}
        </main>
      </div>

      <NotificationToast notifications={notifications} onDismiss={dismissNotification} />
      {showCreateRoom && (
        <CreateRoomModal
          onClose={() => setShowCreateRoom(false)}
          onCreate={handleCreateRoom}
        />
      )}
    </div>
  );
}

export default function ChatPage() {
  return (
    <SocketProvider>
      <ChatContent />
    </SocketProvider>
  );
}
