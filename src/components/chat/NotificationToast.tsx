'use client';

export interface NotificationItem {
  id: string;
  message: string;
  type: 'message' | 'join' | 'leave' | 'typing' | 'info';
  roomId?: string;
  username?: string;
  createdAt: number;
}

export function NotificationToast({
  notifications,
  onDismiss,
}: {
  notifications: NotificationItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="fixed top-4 left-2 right-2 sm:left-auto sm:right-4 z-50 flex flex-col gap-2 w-[calc(100%-1rem)] sm:w-full sm:max-w-sm">
      {notifications.map((n) => (
        <div
          key={n.id}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 sm:px-4 sm:py-3 shadow-lg dark:border-slate-700 dark:bg-slate-800"
          role="alert"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm text-slate-700 dark:text-slate-200">{n.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(n.id)}
              className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-300"
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
