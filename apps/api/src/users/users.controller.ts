import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { mapPage, type Page } from '../database/page.js';
import {
  type PageQuery,
  pageQuerySchema,
  pageResponseSchema,
} from '../http/pagination.js';
import { ImageStorageService } from '../storage/image-storage.service.js';
import {
  IMAGE_UPLOAD_RATE_LIMIT,
  ImageUpload,
  UploadedImage,
} from '../storage/image-upload.js';
import {
  toUserResponse,
  type UserResponse,
  userResponseSchema,
} from './users.mapper.js';
import { UsersPolicy } from './users.policy.js';
import { type UpdateMeInput, updateMeSchema } from './users.schemas.js';
import { type UserAccount, UsersService } from './users.service.js';

@Controller('users')
@ApiCookieAuth()
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly images: ImageStorageService,
  ) {}

  @Get('me')
  @Can.Anyone()
  @ApiOkResponse({
    description: "The caller's account.",
    standardSchema: userResponseSchema,
  })
  me(@CurrentUser() user: UserAccount): UserResponse {
    return toUserResponse(user, this.images.url);
  }

  // Any account, its email verified or not: the name is its own.
  @Patch('me')
  @Can.Anyone()
  @ApiOkResponse({
    description: "The caller's account, with the name sent, trimmed.",
    standardSchema: userResponseSchema,
  })
  async updateMe(
    @CurrentUser() user: UserAccount,
    @Body({ schema: updateMeSchema }) body: UpdateMeInput,
  ): Promise<UserResponse> {
    return toUserResponse(
      await this.users.rename(user.id, body.name),
      this.images.url,
    );
  }

  // Unlike the name, the photo is shown to others: it needs the email
  // verified. Each upload processes an image; the photo and the logo of an
  // organization share the limit.
  @Put('me/photo')
  @Authenticate({ verifiedEmail: true })
  @Can.Anyone()
  @Throttle(IMAGE_UPLOAD_RATE_LIMIT)
  @ImageUpload()
  @ApiOkResponse({
    description:
      "The caller's account, with the URL of the new photo. The previous photo is deleted.",
    standardSchema: userResponseSchema,
  })
  async setPhoto(
    @CurrentUser() user: UserAccount,
    @UploadedImage() image: Buffer,
  ): Promise<UserResponse> {
    return toUserResponse(
      await this.users.setPhoto(user.id, image),
      this.images.url,
    );
  }

  @Delete('me/photo')
  @HttpCode(204)
  @Authenticate({ verifiedEmail: true })
  @Can.Anyone()
  @ApiNoContentResponse({
    description: 'The photo is deleted, or there was none.',
  })
  async removePhoto(@CurrentUser() user: UserAccount): Promise<void> {
    await this.users.removePhoto(user.id);
  }

  @Get()
  @Can(UsersPolicy, 'list')
  @ApiOkResponse({
    description: 'Every account; only for a system `admin`.',
    standardSchema: pageResponseSchema(userResponseSchema),
  })
  async list(
    @Query({ schema: pageQuerySchema }) query: PageQuery,
  ): Promise<Page<UserResponse>> {
    return mapPage(await this.users.list(query), (user) =>
      toUserResponse(user, this.images.url),
    );
  }
}
