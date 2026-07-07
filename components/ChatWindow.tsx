'use client';

import { useEffect, useRef } from 'react';
import type { ChatMessage } from '@/lib/useChat';

interface ChatWindowProps {
  messages: ChatMessage[];
  onSpeak?: (text: string) => void;
  remoteTyping?: boolean;
}

export default function ChatWindow({ messages, onSpeak, remoteTyping }: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, remoteTyping]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="text-center text-zinc-500">
          <p className="text-lg font-medium text-zinc-300">Start a conversation</p>
          <p className="mt-1 text-sm">Ask anything — replies stream in as Gemini thinks.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-scroll flex-1 space-y-4 overflow-y-auto px-4 py-6 md:px-10">
      {messages.map((m) => (
        <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
          <div
            className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
              m.role === 'user'
                ? 'bg-accent text-white'
                : 'bg-surface border border-border text-zinc-100'
            }`}
          >
            {m.content}
            {m.pending && m.content === '' && (
              <span className="inline-flex gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400" />
              </span>
            )}
            {m.role === 'model' && !m.pending && m.content && onSpeak && (
              <button
                onClick={() => onSpeak(m.content)}
                className="ml-2 mt-1 inline-block text-xs text-zinc-500 hover:text-accent"
                title="Read aloud"
              >
                🔊
              </button>
            )}
          </div>
        </div>
      ))}
      {remoteTyping && (
        <div className="flex justify-start">
          <div className="max-w-[75%] rounded-2xl border border-border bg-surface px-4 py-2.5 text-xs text-zinc-400">
            Gemini is replying in another tab…
          </div>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
