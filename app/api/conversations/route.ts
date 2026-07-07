import { auth } from '@clerk/nextjs/server';
import { connectToDatabase } from '@/lib/mongodb';
import { Conversation } from '@/models/Conversation';
import { Message } from '@/models/Message';

// List all conversations for the logged-in user
export async function GET() {
  const { userId } = await auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  await connectToDatabase();
  const conversations = await Conversation.find({ userId }).sort({ updatedAt: -1 }).lean();

  return Response.json({ conversations });
}
