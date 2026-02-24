import mongoose from 'mongoose';

export interface IUser {
  _id: mongoose.Types.ObjectId;
  username: string;
  createdAt: Date;
}

const userSchema = new mongoose.Schema<IUser>(
  {
    username: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

export default mongoose.models.User ?? mongoose.model<IUser>('User', userSchema);
