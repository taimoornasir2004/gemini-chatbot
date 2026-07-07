import type { ChatTurn } from './gemini';

// Simple sliding-window memory: keeps the most recent N turns.
// This avoids exceeding Gemini's context window on very long conversations.
// For production, consider summarizing older turns instead of dropping them.
const MAX_HISTORY_TURNS = 20;

export function trimHistory(history: ChatTurn[]): ChatTurn[] {
  if (history.length <= MAX_HISTORY_TURNS) return history;
  return history.slice(history.length - MAX_HISTORY_TURNS);
}
