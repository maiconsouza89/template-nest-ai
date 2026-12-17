import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { S3Disk, StorageModule } from '@nestjs/storage';
import { storageConfig } from '../config/storage.config.js';
import { IMAGES_DISK, ImageStorageService } from './image-storage.service.js';

// A stored image is a WebP of 256×256, a few KB: an attempt that takes longer
// is a bucket that does not answer. Without a timeout, undici's 300 s apply
// to each attempt; with these, a request waits about 15 s for such a bucket:
// an upload before its 503, a removal before its success, the file left.
const ATTEMPT_TIMEOUT = '5s';
const ATTEMPTS = 3;

// Registers the bucket of the images (`S3_*`) as the disk `images`, and
// exports what the features use: `ImageStorageService`.
@Module({
  imports: [
    StorageModule.forRootAsync({
      inject: [storageConfig.KEY],
      useFactory: (storage: ConfigType<typeof storageConfig>) => ({
        disks: {
          [IMAGES_DISK]: new S3Disk({
            endpoint: storage.endpoint,
            region: storage.region,
            bucket: storage.bucket,
            forcePathStyle: storage.forcePathStyle,
            // Never the `AWS_*` variables, which S3Disk reads without these.
            credentials: {
              accessKeyId: storage.accessKeyId,
              secretAccessKey: storage.secretAccessKey,
            },
            publicUrl: storage.publicUrl,
            timeout: ATTEMPT_TIMEOUT,
            retry: { attempts: ATTEMPTS },
          }),
        },
      }),
    }),
  ],
  providers: [ImageStorageService],
  exports: [ImageStorageService],
})
export class AppStorageModule {}
