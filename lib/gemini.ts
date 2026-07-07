import { GoogleGenerativeAI } from '@google/generative-ai';

if (!process.env.GEMINI_API_KEY) {
  throw new Error('Please define the GEMINI_API_KEY environment variable in .env.local');
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// gemini-2.5-flash is the current stable, fast + cheap default (gemini-1.5-flash was shut down).
export const geminiModel = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

export interface ChatTurn {
  role: 'user' | 'model';
  content: string;
}

/**
 * Streams a Gemini response given full conversation history (multi-turn memory).
 * `history` should be all PRIOR turns (not including the new user message).
 * `newMessage` is the latest user input.
 */
export async function streamGeminiResponse(history: ChatTurn[], newMessage: string) {
  const chat = geminiModel.startChat({
    history: history.map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.content }],
    })),
  });

  const result = await chat.sendMessageStream(newMessage);
  return result.stream; // async iterable of chunks
}
