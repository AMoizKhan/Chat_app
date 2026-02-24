import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username } = body;
    if (!username?.trim()) {
      return NextResponse.json({ error: 'Username required' }, { status: 400 });
    }
    const name = (username as string).trim();
    await connectDB();
    let user = await User.findOne({ username: name });
    if (!user) {
      user = await User.create({ username: name });
    }
    return NextResponse.json({
      id: user._id.toString(),
      username: user.username,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to register user' }, { status: 500 });
  }
}
