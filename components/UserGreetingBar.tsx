import { currentUser } from '@clerk/nextjs/server';

// This is a React Server Component: it runs only on the server, awaits data
// (the Clerk user record) before rendering, and streams its HTML to the
// client once ready — the browser never runs this component's code.
export default async function UserGreetingBar() {
  const user = await currentUser();
  const name = user?.firstName || user?.username || 'there';

  return (
    <header className="flex items-center justify-between border-b border-border px-6 py-4">
      <h1 className="text-sm font-semibold text-zinc-300">Gemini Chatbot</h1>
      <span className="text-xs text-zinc-500">Hi, {name} 👋</span>
    </header>
  );
}
