import * as mongoose from 'mongoose';

// Define the ChatMessage Schema
export const ChatMessageSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true },
    riderId: { type: String, required: true },
    customerId: { type: String, required: true },
    messages: [
      {
        message: { type: String, required: true },
        senderRole: {
          type: String,
          enum: ['rider', 'customer'],
          required: true,
        },
        seen: { type: Boolean, default: false },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

// Define the interface for the ChatMessage
export interface ChatMessage extends mongoose.Document {
  orderId: string;
  riderId: string;
  customerId: string;
  messages: {
    message: string;
    senderRole: string;
    seen: boolean;
    timestamp: Date;
  }[];
}

// Export the actual Mongoose Model (not just the type)
export const ChatMessageModel = mongoose.model<ChatMessage>(
  'ChatMessage',
  ChatMessageSchema,
);
