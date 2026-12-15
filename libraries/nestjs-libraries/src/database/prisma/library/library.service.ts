import { Injectable } from '@nestjs/common';
import { LibraryRepository } from '@gitroom/nestjs-libraries/database/prisma/library/library.repository';

@Injectable()
export class LibraryService {
  constructor(private _libraryRepository: LibraryRepository) {}

  listHashtags(orgId: string) {
    return this._libraryRepository.listHashtags(orgId);
  }

  createHashtag(orgId: string, name: string, tags: string) {
    return this._libraryRepository.createHashtag(orgId, name.trim(), tags.trim());
  }

  removeHashtag(orgId: string, id: string) {
    return this._libraryRepository.removeHashtag(orgId, id);
  }

  listReplies(orgId: string) {
    return this._libraryRepository.listReplies(orgId);
  }

  createReply(orgId: string, title: string, body: string) {
    return this._libraryRepository.createReply(orgId, title.trim(), body.trim());
  }

  removeReply(orgId: string, id: string) {
    return this._libraryRepository.removeReply(orgId, id);
  }
}
