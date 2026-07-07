import { Suspense } from 'react';
import ChatApp from '@/components/ChatApp';
import UserGreetingBar from '@/components/UserGreetingBar';

// page.tsx is a React Server Component (RSC) by default in the App Router.
// UserGreetingBar is an async server component that fetches the Clerk user
// on the server; Suspense streams a fallback instantly while it resolves,
// then swaps in the real header without blocking the rest of the page.
export default function HomePage() {
  return (
    <div className="flex h-screen flex-col">
      <Suspense
        fallback={
          <header className="flex items-center border-b border-border px-6 py-4">
            <div className="h-4 w-32 animate-pulse rounded bg-surface" />
          </header>
        }
      >
        <UserGreetingBar />
      </Suspense>

      {/* ChatApp is a Client Component: it owns interactive state
          (messages, streaming, voice) which can't live in a server component. */}
      <div className="flex flex-1 overflow-hidden">
        <ChatApp />
      </div>
    </div>
  );
}
