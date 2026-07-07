import { auth } from '@clerk/nextjs/server';
import { NextRequest } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { Conversation } from '@/models/Conversation';
import { Message } from '@/models/Message';
import { streamGeminiResponse, type ChatTurn } from '@/lib/gemini';
import { trimHistory } from '@/lib/memory';
import { pusherServer, conversationChannel, PUSHER_EVENTS } from '@/lib/pusher';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { message, conversationId, clientId } = (await req.json()) as {
    message: string;
    conversationId?: string;
    clientId?: string;
  };

  if (!message || !message.trim()) {
    return new Response('Message is required', { status: 400 });
  }

  await connectToDatabase();

  // Find or create the conversation
  let conversation;
  if (conversationId) {
    conversation = await Conversation.findOne({ _id: conversationId, userId });
  }
  if (!conversation) {
    conversation = await Conversation.create({
      userId,
      title: message.slice(0, 50),
    });
  }

  // Load prior turns for multi-turn memory
  const priorMessages = await Message.find({ conversationId: conversation._id })
    .sort({ createdAt: 1 })
    .lean();

  const history: ChatTurn[] = trimHistory(
    priorMessages.map((m) => ({ role: m.role, content: m.content }))
  );

  // Save the user's message immediately
  const userMessage = await Message.create({
    conversationId: conversation._id,
    userId,
    role: 'user',
    content: message,
  });

  const channel = conversationChannel(String(conversation._id));

  // Real-time fan-out (WebSockets via Pusher): any other tab/device with this
  // conversation open gets the user message and a "typing" indicator
  // immediately, independent of the SSE stream below (which only this tab reads).
  await pusherServer.trigger(channel, PUSHER_EVENTS.MESSAGE_NEW, {
    clientId,
    id: String(userMessage._id),
    role: 'user',
    content: message,
  });
  await pusherServer.trigger(channel, PUSHER_EVENTS.TYPING_START, { clientId });

  const geminiStream = await streamGeminiResponse(history, message);

  const encoder = new TextEncoder();
  let fullResponse = '';

  const stream = new ReadableStream({
    async start(controller) {
      // Send conversation id first so the client can track it
      controller.enqueue(
        encoder.encode(`event: meta\ndata: ${JSON.stringify({ conversationId: conversation._id })}\n\n`)
      );

      try {
        for await (const chunk of geminiStream) {
          const text = chunk.text();
          if (text) {
            fullResponse += text;
            controller.enqueue(
              encoder.encode(`event: chunk\ndata: ${JSON.stringify({ text })}\n\n`)
            );
          }
        }

        // Persist the full model response once streaming completes
        const modelMessage = await Message.create({
          conversationId: conversation._id,
          userId,
          role: 'model',
          content: fullResponse,
        });

        await pusherServer.trigger(channel, PUSHER_EVENTS.MESSAGE_NEW, {
          clientId,
          id: String(modelMessage._id),
          role: 'model',
          content: fullResponse,
        });
        await pusherServer.trigger(channel, PUSHER_EVENTS.TYPING_STOP, { clientId });

        controller.enqueue(encoder.encode(`event: done\ndata: {}\n\n`));
      } catch (err) {
        console.error('Gemini streaming error:', err);
        await pusherServer.trigger(channel, PUSHER_EVENTS.TYPING_STOP, { clientId });
        controller.enqueue(
          encoder.encode(`event: error\ndata: ${JSON.stringify({ error: 'Streaming failed' })}\n\n`)
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
