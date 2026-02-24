'use client';

import { useState, useRef, useEffect } from 'react';

export type AttachmentPayload = { url: string; type: 'image' | 'video'; filename?: string };

export function MessageInput({
  onSend,
  onTypingStart,
  onTypingStop,
  disabled,
}: {
  onSend: (text: string, attachment?: AttachmentPayload) => void;
  onTypingStart: () => void;
  onTypingStop: () => void;
  disabled?: boolean;
}) {
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (typingTimeout.current) clearTimeout(typingTimeout.current);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!file) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    onTypingStart();
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      onTypingStop();
      typingTimeout.current = null;
    }, 800);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    if (!chosen) return;
    const isImage = chosen.type.startsWith('image/');
    const isVideo = chosen.type.startsWith('video/');
    if (!isImage && !isVideo) {
      alert('Please select an image or video.');
      return;
    }
    setFile(chosen);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if ((!trimmed && !file) || disabled) return;

    let attachment: AttachmentPayload | undefined;
    if (file) {
      setUploading(true);
      try {
        const formData = new FormData();
        formData.set('file', file);
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          alert(err.error || 'Upload failed');
          return;
        }
        const data = await res.json();
        attachment = { url: data.url, type: data.type, filename: data.filename };
      } finally {
        setUploading(false);
      }
    }

    onSend(trimmed, attachment);
    setText('');
    setFile(null);
    onTypingStop();
  };

  const canSend = text.trim() || file;
  const isDisabled = disabled || uploading;

  return (
    <form onSubmit={handleSubmit} className="p-2 sm:p-3 border-t border-slate-200 dark:border-slate-700 shrink-0 safe-area-pb">
      {previewUrl && file && (
        <div className="mb-2 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-600 dark:bg-slate-800 min-w-0">
          {file.type.startsWith('image/') ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt="Preview" className="h-12 w-12 sm:h-14 sm:w-14 rounded object-cover shrink-0" />
          ) : (
            <span className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded bg-slate-200 text-xl sm:text-2xl shrink-0 dark:bg-slate-700">
              🎬
            </span>
          )}
          <span className="flex-1 min-w-0 truncate text-xs sm:text-sm text-slate-600 dark:text-slate-300">{file.name}</span>
          <button
            type="button"
            onClick={() => setFile(null)}
            className="rounded p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-600 dark:hover:text-slate-300 touch-manipulation shrink-0"
            aria-label="Remove attachment"
          >
            ×
          </button>
        </div>
      )}
      <div className="flex gap-1.5 sm:gap-2 items-end">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileChange}
          className="hidden"
          aria-hidden
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isDisabled}
          className="shrink-0 rounded-xl border border-slate-300 bg-white p-2.5 sm:px-3 sm:py-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 touch-manipulation"
          title="Attach photo or video"
          aria-label="Attach photo or video"
        >
          📎
        </button>
        <textarea
          value={text}
          onChange={handleChange}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          placeholder="Message..."
          rows={1}
          disabled={isDisabled}
          className="flex-1 min-w-0 resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 sm:px-4 sm:py-2.5 text-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={isDisabled || !canSend}
          className="shrink-0 rounded-xl bg-indigo-600 px-3 py-2.5 sm:px-4 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 disabled:pointer-events-none touch-manipulation"
        >
          {uploading ? '…' : 'Send'}
        </button>
      </div>
    </form>
  );
}
