import { S3Client } from '@aws-sdk/client-s3';

function createR2Client(): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: process.env.R2_ENDPOINT,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
    },
  });
}

export const r2Client = createR2Client();

export const DATA_BUCKET = process.env.R2_BUCKET_DATA || 'newpractice';
export const RESOLVED_BUCKET = process.env.R2_BUCKET_RESOLVED || 'resolved-bucket';
