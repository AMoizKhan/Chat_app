import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Message from '@/models/Message';

export async function GET(request: NextRequest) {
  const roomId = request.nextUrl.searchParams.get('roomId');
  if (!roomId) {
    return NextResponse.json({ error: 'roomId required' }, { status: 400 });
  }
  try {
    await connectDB();
    const messages = await Message.find({ roomId })
      .sort({ createdAt: 1 })
      .limit(100)
      .lean();
    return NextResponse.json(
      messages.map((m) => ({
        ...m,
        id: m._id.toString(),
        roomId: m.roomId.toString(),
        userId: m.userId.toString(),
      }))
    );
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { roomId, userId, username, text, attachment } = body;
    if (!roomId || !userId || !username) {
      return NextResponse.json(
        { error: 'roomId, userId and username required' },
        { status: 400 }
      );
    }
    const hasAttachment =
      attachment &&
      typeof attachment === 'object' &&
      typeof attachment.url === 'string' &&
      attachment.url.length > 0 &&
      (attachment.type === 'image' || attachment.type === 'video');
    const hasText = typeof text === 'string' && text.trim().length > 0;
    if (!hasAttachment && !hasText) {
      return NextResponse.json(
        { error: 'Message must have text and/or an attachment (image/video)' },
        { status: 400 }
      );
    }
    // Validate ObjectIds so Mongoose doesn't throw a cast error
    if (!mongoose.Types.ObjectId.isValid(roomId)) {
      return NextResponse.json({ error: 'Invalid roomId' }, { status: 400 });
    }
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json({ error: 'Invalid userId' }, { status: 400 });
    }
    await connectDB();
    const trimmedText = typeof text === 'string' ? text.trim() : '';
    const doc: Record<string, unknown> = {
      roomId: new mongoose.Types.ObjectId(roomId),
      userId: new mongoose.Types.ObjectId(userId),
      username: String(username).trim(),
      text: trimmedText,
    };
    if (hasAttachment) {
      doc.attachment = {
        url: String(attachment.url),
        type: attachment.type as 'image' | 'video',
        ...(attachment.filename != null && { filename: String(attachment.filename) }),
      };
    }
    const message = await Message.create(doc);
    const obj = message.toObject();
    return NextResponse.json({
      ...obj,
      id: obj._id.toString(),
      roomId: obj.roomId.toString(),
      userId: obj.userId.toString(),
    });
  } catch (e) {
    console.error('POST /api/messages error:', e);
    const message = e instanceof Error ? e.message : 'Failed to send message';
    return NextResponse.json(
      { error: 'Failed to send message', details: process.env.NODE_ENV === 'development' ? message : undefined },
      { status: 500 }
    );
  }
}
