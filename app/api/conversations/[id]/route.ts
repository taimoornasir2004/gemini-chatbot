import { auth } from '@clerk/nextjs/server';
import { connectToDatabase } from '@/lib/mongodb';
import { Conversation } from '@/models/Conversation';
import { Message } from '@/models/Message';

// Get all messages for a specific conversation (for loading history when user reopens a chat)
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const { id } = await params;
  await connectToDatabase();

  const conversation = await Conversation.findOne({ _id: id, userId });
  if (!conversation) return new Response('Not found', { status: 404 });

  const messages = await Message.find({ conversationId: id }).sort({ createdAt: 1 }).lean();

  return Response.json({ conversation, messages });
}

// Delete a conversation and its messages
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const { id } = await params;
  await connectToDatabase();

  const conversation = await Conversation.findOne({ _id: id, userId });
  if (!conversation) return new Response('Not found', { status: 404 });

  await Message.deleteMany({ conversationId: id });
  await Conversation.deleteOne({ _id: id });

  return Response.json({ success: true });
}
