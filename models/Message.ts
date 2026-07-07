import { Schema, models, model, Types } from 'mongoose';

export type MessageRole = 'user' | 'model';

export interface IMessage {
  _id: string;
  conversationId: Types.ObjectId;
  userId: string;
  role: MessageRole;
  content: string;
  createdAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    userId: { type: String, required: true, index: true },
    role: { type: String, enum: ['user', 'model'], required: true },
    content: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const Message = models.Message || model<IMessage>('Message', MessageSchema);
