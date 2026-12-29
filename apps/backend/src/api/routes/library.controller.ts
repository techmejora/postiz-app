import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  Param,
  Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization } from '@prisma/client';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { LibraryService } from '@gitroom/nestjs-libraries/database/prisma/library/library.service';
import { ShortLinkRepository } from '@gitroom/nestjs-libraries/database/prisma/short-links/short.link.repository';
import { IsString, MaxLength, MinLength } from 'class-validator';

class HashtagSetDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name: string;

  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  tags: string;
}

class SavedReplyDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  title: string;

  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  body: string;
}

@ApiTags('Library')
@Controller('/library')
export class LibraryController {
  constructor(
    private _libraryService: LibraryService,
    private _shortLinks: ShortLinkRepository
  ) {}

  @Get('/short-links')
  shortLinks(@GetOrgFromRequest() org: Organization) {
    return this._shortLinks.list(org.id);
  }

  @Get('/hashtags')
  hashtags(@GetOrgFromRequest() org: Organization) {
    return this._libraryService.listHashtags(org.id);
  }

  @Post('/hashtags')
  createHashtag(
    @GetOrgFromRequest() org: Organization,
    @Body() body: HashtagSetDto
  ) {
    return this._libraryService.createHashtag(org.id, body.name, body.tags);
  }

  @Delete('/hashtags/:id')
  async removeHashtag(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string
  ) {
    const removed = await this._libraryService.removeHashtag(org.id, id);
    if (!removed) {
      throw new HttpException('Hashtag set not found', 404);
    }
    return removed;
  }

  @Get('/replies')
  replies(@GetOrgFromRequest() org: Organization) {
    return this._libraryService.listReplies(org.id);
  }

  @Post('/replies')
  createReply(
    @GetOrgFromRequest() org: Organization,
    @Body() body: SavedReplyDto
  ) {
    return this._libraryService.createReply(org.id, body.title, body.body);
  }

  @Delete('/replies/:id')
  async removeReply(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string
  ) {
    const removed = await this._libraryService.removeReply(org.id, id);
    if (!removed) {
      throw new HttpException('Saved reply not found', 404);
    }
    return removed;
  }
}
