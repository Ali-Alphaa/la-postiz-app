import { MediaService } from './media.service';

jest.mock('@gitroom/nestjs-libraries/database/prisma/media/media.repository', () => ({
  MediaRepository: class {},
}));
jest.mock('@gitroom/nestjs-libraries/openai/openai.service', () => ({
  OpenaiService: class {},
}));
jest.mock('@gitroom/nestjs-libraries/openai/generation.error', () => ({
  generationError: class {},
}));
jest.mock('@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service', () => ({
  SubscriptionService: class {},
}));
jest.mock('@gitroom/nestjs-libraries/dtos/media/save.media.information.dto', () => ({
  SaveMediaInformationDto: class {},
}));
jest.mock('@gitroom/nestjs-libraries/videos/video.manager', () => ({
  VideoManager: class {},
}));
jest.mock('@gitroom/nestjs-libraries/dtos/videos/video.dto', () => ({
  VideoDto: class {},
}));
jest.mock('@gitroom/nestjs-libraries/upload/upload.factory', () => ({
  UploadFactory: { createStorage: () => ({}) },
}));
jest.mock('@gitroom/backend/services/auth/permissions/permission.exception.class', () => ({
  AuthorizationActions: class {},
  Sections: class {},
  SubscriptionException: class {},
}), { virtual: true });
jest.mock('nestjs-temporal-core', () => ({
  TemporalService: class {},
}));
jest.mock('@gitroom/nestjs-libraries/temporal/temporal.search.attribute', () => ({
  organizationId: class {},
}));
jest.mock('@gitroom/nestjs-libraries/services/make.is', () => ({
  makeId: class {},
}));
jest.mock('@gitroom/nestjs-libraries/upload/media.processor.interface', () => ({
  MediaProcessorJob: class {},
}));
jest.mock('@gitroom/nestjs-libraries/redis/redis.service', () => ({
  ioRedis: class {},
}));
jest.mock('@gitroom/nestjs-libraries/dtos/webhooks/ssrf.safe.dispatcher', () => ({
  getSsrfSafeDispatcher: class {},
}));
jest.mock('@gitroom/nestjs-libraries/upload/custom.upload.validation', () => ({
  getMaxSize: class {},
  uploadStreamToStorage: class {},
}));

describe('MediaService deleteOrganizationMediaPage', () => {
  it('removes only the files of the organization', async () => {
    const ours = 'https://files.test/ours.png';
    const theirs = 'https://files.test/theirs.png';
    const outside = 'https://elsewhere.test/cover.png';
    const repository = {
      getDeletedOrganizationMedia: jest.fn(async () => [
        { id: '1', path: ours, thumbnail: null as string | null },
        { id: '2', path: theirs, thumbnail: theirs },
        { id: '3', path: outside, thumbnail: outside },
      ]),
      getPathsOfOthers: jest.fn(async () => [theirs]),
      getOrganizationMediaByPaths: jest.fn(async () =>
        [ours, theirs, outside].map((path) => ({ path }))
      ),
      getDeletedOrganizationTracks: jest.fn(async () => [] as any[]),
      markMediaDeleted: jest.fn(),
    };
    const removeFile = jest.fn();
    const service = Object.assign(Object.create(MediaService.prototype), {
      _mediaRepository: repository,
      storage: {
        removeFile,
        isStoredUrl: (url: string) => url.startsWith('https://files.test/'),
      },
    }) as MediaService;

    await expect(service.deleteOrganizationMediaPage('org')).resolves.toEqual({
      cursor: '3',
      failed: 0,
    });
    expect(removeFile.mock.calls).toEqual([[ours]]);
  });
});
