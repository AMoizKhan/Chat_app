import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Room from '@/models/Room';

export async function GET() {
  try {
    await connectDB();
    const rooms = await Room.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json(rooms.map((r) => ({ ...r, id: r._id.toString() })));
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to fetch rooms' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name } = body;
    if (!name?.trim()) {
      return NextResponse.json({ error: 'Room name required' }, { status: 400 });
    }
    await connectDB();
    const room = await Room.create({ name: name.trim() });
    return NextResponse.json({ ...room.toObject(), id: room._id.toString() });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to create room' }, { status: 500 });
  }
}
