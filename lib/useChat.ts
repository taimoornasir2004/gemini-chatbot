'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { nanoid } from 'nanoid';
import { getPusherClient, conversationChannel } from '@/lib/pusherClient';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  pending?: boolean; // true while streaming in / optimistic
}

export function useChat(initialConversationId?: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | undefined>(initialConversationId);
  const [isStreaming, setIsStreaming] = useState(false);
  const [remoteTyping, setRemoteTyping] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  // Unique id for this browser tab so we can tell "my own messages, echoed
  // back over Pusher" apart from messages that genuinely came from another
  // tab/device — otherwise every message would show up twice in this tab.
  const tabIdRef = useRef<string>(nanoid());

  // Subscribe to this conversation's Pusher channel for real-time, WebSocket-
  // based sync across tabs/devices. The SSE stream in sendMessage() already
  // handles live token-by-token rendering for *this* tab; this channel is
  // what lets a second tab/device watching the same conversation see new
  // messages and a "typing…" indicator the moment they happen elsewhere.
  useEffect(() => {
    if (!conversationId) return;

    const pusher = getPusherClient();
    const channel = pusher.subscribe(conversationChannel(conversationId));

    const handleNewMessage = (data: {
      clientId?: string;
      id: string;
      role: 'user' | 'model';
      content: string;
    }) => {
      if (data.clientId === tabIdRef.current) return; // this tab already has it
      setMessages((prev) => {
        if (prev.some((m) => m.id === data.id)) return prev;
        return [...prev, { id: data.id, role: data.role, content: data.content }];
      });
    };

    const handleTypingStart = (data: { clientId?: string }) => {
      if (data.clientId === tabIdRef.current) return;
      setRemoteTyping(true);
    };

    const handleTypingStop = (data: { clientId?: string }) => {
      if (data.clientId === tabIdRef.current) return;
      setRemoteTyping(false);
    };

    channel.bind('message:new', handleNewMessage);
    channel.bind('typing:start', handleTypingStart);
    channel.bind('typing:stop', handleTypingStop);

    return () => {
      channel.unbind('message:new', handleNewMessage);
      channel.unbind('typing:start', handleTypingStart);
      channel.unbind('typing:stop', handleTypingStop);
      pusher.unsubscribe(conversationChannel(conversationId));
    };
  }, [conversationId]);

  const loadConversation = useCallback(async (id: string) => {
    const res = await fetch(`/api/conversations/${id}`);
    if (!res.ok) return;
    const data = await res.json();
    setConversationId(id);
    setMessages(
      data.messages.map((m: any) => ({ id: m._id, role: m.role, content: m.content }))
    );
  }, []);

  const resetConversation = useCallback(() => {
    setConversationId(undefined);
    setMessages([]);
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isStreaming) return;

      // Optimistic UI update: show user message immediately
      const userMsgId = crypto.randomUUID();
      const assistantMsgId = crypto.randomUUID();

      setMessages((prev) => [
        ...prev,
        { id: userMsgId, role: 'user', content: text },
        { id: assistantMsgId, role: 'model', content: '', pending: true },
      ]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, conversationId, clientId: tabIdRef.current }),
          signal: controller.signal,
        });

        if (!res.body) throw new Error('No response body');

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() ?? ''; // keep incomplete chunk in buffer

          for (const evt of events) {
            const eventMatch = evt.match(/^event: (\w+)/m);
            const dataMatch = evt.match(/^data: (.+)$/m);
            if (!eventMatch || !dataMatch) continue;

            const eventType = eventMatch[1];
            const data = JSON.parse(dataMatch[1]);

            if (eventType === 'meta') {
              setConversationId(data.conversationId);
            } else if (eventType === 'chunk') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: m.content + data.text } : m
                )
              );
            } else if (eventType === 'done') {
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantMsgId ? { ...m, pending: false } : m))
              );
            } else if (eventType === 'error') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, pending: false, content: m.content || 'Something went wrong.' }
                    : m
                )
              );
            }
          }
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, pending: false, content: 'Failed to get a response. Please try again.' }
                : m
            )
          );
        }
      } finally {
        setIsStreaming(false);
      }
    },
    [conversationId, isStreaming]
  );

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
  }, []);

  return {
    messages,
    conversationId,
    isStreaming,
    remoteTyping,
    sendMessage,
    loadConversation,
    resetConversation,
    stopStreaming,
  };
}
