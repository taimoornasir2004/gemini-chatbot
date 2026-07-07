'use client';

import { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import ChatWindow from '@/components/ChatWindow';
import MessageInput from '@/components/MessageInput';
import { useChat } from '@/lib/useChat';
import { useVoice } from '@/lib/useVoice';

export default function ChatApp() {
  const {
    messages,
    conversationId,
    isStreaming,
    remoteTyping,
    sendMessage,
    loadConversation,
    resetConversation,
    stopStreaming,
  } = useChat();

  const { speak } = useVoice();
  const [refreshKey, setRefreshKey] = useState(0);

  const handleSend = async (text: string) => {
    const hadNoConversation = !conversationId;
    await sendMessage(text);
    if (hadNoConversation) {
      setRefreshKey((k) => k + 1);
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full">
      <Sidebar
        activeConversationId={conversationId}
        onSelect={loadConversation}
        onNewChat={resetConversation}
        refreshKey={refreshKey}
      />

      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <ChatWindow messages={messages} onSpeak={speak} remoteTyping={remoteTyping} />
        <MessageInput onSend={handleSend} isStreaming={isStreaming} onStop={stopStreaming} />
      </main>
    </div>
  );
}
