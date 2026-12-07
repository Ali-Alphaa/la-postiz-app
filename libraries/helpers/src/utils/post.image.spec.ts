import {
  adaptCaption,
  defaultCaption,
  imageText,
  splitSlides,
} from '@gitroom/helpers/utils/post.image';

const link = 'https://thesigmatrader.com/free?src=x-cs-01';

describe('imageText', () => {
  it('turns editor html into text and leaves the links out', () => {
    expect(
      imageText(`<p>Learn to trade.</p><p></p><p>Free guide: ${link}</p>`)
    ).toBe('Learn to trade.\n\nFree guide:');
  });
});

describe('defaultCaption', () => {
  it('is the first line plus the links of every part', () => {
    expect(
      defaultCaption(['<p>Hook line.</p><p>More.</p>', `<p>${link}</p>`])
    ).toBe(`Hook line.\n\n${link}`);
  });

  it('is only the first line without links', () => {
    expect(defaultCaption(['<p>Hook line.</p><p>More.</p>'])).toBe(
      'Hook line.'
    );
  });
});

describe('adaptCaption', () => {
  it('retags the links for the platform where they can be clicked', () => {
    expect(
      adaptCaption(
        `Hook\n\n${link}&utm_source=x&utm_content=abc`,
        'facebook',
        true
      )
    ).toBe('Hook\n\nhttps://thesigmatrader.com/free?src=facebook-cs-01');
  });

  it('says link in bio once where links cannot be clicked', () => {
    expect(
      adaptCaption(`Hook\n\n${link}\nthesigmatrader.com`, 'instagram', false)
    ).toBe('Hook\n\nLink in bio');
  });

  it('leaves a caption without links alone', () => {
    expect(adaptCaption('Hook', 'tiktok', false)).toBe('Hook');
  });
});

describe('splitSlides', () => {
  const fits = (text: string) => text.length <= 20;

  it('gives every thread part its own slide', () => {
    expect(splitSlides(['one', 'two'], fits)).toEqual(['one', 'two']);
  });

  it('breaks a long part between paragraphs', () => {
    expect(
      splitSlides(['first part\n\nsecond\n\nthird paragraph'], fits)
    ).toEqual(['first part\n\nsecond', 'third paragraph']);
  });

  it('breaks a paragraph that is too long between words', () => {
    expect(splitSlides(['aaaa bbbb cccc dddd eeee'], fits)).toEqual([
      'aaaa bbbb cccc dddd',
      'eeee',
    ]);
  });

  it('skips empty parts', () => {
    expect(splitSlides(['', 'one'], fits)).toEqual(['one']);
  });
});
