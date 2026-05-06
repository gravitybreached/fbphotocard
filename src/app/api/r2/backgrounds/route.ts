import { NextResponse } from 'next/server';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { r2Client, RESOLVED_BUCKET } from '@/lib/r2';

async function fetchSvgAsDataUri(key: string): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: RESOLVED_BUCKET,
    Key: key,
  });

  const response = await r2Client.send(command);

  if (!response.Body) {
    throw new Error(`Empty response body for key: ${key}`);
  }

  const svgContent = await response.Body.transformToString('utf-8');
  const base64 = Buffer.from(svgContent, 'utf-8').toString('base64');

  return `data:image/svg+xml;base64,${base64}`;
}

export async function GET() {
  try {
    const [lightBg, darkBg] = await Promise.all([
      fetchSvgAsDataUri('photocard_builder/icons/muktibeg-logo-light-bg.svg'),
      fetchSvgAsDataUri('photocard_builder/icons/muktibeg-logo-dark-bg.svg'),
    ]);

    return NextResponse.json({
      backgrounds: {
        light: lightBg,
        dark: darkBg,
      },
    });
  } catch (error: unknown) {
    console.error('Error fetching R2 backgrounds:', error);

    if (
      error &&
      typeof error === 'object' &&
      'name' in error &&
      (error as { name: string }).name === 'NoSuchKey'
    ) {
      return NextResponse.json(
        { error: 'Background resource not found in R2' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to fetch backgrounds from R2' },
      { status: 500 }
    );
  }
}
