import PusherServer from 'pusher';

// Server-side Pusher client — used to broadcast events (new messages, typing
// state) to every browser tab/device subscribed to a conversation's channel.
// This is what gives us genuine WebSocket-based real-time sync: Pusher's
// client SDK holds an actual `wss://` connection in the browser, while our
// serverless API routes stay stateless and just publish events via HTTP.
export const pusherServer = new PusherServer({
  appId: process.env.PUSHER_APP_ID!,
  key: process.env.NEXT_PUBLIC_PUSHER_KEY!,
  secret: process.env.PUSHER_SECRET!,
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
  useTLS: true,
});

export function conversationChannel(conversationId: string) {
  return `conversation-${conversationId}`;
}

export const PUSHER_EVENTS = {
  MESSAGE_NEW: 'message:new',
  TYPING_START: 'typing:start',
  TYPING_STOP: 'typing:stop',
} as const;
