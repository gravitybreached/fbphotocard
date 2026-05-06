import { NextRequest, NextResponse } from 'next/server';
import { ListObjectsV2Command } from '@aws-sdk/client-s3';
import { r2Client, DATA_BUCKET } from '@/lib/r2';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const prefix = searchParams.get('prefix') || 'data_upload/';

    const command = new ListObjectsV2Command({
      Bucket: DATA_BUCKET,
      Prefix: prefix,
    });

    const response = await r2Client.send(command);

    if (!response.Contents || response.Contents.length === 0) {
      return NextResponse.json({ files: [] });
    }

    const files = response.Contents.filter(
      (obj) => obj.Key?.endsWith('.json')
    ).map((obj) => {
      const key = obj.Key!;
      // Derive label from path: "data_upload/regular/botany_mcq.json" → "regular / botany_mcq"
      const pathAfterPrefix = key.slice(prefix.length);
      const parts = pathAfterPrefix
        .replace(/\.json$/, '')
        .split('/');
      const label = parts.join(' / ');

      return {
        key,
        label,
        size: obj.Size ?? 0,
        lastModified: obj.LastModified?.toISOString() ?? null,
      };
    });

    return NextResponse.json({ files });
  } catch (error) {
    console.error('Error listing R2 files:', error);
    return NextResponse.json(
      { error: 'Failed to list files from R2' },
      { status: 500 }
    );
  }
}
