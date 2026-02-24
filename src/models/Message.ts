import mongoose from 'mongoose';

export interface IMessageAttachment {
  url: string;
  type: 'image' | 'video';
  filename?: string;
}

export interface IMessage {
  _id: mongoose.Types.ObjectId;
  roomId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  username: string;
  text: string;
  attachment?: IMessageAttachment;
  createdAt: Date;
}

const messageSchema = new mongoose.Schema<IMessage>(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, required: true },
    text: { type: String, default: '' },
    attachment: {
      url: { type: String },
      type: { type: String, enum: ['image', 'video'] },
      filename: { type: String },
    },
  },
  { timestamps: true }
);

// In dev, Next.js can cache the model with an old schema. Re-create so validation matches.
if (process.env.NODE_ENV === 'development' && mongoose.models.Message) {
  mongoose.deleteModel('Message');
}

export default mongoose.models.Message ?? mongoose.model<IMessage>('Message', messageSchema);
