import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  Param,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { Organization } from '@prisma/client';
import { billingLimitsApply } from '@gitroom/helpers/utils/billing.enabled';
import { MediaService } from '@gitroom/nestjs-libraries/database/prisma/media/media.service';
import { ApiTags } from '@nestjs/swagger';
import handleR2Upload from '@gitroom/nestjs-libraries/upload/r2.uploader';
import { FileInterceptor } from '@nestjs/platform-express';
import { streamUploadOptions } from '@gitroom/nestjs-libraries/upload/multer.stream.engine';
import { SubscriptionService } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service';
import { UploadFactory } from '@gitroom/nestjs-libraries/upload/upload.factory';
import { SaveMediaInformationDto } from '@gitroom/nestjs-libraries/dtos/media/save.media.information.dto';
import { VideoDto } from '@gitroom/nestjs-libraries/dtos/videos/video.dto';
import { VideoFunctionDto } from '@gitroom/nestjs-libraries/dtos/videos/video.function.dto';
import sharp from 'sharp';
import { spawn } from 'child_process';
import { mkdtemp, readFile, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

@ApiTags('Media')
@Controller('/media')
export class MediaController {
  private storage = UploadFactory.createStorage();
  constructor(
    private _mediaService: MediaService,
    private _subscriptionService: SubscriptionService
  ) {}

  @Delete('/:id')
  deleteMedia(@GetOrgFromRequest() org: Organization, @Param('id') id: string) {
    return this._mediaService.deleteMedia(org.id, id);
  }

  @Post('/generate-video')
  generateVideo(
    @GetOrgFromRequest() org: Organization,
    @Body() body: VideoDto
  ) {
    console.log('hello');
    return this._mediaService.generateVideo(org, body);
  }

  @Post('/generate-image')
  async generateImage(
    @GetOrgFromRequest() org: Organization,
    @Req() req: Request,
    @Body('prompt') prompt: string,
    isPicturePrompt = false
  ) {
    const total = await this._subscriptionService.checkCredits(org);
    if (billingLimitsApply(org.billingRequired) && total.credits <= 0) {
      return false;
    }

    try {
      const image = await this._mediaService.generateImage(
        prompt,
        org,
        isPicturePrompt
      );

      // only the design editor calls this route directly, and it keeps the
      // image on its canvas until the design is saved
      if (!isPicturePrompt) {
        await this._subscriptionService.setCreditSource(
          org.id,
          image.creditId,
          'design_editor'
        );
      }

      return {
        output: 'data:image/png;base64,' + image.output,
        creditId: image.creditId,
      };
    } catch (err) {
      // the last credit went to a request that was running at the same moment
      if (err instanceof HttpException && err.getStatus() === 402) {
        return false;
      }
      throw err;
    }
  }

  @Post('/generate-image-with-prompt')
  async generateImageFromText(
    @GetOrgFromRequest() org: Organization,
    @Req() req: Request,
    @Body('prompt') prompt: string
  ) {
    const image = await this.generateImage(org, req, prompt, true);
    if (!image) {
      return false;
    }

    const file = await this.storage.uploadSimple(image.output);

    const media = await this._mediaService.saveFile(
      org.id,
      file.split('/').pop(),
      file
    );
    await this._subscriptionService.linkCreditsToMedia(
      org.id,
      [image.creditId],
      media.id
    );

    return media;
  }

  @Post('/upload-server')
  @UseInterceptors(FileInterceptor('file', streamUploadOptions()))
  async uploadServer(
    @GetOrgFromRequest() org: Organization,
    @UploadedFile() file: Express.Multer.File
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }
    return this._mediaService.saveFile(
      org.id,
      file.filename,
      file.path,
      file.originalname
    );
  }

  @Post('/save-media')
  async saveMedia(
    @GetOrgFromRequest() org: Organization,
    @Req() req: Request,
    @Body('name') name: string,
    @Body('originalName') originalName: string
  ) {
    if (!name) {
      return false;
    }

    // the uploader only sends the bare object name the bucket upload returned,
    // anything else would make the stored path point outside the bucket
    if (
      !process.env.CLOUDFLARE_BUCKET_URL ||
      typeof name !== 'string' ||
      /[\\/]/.test(name) ||
      name === '.' ||
      name === '..'
    ) {
      throw new BadRequestException('Invalid file name');
    }

    return this._mediaService.saveFile(
      org.id,
      name,
      process.env.CLOUDFLARE_BUCKET_URL + '/' + name,
      originalName || undefined
    );
  }

  @Post('/information')
  saveMediaInformation(
    @GetOrgFromRequest() org: Organization,
    @Body() body: SaveMediaInformationDto
  ) {
    return this._mediaService.saveMediaInformation(org.id, body);
  }

  @Post('/import-url')
  async importUrl(
    @GetOrgFromRequest() org: Organization,
    @Body() body: { url: string }
  ) {
    if (!body.url || !body.url.startsWith('https://')) {
      throw new BadRequestException('Use a public https URL');
    }
    const path = await this.storage.uploadSimple(body.url);
    return this._mediaService.saveFile(
      org.id,
      path.split('/').pop() || 'import',
      path,
      'Imported file'
    );
  }

  @Post('/suggestions')
  async suggestions(@GetOrgFromRequest() org: Organization) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#612BD3"/><stop offset="1" stop-color="#FC69FF"/></linearGradient></defs><rect width="1080" height="1080" fill="url(#g)"/><text x="80" y="540" fill="white" font-size="84" font-family="sans-serif">Mejora Social</text></svg>`;
    const png = await sharp(Buffer.from(svg)).png().toBuffer();
    const dataUrl = `data:image/png;base64,${png.toString('base64')}`;
    const path = await this.storage.uploadSimple(dataUrl);
    const graphic = await this._mediaService.saveFile(
      org.id,
      path.split('/').pop() || 'graphic.png',
      path,
      'Mejora Social graphic'
    );
    const library = await this._mediaService.getMedia(org.id, 1);
    return {
      source: 'local',
      graphic,
      library,
    };
  }

  @Post('/video-frame')
  @UseInterceptors(FileInterceptor('file', streamUploadOptions()))
  async videoFrame(
    @GetOrgFromRequest() org: Organization,
    @UploadedFile('file') file: Express.Multer.File,
    @Body('seconds') seconds = '1'
  ) {
    if (!file?.path) {
      throw new BadRequestException('Upload a video file');
    }
    const at = Math.max(0, Number(seconds) || 0);
    const dir = await mkdtemp(join(tmpdir(), 'mejora-frame-'));
    const out = join(dir, 'frame.jpg');
    try {
      await new Promise<void>((resolve, reject) => {
        const child = spawn('ffmpeg', [
          '-y',
          '-ss',
          String(at),
          '-i',
          file.path,
          '-frames:v',
          '1',
          out,
        ]);
        child.on('error', reject);
        child.on('close', (code) => {
          if (code === 0) {
            resolve();
          } else {
            reject(new Error('ffmpeg failed'));
          }
        });
      });
    } catch (err) {
      await rm(dir, { recursive: true, force: true });
      throw new BadRequestException(
        'ffmpeg is not available or could not read this video. Upload a PNG or JPEG thumbnail instead.'
      );
    }
    const bytes = await readFile(out);
    await rm(dir, { recursive: true, force: true });
    const dataUrl = `data:image/jpeg;base64,${bytes.toString('base64')}`;
    const path = await this.storage.uploadSimple(dataUrl);
    return this._mediaService.saveFile(
      org.id,
      path.split('/').pop() || 'frame.jpg',
      path,
      'Video frame'
    );
  }

  @Post('/upload-simple')
  @UseInterceptors(FileInterceptor('file', streamUploadOptions()))
  async uploadSimple(
    @GetOrgFromRequest() org: Organization,
    @UploadedFile('file') file: Express.Multer.File,
    @Body('preventSave') preventSave: string = 'false',
    @Body('creditIds') creditIds?: string
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    if (preventSave === 'true') {
      return { path: file.path };
    }

    const media = await this._mediaService.saveFile(
      org.id,
      file.filename,
      file.path,
      file.originalname
    );

    // the AI images the design editor generated and kept in this design
    if (creditIds) {
      await this._subscriptionService.linkCreditsToMedia(
        org.id,
        creditIds.split(','),
        media.id
      );
    }

    return media;
  }

  @Post('/:endpoint')
  async uploadFile(
    @GetOrgFromRequest() org: Organization,
    @Req() req: Request,
    @Res() res: Response,
    @Param('endpoint') endpoint: string
  ) {
    const upload = await handleR2Upload(endpoint, req, res);
    // a rejected or failed completion has already answered with its own status
    if (endpoint !== 'complete-multipart-upload' || res.headersSent) {
      return upload;
    }

    // @ts-ignore
    const name = upload.Location.split('/').pop();
    const originalName = req.body?.file?.name;

    const saveFile = await this._mediaService.saveUploadedFile(
      org.id,
      name,
      // @ts-ignore
      upload.Location,
      originalName || undefined
    );

    res.status(200).json({ ...upload, saved: saveFile });
  }

  @Get('/:id/status')
  getMediaStatus(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string
  ) {
    return this._mediaService.getMediaStatus(org.id, id);
  }

  @Get('/')
  getMedia(
    @GetOrgFromRequest() org: Organization,
    @Query('page') page: number,
    @Query('search') search?: string
  ) {
    return this._mediaService.getMedia(org.id, page, search);
  }

  @Get('/video-options')
  getVideos() {
    return this._mediaService.getVideoOptions();
  }

  @Post('/video/function')
  videoFunction(
    @Body() body: VideoFunctionDto
  ) {
    return this._mediaService.videoFunction(body.identifier, body.functionName, body.params);
  }

  @Get('/generate-video/:type/allowed')
  generateVideoAllowed(
    @GetOrgFromRequest() org: Organization,
    @Param('type') type: string
  ) {
    return this._mediaService.generateVideoAllowed(org, type);
  }
}
