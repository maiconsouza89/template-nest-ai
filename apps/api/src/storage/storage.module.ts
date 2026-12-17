import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { S3Disk, StorageModule } from '@nestjs/storage';
import { storageConfig } from '../config/storage.config.js';
import { IMAGES_DISK, ImageStorageService } from './image-storage.service.js';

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
          }),
        },
      }),
    }),
  ],
  providers: [ImageStorageService],
  exports: [ImageStorageService],
})
export class AppStorageModule {}
