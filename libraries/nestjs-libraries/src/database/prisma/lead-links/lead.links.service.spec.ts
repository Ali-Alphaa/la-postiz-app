import { LeadLinksService } from './lead.links.service';

jest.mock('@gitroom/nestjs-libraries/anthropic/anthropic.service', () => ({
  AnthropicService: class {},
}));
jest.mock('@gitroom/nestjs-libraries/database/prisma/growth/x.voice.service', () => ({
  XVoiceService: class {},
}));
jest.mock('@gitroom/nestjs-libraries/database/prisma/media/media.service', () => ({
  MediaService: class {},
}));
jest.mock('@gitroom/nestjs-libraries/database/prisma/lead-links/lead.links.repository', () => ({
  LeadLinksRepository: class {},
}));
jest.mock('@gitroom/nestjs-libraries/upload/upload.factory', () => ({
  UploadFactory: {
    createStorage: () => ({
      uploadSimple: async () => 'https://files.test/copy.png',
    }),
  },
}));

const setup = (own: { id: string; path: string } | null) => {
  const media = {
    getMediaById: jest.fn(),
    getMediaByPath: jest.fn(async () => own),
    saveFile: jest.fn(async (_org, _name, path) => ({ id: 'new', path })),
  };
  const repository = {
    getMagnet: jest.fn(async () => ({
      id: 'magnet',
      coverUrl: 'https://elsewhere.test/cover.png',
      coverMediaId: null as string | null,
    })),
    saveCoverMedia: jest.fn(),
  };
  const service = new LeadLinksService(
    repository as any,
    {} as any,
    {} as any,
    media as any
  );
  return { service, media };
};

describe('LeadLinksService coverMedia', () => {
  it('copies an outside cover into the storage', async () => {
    const { service, media } = setup(null);
    await expect(service.coverMedia('org', 'magnet')).resolves.toEqual({
      id: 'new',
      path: 'https://files.test/copy.png',
    });
    expect(media.saveFile).toHaveBeenCalledWith(
      'org',
      'copy.png',
      'https://files.test/copy.png'
    );
  });

  it('reuses a cover that is already in the library', async () => {
    const own = { id: 'own', path: 'https://elsewhere.test/cover.png' };
    const { service, media } = setup(own);
    await expect(service.coverMedia('org', 'magnet')).resolves.toEqual(own);
    expect(media.saveFile).not.toHaveBeenCalled();
  });
});
