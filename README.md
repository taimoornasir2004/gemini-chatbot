# Gemini Chatbot — Clerk + MongoDB + Next.js

A full-stack AI chatbot built on Next.js 15 (App Router), streaming Gemini
responses over Server-Sent Events, with Clerk auth, MongoDB persistence,
voice input/output, optimistic UI, and multi-turn memory.

## Features implemented

- **Auth** — Clerk (`middleware.ts` protects all routes except sign-in/up)
- **Streaming AI responses** — `app/api/chat/route.ts` streams Gemini output
  via SSE; `app/page.tsx` uses a React Server Component + `Suspense` for the
  header so the shell paints instantly while user data resolves
- **Message history persistence** — MongoDB via Mongoose
  (`models/Conversation.ts`, `models/Message.ts`)
- **Voice input/output** — `app/api/voice/route.ts` sends recorded audio to
  Gemini for transcription; text-to-speech uses the browser's built-in
  `SpeechSynthesis` API (no extra service/cost)
- **Optimistic UI updates** — `lib/useChat.ts` shows the user's message and a
  "typing" placeholder immediately, before the network round-trip completes
- **Multi-turn memory** — full conversation history is loaded from MongoDB
  and passed to Gemini's `startChat` on every request; `lib/memory.ts`
  applies a sliding window (last 20 turns) to stay within context limits
- **WebSockets (via Pusher Channels)** — `lib/pusher.ts` (server) and
  `lib/pusherClient.ts` (client) give every open tab/device a real, persistent
  `wss://` connection. When a message is saved, the server broadcasts it on
  `conversation-<id>`; any other tab/device watching that conversation gets
  the message and a live "typing…" indicator instantly, without polling.

**Why Pusher instead of a raw `ws` server?** Vercel's serverless functions
don't keep a persistent process running between requests, so a traditional
Node `ws` server can't live inside a Vercel deployment. Pusher's hosted
WebSocket infrastructure solves that: the browser holds a real WebSocket
connection to Pusher, and our serverless API routes just publish events to
it over a normal HTTP call — so it's genuinely WebSocket-based on the client
side, and fully compatible with serverless hosting.

Note on streaming vs. sync: **SSE** streams the live AI response token-by-token
to the *sending* tab (that's `/api/chat`'s `ReadableStream`). **WebSockets/Pusher**
handle a different job — real-time *sync* of finished messages and typing state
across *other* tabs/devices. Both are used, each for what it's actually good at.

## Project structure

```
app/
  api/
    chat/route.ts            # POST — send message, streams Gemini reply via SSE
    conversations/route.ts   # GET  — list user's conversations
    conversations/[id]/route.ts  # GET/DELETE a specific conversation
    voice/route.ts           # POST — transcribe recorded audio
  sign-in/[[...sign-in]]/page.tsx
  sign-up/[[...sign-up]]/page.tsx
  layout.tsx                 # wraps app in ClerkProvider
  page.tsx                   # RSC shell + Suspense boundary
components/
  ChatApp.tsx                # client component orchestrating chat state
  ChatWindow.tsx             # message list + read-aloud button
  MessageInput.tsx           # textarea + mic button + send/stop
  Sidebar.tsx                # conversation list + new chat
  UserGreetingBar.tsx        # async Server Component (streamed via Suspense)
lib/
  gemini.ts                  # Gemini client + streaming helper
  memory.ts                  # sliding-window history trimming
  mongodb.ts                 # cached Mongoose connection
  pusher.ts                  # server-side Pusher client + event helpers
  pusherClient.ts            # client-side Pusher singleton
  useChat.ts                 # client hook: SSE parsing, optimistic updates, Pusher sync
  useVoice.ts                # client hook: mic recording + TTS playback
models/
  Conversation.ts
  Message.ts
middleware.ts                # Clerk route protection
```

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Get your API keys / connection string**
   - Clerk: create an app at https://dashboard.clerk.com → API Keys
   - MongoDB: use a local instance or a free cluster at
     https://cloud.mongodb.com
   - Gemini: create a key at https://aistudio.google.com/apikey
   - Pusher: create a free "Channels" app at https://dashboard.pusher.com →
     copy the `app_id`, `key`, `secret`, and `cluster` from the app's "App Keys" tab

3. **Copy the env file and fill in real values**
   ```bash
   cp .env.example .env.local
   ```
   Then edit `.env.local`:
   ```
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
   CLERK_SECRET_KEY=sk_test_...
   NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
   NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
   NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/
   NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/
   MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/gemini-chatbot
   GEMINI_API_KEY=your_gemini_api_key_here
   PUSHER_APP_ID=your_pusher_app_id
   NEXT_PUBLIC_PUSHER_KEY=your_pusher_key
   PUSHER_SECRET=your_pusher_secret
   NEXT_PUBLIC_PUSHER_CLUSTER=ap2
   ```

4. **Run the dev server**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000 — you'll be redirected to sign in, then land
   on the chat UI.

5. **Build for production**
   ```bash
   npm run build
   npm start
   ```

## How the pieces fit together (for learning)

- **RSC + Suspense**: `UserGreetingBar` is an `async` Server Component. It
  fetches the Clerk user on the server and is wrapped in `<Suspense>` in
  `page.tsx`, so the page shell renders immediately and the header streams
  in once ready — no client-side loading spinner needed for that piece.
- **Streaming**: `/api/chat` returns a `ReadableStream` with `text/event-stream`
  content type. The client (`useChat.ts`) reads the stream manually with
  `res.body.getReader()`, parsing `event:`/`data:` lines and appending text
  chunks to the in-progress assistant message as they arrive.
- **Optimistic UI**: as soon as the user hits send, both their message and an
  empty "pending" assistant bubble are added to state before any network
  call resolves — the bubble then fills in as SSE chunks arrive.
- **Multi-turn memory**: every request loads the full message history for
  that conversation from MongoDB, trims it to the last 20 turns, and passes
  it to `geminiModel.startChat({ history })` so Gemini has conversational
  context rather than treating each message in isolation.

## Notes / next steps you could take further

- Swap the sliding-window memory in `lib/memory.ts` for a *summarizing*
  memory (periodically compress older turns into a short summary) if you
  want unlimited-length conversations.
- Add rate limiting on `/api/chat` and `/api/voice` before deploying
  publicly (Gemini calls cost money per request).
- Add auth checks on the Pusher channel subscription (private channels +
  `pusher.authorizeChannel`) if you want to lock conversation channels down
  further — right now channels are public but named with unguessable
  MongoDB ObjectIds.