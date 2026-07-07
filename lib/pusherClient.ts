'use client';

import PusherClient from 'pusher-js';

let client: PusherClient | null = null;

// Singleton so we don't open a new WebSocket connection on every re-render —
// one persistent `wss://` connection per browser tab, reused across
// conversations by subscribing/unsubscribing to channels as needed.
export function getPusherClient(): PusherClient {
  if (!client) {
    client = new PusherClient(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    });
  }
  return client;
}

export function conversationChannel(conversationId: string) {
  return `conversation-${conversationId}`;
}
