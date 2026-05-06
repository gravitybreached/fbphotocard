import { NextRequest, NextResponse } from 'next/server';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { r2Client, RESOLVED_BUCKET } from '@/lib/r2';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { filename, imageData } = body as {
      filename?: string;
      imageData?: string;
    };

    if (!filename || !imageData) {
      return NextResponse.json(
        { error: 'Missing required fields: filename and imageData' },
        { status: 400 }
      );
    }

    // Decode base64 image data to buffer
    const buffer = Buffer.from(imageData, 'base64');

    const key = `photo_builders/${filename}`;

    const command = new PutObjectCommand({
      Bucket: RESOLVED_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: 'image/png',
    });

    await r2Client.send(command);

    return NextResponse.json({ success: true, key });
  } catch (error) {
    console.error('Error uploading to R2:', error);
    return NextResponse.json(
      { error: 'Failed to upload file to R2' },
      { status: 500 }
    );
  }
}
