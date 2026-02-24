'use client';

type OnlineUser = { socketId: string; username: string; userId?: string };

export function OnlineStatus({ users }: { users: OnlineUser[] }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-2 sm:p-3 dark:border-slate-700 dark:bg-slate-800/80 min-h-0 overflow-hidden flex flex-col">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 sm:mb-2 shrink-0">
        Online ({users.length})
      </h3>
      <ul className="space-y-1 overflow-y-auto min-h-0 text-xs sm:text-sm">
        {users.map((u) => (
          <li key={u.socketId} className="flex items-center gap-2 min-w-0">
            <span
              className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-emerald-500 shrink-0"
              title="Online"
              aria-hidden
            />
            <span className="text-slate-700 dark:text-slate-200 truncate">{u.username}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
