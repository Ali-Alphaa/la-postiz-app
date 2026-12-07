// The text work behind "post as image": what is drawn in the picture, what goes
// in the caption next to it and how a long post is cut into slides.
import { findLinks, stripLinks } from '@gitroom/helpers/utils/strip.links';

export const LINK_IN_BIO = 'Link in bio';

// the editor saves html, both the picture and the caption are plain text
export const toPlainText = (html: string) =>
  (html || '')
    .replace(/<\/(p|h\d|ul)>\s*|<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<\/li>\s*/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

// a link in a picture can't be clicked, so none is drawn
export const imageText = (html: string) => stripLinks(toPlainText(html));

export const defaultCaption = (parts: string[]) => {
  const first =
    imageText(parts[0] || '')
      .split('\n')
      .find((line) => line.trim()) || '';
  const links = Array.from(
    new Set(parts.flatMap((part) => findLinks(toPlainText(part))))
  );

  return [first.trim(), links.join('\n')].filter((p) => p).join('\n\n');
};

// the link was tagged for where it was written, a sign-up has to be credited to
// the platform it really came from. The utm tags are added again at publish.
const retag = (link: string, platform: string) => {
  let url: URL;
  try {
    url = new URL(link);
  } catch (err) {
    return link;
  }

  const source = url.searchParams.get('src');
  if (source) {
    // lead links are tagged platform-code-position
    url.searchParams.set('src', source.replace(/^[^-]+(?=-)/, platform));
  }
  url.searchParams.delete('utm_source');
  url.searchParams.delete('utm_content');

  return url.toString();
};

export const adaptCaption = (
  caption: string,
  platform: string,
  clickableLinks: boolean
) => {
  const links = findLinks(caption);
  if (!links.length) {
    return caption;
  }

  if (!clickableLinks) {
    return [stripLinks(caption), LINK_IN_BIO].filter((p) => p).join('\n\n');
  }

  return links.reduce(
    (text, link) => text.replace(link, () => retag(link, platform)),
    caption
  );
};

// packs the pieces into as few slides as they fit in, cutting a piece that
// doesn't fit on its own with the next, finer separator
const pack = (
  text: string,
  fits: (slide: string) => boolean,
  separators: string[]
): string[] => {
  if (fits(text) || !separators.length) {
    return [text];
  }

  const [separator, ...finer] = separators;
  const slides: string[] = [];
  let slide = '';
  for (const piece of text.split(separator)) {
    const joined = slide ? slide + separator + piece : piece;
    if (fits(joined)) {
      slide = joined;
      continue;
    }

    if (slide) {
      slides.push(slide);
    }

    const cut = pack(piece, fits, finer);
    slide = cut.pop()!;
    slides.push(...cut);
  }

  return [...slides, slide].filter((p) => p.trim());
};

// every part of a thread starts a slide, a long part is cut between paragraphs
export const splitSlides = (
  parts: string[],
  fits: (slide: string) => boolean
) =>
  parts
    .filter((part) => part.trim())
    .flatMap((part) => pack(part, fits, ['\n\n', '\n', ' ']));
