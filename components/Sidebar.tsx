'use client';

import { useEffect, useState } from 'react';
import { UserButton } from '@clerk/nextjs';

interface ConversationSummary {
  _id: string;
  title: string;
  updatedAt: string;
}

interface SidebarProps {
  activeConversationId?: string;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  refreshKey: number; // bump this to force a re-fetch after a new conversation is created
}

export default function Sidebar({ activeConversationId, onSelect, onNewChat, refreshKey }: SidebarProps) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/conversations')
      .then((res) => res.json())
      .then((data) => setConversations(data.conversations ?? []))
      .finally(() => setLoading(false));
  }, [refreshKey]);

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border p-3">
        <span className="text-sm font-semibold tracking-wide text-zinc-300">Conversations</span>
        <UserButton afterSignOutUrl="/sign-in" />
      </div>

      <button
        onClick={onNewChat}
        className="mx-3 mt-3 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-sm font-medium text-accent transition hover:bg-accent/20"
      >
        + New chat
      </button>

      <div className="chat-scroll mt-2 flex-1 space-y-1 overflow-y-auto px-2 py-2">
        {loading && <p className="px-2 text-xs text-zinc-500">Loading…</p>}
        {!loading && conversations.length === 0 && (
          <p className="px-2 text-xs text-zinc-500">No conversations yet. Start one above.</p>
        )}
        {conversations.map((c) => (
          <button
            key={c._id}
            onClick={() => onSelect(c._id)}
            className={`w-full truncate rounded-md px-3 py-2 text-left text-sm transition ${
              c._id === activeConversationId
                ? 'bg-accent/20 text-white'
                : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
            }`}
          >
            {c.title || 'Untitled'}
          </button>
        ))}
      </div>
    </aside>
  );
}
