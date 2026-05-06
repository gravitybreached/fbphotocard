import { NextRequest, NextResponse } from 'next/server';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { r2Client, DATA_BUCKET } from '@/lib/r2';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get('key');

    if (!key) {
      return NextResponse.json(
        { error: 'Missing required query parameter: key' },
        { status: 400 }
      );
    }

    const command = new GetObjectCommand({
      Bucket: DATA_BUCKET,
      Key: key,
    });

    const response = await r2Client.send(command);

    if (!response.Body) {
      return NextResponse.json(
        { error: 'Empty response body from R2' },
        { status: 404 }
      );
    }

    const bodyString = await response.Body.transformToString('utf-8');
    const data = JSON.parse(bodyString);

    return NextResponse.json({ data });
  } catch (error: unknown) {
    console.error('Error fetching R2 data:', error);

    // Check for NoSuchKey error
    if (
      error &&
      typeof error === 'object' &&
      'name' in error &&
      (error as { name: string }).name === 'NoSuchKey'
    ) {
      return NextResponse.json(
        { error: 'Object not found in R2' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to fetch data from R2' },
      { status: 500 }
    );
  }
}
