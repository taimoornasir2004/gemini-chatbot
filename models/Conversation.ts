import mongoose, { Schema, models, model } from 'mongoose';

export interface IConversation {
  _id: string;
  userId: string; // Clerk user ID
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, default: 'New Conversation' },
  },
  { timestamps: true }
);

// Prevent model recompilation error in Next.js dev hot-reload
export const Conversation =
  models.Conversation || model<IConversation>('Conversation', ConversationSchema);
