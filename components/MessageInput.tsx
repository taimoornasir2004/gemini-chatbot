'use client';

import { useState, type FormEvent } from 'react';
import { useVoice } from '@/lib/useVoice';

interface MessageInputProps {
  onSend: (text: string) => void;
  isStreaming: boolean;
  onStop: () => void;
}

export default function MessageInput({ onSend, isStreaming, onStop }: MessageInputProps) {
  const [text, setText] = useState('');
  const { isRecording, isTranscribing, startRecording, stopRecording } = useVoice();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };

  const handleMicClick = async () => {
    if (isRecording) {
      try {
        const transcript = await stopRecording();
        setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      } catch (err) {
        console.error('Voice transcription failed:', err);
      }
    } else {
      await startRecording();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border-t border-border bg-background p-4">
      <div className="mx-auto flex max-w-3xl items-end gap-2">
        <button
          type="button"
          onClick={handleMicClick}
          disabled={isTranscribing}
          className={`shrink-0 rounded-full p-3 text-lg transition ${
            isRecording
              ? 'bg-red-500/20 text-red-400 animate-pulse'
              : 'bg-surface text-zinc-400 hover:text-accent'
          }`}
          title={isRecording ? 'Stop recording' : 'Record voice message'}
        >
          {isTranscribing ? '…' : isRecording ? '⏹' : '🎤'}
        </button>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          rows={1}
          placeholder="Message Gemini…"
          className="flex-1 resize-none rounded-xl border border-border bg-surface px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-accent"
        />

        {isStreaming ? (
          <button
            type="button"
            onClick={onStop}
            className="shrink-0 rounded-xl bg-red-500/20 px-4 py-3 text-sm font-medium text-red-400 hover:bg-red-500/30"
          >
            Stop
          </button>
        ) : (
          <button
            type="submit"
            disabled={!text.trim()}
            className="shrink-0 rounded-xl bg-accent px-4 py-3 text-sm font-medium text-white transition hover:bg-accent/90 disabled:opacity-40"
          >
            Send
          </button>
        )}
      </div>
    </form>
  );
}
