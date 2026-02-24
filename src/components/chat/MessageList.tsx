'use client';

import Image from 'next/image';

export type MessageAttachment = {
  url: string;
  type: 'image' | 'video';
  filename?: string;
};

export type Message = {
  id: string;
  username: string;
  text: string;
  createdAt: string;
  userId?: string;
  attachment?: MessageAttachment;
};

export function MessageList({
  messages,
  currentUsername,
  typingUsers,
}: {
  messages: Message[];
  currentUsername: string;
  typingUsers: string[];
}) {
  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4 space-y-3 min-h-0">
      {messages.map((m) => (
        <div
          key={m.id}
          className={`flex flex-col max-w-[85%] min-w-0 w-fit ${
            m.username === currentUsername ? 'ml-auto items-end' : 'items-start'
          }`}
        >
          <span className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">
            {m.username}
            {m.username === currentUsername && ' (you)'}
          </span>
          <div
            className={`rounded-2xl px-3 py-2 sm:px-4 overflow-hidden max-w-full ${
              m.username === currentUsername
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
            }`}
          >
            {m.attachment?.url && (
              <div className="mb-2 last:mb-0 -mx-1 sm:-mx-0">
                {m.attachment.type === 'image' ? (
                  <a href={m.attachment.url} target="_blank" rel="noopener noreferrer" className="block">
                    <Image
                      src={m.attachment.url}
                      alt={m.attachment.filename || 'Image'}
                      width={280}
                      height={200}
                      className="rounded-lg object-cover max-h-48 sm:max-h-64 w-full max-w-[260px] sm:max-w-[280px] h-auto"
                      unoptimized
                    />
                  </a>
                ) : (
                  <video
                    src={m.attachment.url}
                    controls
                    className="rounded-lg max-h-48 sm:max-h-64 w-full max-w-[260px] sm:max-w-[320px]"
                    preload="metadata"
                  >
                    Your browser does not support video.
                  </video>
                )}
              </div>
            )}
            {m.text ? <p className="text-sm break-words">{m.text}</p> : null}
          </div>
          <span className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      ))}
      {typingUsers.length > 0 && (
        <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 italic truncate">
          {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
        </div>
      )}
    </div>
  );
}
