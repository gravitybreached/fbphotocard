import { NextRequest, NextResponse } from 'next/server';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { r2Client, RESOLVED_BUCKET } from '@/lib/r2';

async function fetchObjectAsText(key: string): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: RESOLVED_BUCKET,
    Key: key,
  });

  const response = await r2Client.send(command);

  if (!response.Body) {
    throw new Error(`Empty response body for key: ${key}`);
  }

  return response.Body.transformToString('utf-8');
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    if (type === 'logo') {
      // Fetch both logo SVGs and return as base64 data URIs
      const [lightSvg, darkSvg] = await Promise.all([
        fetchObjectAsText('photocard_builder/icons/muktibeg-logo-light-bg.svg'),
        fetchObjectAsText('photocard_builder/icons/muktibeg-logo-dark-bg.svg'),
      ]);

      const lightBase64 = Buffer.from(lightSvg, 'utf-8').toString('base64');
      const darkBase64 = Buffer.from(darkSvg, 'utf-8').toString('base64');

      return NextResponse.json({
        logos: {
          light: `data:image/svg+xml;base64,${lightBase64}`,
          dark: `data:image/svg+xml;base64,${darkBase64}`,
        },
      });
    }

    // Default: return the full icon index
    const indexJson = await fetchObjectAsText(
      'photocard_builder/icons/base64_output/base64_index.json'
    );
    const data = JSON.parse(indexJson);

    return NextResponse.json({ data });
  } catch (error: unknown) {
    console.error('Error fetching R2 icons:', error);

    if (
      error &&
      typeof error === 'object' &&
      'name' in error &&
      (error as { name: string }).name === 'NoSuchKey'
    ) {
      return NextResponse.json(
        { error: 'Icon resource not found in R2' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to fetch icons from R2' },
      { status: 500 }
    );
  }
}
