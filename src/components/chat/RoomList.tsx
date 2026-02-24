'use client';

export type Room = { id: string; name: string };

export function RoomList({
  rooms,
  currentRoomId,
  onSelectRoom,
  onCreateRoom,
}: {
  rooms: Room[];
  currentRoomId: string | null;
  onSelectRoom: (id: string) => void;
  onCreateRoom: () => void;
}) {
  return (
    <div className="flex flex-col h-full min-h-0 bg-white dark:bg-slate-900">
      <div className="p-3 sm:p-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between shrink-0">
        <h2 className="font-semibold text-slate-800 dark:text-slate-100 text-sm sm:text-base">Rooms</h2>
        <button
          type="button"
          onClick={onCreateRoom}
          className="rounded-lg sm:rounded-md bg-indigo-600 px-3 py-2 sm:py-1.5 text-sm font-medium text-white hover:bg-indigo-500 active:bg-indigo-700 touch-manipulation"
        >
          + New
        </button>
      </div>
      <ul className="flex-1 overflow-y-auto overflow-x-hidden p-2 min-h-0">
        {rooms.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => onSelectRoom(r.id)}
              className={`w-full rounded-lg px-3 py-2.5 sm:py-2 text-left text-sm transition-colors touch-manipulation ${
                currentRoomId === r.id
                  ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200'
                  : 'text-slate-700 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:active:bg-slate-700'
              }`}
            >
              # {r.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
