import mongoose from 'mongoose';

export interface IRoom {
  _id: mongoose.Types.ObjectId;
  name: string;
  createdAt: Date;
}

const roomSchema = new mongoose.Schema<IRoom>(
  {
    name: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

export default mongoose.models.Room ?? mongoose.model<IRoom>('Room', roomSchema);
