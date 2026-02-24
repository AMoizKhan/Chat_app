import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const type = file.type;
    const isImage = ALLOWED_IMAGE_TYPES.includes(type);
    const isVideo = ALLOWED_VIDEO_TYPES.includes(type);
    if (!isImage && !isVideo) {
      return NextResponse.json(
        { error: 'Only images (JPEG, PNG, GIF, WebP) and videos (MP4, WebM, MOV) are allowed' },
        { status: 400 }
      );
    }

    const size = file.size;
    if (isImage && size > MAX_IMAGE_SIZE) {
      return NextResponse.json({ error: 'Image must be under 10MB' }, { status: 400 });
    }
    if (isVideo && size > MAX_VIDEO_SIZE) {
      return NextResponse.json({ error: 'Video must be under 50MB' }, { status: 400 });
    }

    await mkdir(UPLOAD_DIR, { recursive: true });
    const ext = path.extname(file.name) || (isImage ? '.jpg' : '.mp4');
    const filename = `${randomUUID()}${ext}`;
    const filepath = path.join(UPLOAD_DIR, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filepath, buffer);

    const url = `/uploads/${filename}`;
    return NextResponse.json({
      url,
      type: isImage ? 'image' : 'video',
      filename: file.name,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
