import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import './globals.css';

export const metadata: Metadata = {
  title: 'Gemini Chatbot',
  description: 'AI chatbot powered by Gemini, Clerk, and MongoDB',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body className="bg-background text-white h-screen overflow-hidden">{children}</body>
      </html>
    </ClerkProvider>
  );
}
