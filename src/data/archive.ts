import { BlobReader, ZipReader, type FileEntry } from '@zip.js/zip.js';
import { createHtmlReader } from './html';
import { metrics, RecapBuilder, type Metric, type SourceState } from './model';

const files: Record<Metric, string> = {
  videos: 'ads_and_topics/videos_watched',
  postViews: 'ads_and_topics/posts_viewed',
  storyViews: 'story_interactions/stories_viewed',
  adViews: 'ads_and_topics/ads_viewed',
  postLikes: 'likes/liked_posts',
  commentLikes: 'likes/liked_comments',
  storyLikes: 'story_interactions/story_likes',
  postComments: 'comments/post_comments',
  reelComments: 'comments/reels_comments',
  reposts: 'media/reposts',
  saves: 'saved/saved_posts',
  posts: 'media/posts',
  reels: 'media/reels',
  stories: 'media/stories',
  follows: 'followers_and_following/following',
};

const sources = Object.entries(files).map(([metric, path]) => ({
  metric: metric as Metric,
  pattern: new RegExp(`(?:^|/)${path}(?:_\\d+)?\\.html$`, 'i'),
}));
const maxEntries = 50_000;
const maxActivityBytes = 1024 * 1024 * 1024;
const maxPageBytes = maxActivityBytes / 2;

export interface ReadingProgress {
  fraction: number;
  label: string;
}

export class ImportError extends Error {}

export async function readArchive(file: Blob, progress: (update: ReadingProgress) => void) {
  const reader = new ZipReader(new BlobReader(file), {
    useWebWorkers: false,
    checkSignature: true,
  });
  try {
    const entries: { entry: FileEntry; metric: Metric }[] = [];
    let seen = 0;
    for await (const entry of reader.getEntriesGenerator()) {
      if (++seen > maxEntries) {
        throw new ImportError('This export contains too many files. Try exporting your activity for a shorter date range.');
      }
      if (entry.directory || entry.filename.split('/').includes('__MACOSX')) continue;
      const source = sources.find(({ pattern }) => pattern.test(entry.filename));
      if (source) entries.push({ entry, metric: source.metric });
    }
    if (entries.length === 0) {
      throw new ImportError('No supported activity files were found. Choose an Instagram ZIP exported in HTML format.');
    }

    // A numbered posts page can contain the same media as the export's unnumbered page.
    entries.sort((a, b) => b.entry.filename.localeCompare(a.entry.filename, undefined, { numeric: true }));
    const knownPostMedia = new Set<string>();
    const builder = new RecapBuilder();
    const totalBytes = entries.reduce((total, { entry }) => total + (entry.uncompressedSize <= maxPageBytes ? entry.uncompressedSize : 0), 0);
    if (totalBytes > maxActivityBytes) {
      throw new ImportError('The activity files in this export are too large. Try choosing a shorter date range.');
    }
    const processedNames = new Set<string>();
    let finishedBytes = 0;

    for (const { entry, metric } of entries) {
      if (processedNames.has(entry.filename)) continue;
      processedNames.add(entry.filename);
      const label = metrics[metric];
      const update = (bytes = 0) => progress({
        fraction: Math.min(1, (finishedBytes + bytes) / Math.max(1, totalBytes)),
        label,
      });
      update();

      let state: SourceState = 'unreadable';
      // Ignore unusually large activity pages without expanding arbitrary amounts of memory.
      const pageBytes = entry.uncompressedSize <= maxPageBytes ? entry.uncompressedSize : 0;
      if (pageBytes > 0 && !entry.encrypted) {
        const parser = createHtmlReader(metric);
        const decoder = new TextDecoder();
        let bytesRead = 0;
        let lastUpdate = 0;
        try {
          await entry.getData(new WritableStream<Uint8Array>({
            write(chunk) {
              bytesRead += chunk.byteLength;
              if (bytesRead > entry.uncompressedSize) throw new Error('Invalid ZIP entry size');
              parser.write(decoder.decode(chunk, { stream: true }));
              if (bytesRead - lastUpdate >= 512 * 1024) {
                update(bytesRead);
                lastUpdate = bytesRead;
              }
            },
          }));
          parser.write(decoder.decode());
          const result = parser.finish();
          state = result.failed ? 'unreadable' : result.skipped ? 'partial' : 'read';
          const pageMedia = new Set<string>();
          for (const { time, account, media } of result.events) {
            if (media?.some((path) => knownPostMedia.has(path))) continue;
            media?.forEach((path) => pageMedia.add(path));
            builder.add(metric, time, account);
          }
          pageMedia.forEach((path) => knownPostMedia.add(path));
        } catch {
          // A damaged section doesn't prevent the rest of the archive from being used.
        }
      }

      const previous = builder.recap.sources[metric];
      builder.recap.sources[metric] = !previous || previous === state ? state : 'partial';
      finishedBytes += pageBytes;
      update();
    }

    const recap = builder.finish();
    if (Object.keys(recap.years).length === 0) {
      throw new ImportError('No dated activity could be read. Try an HTML export that includes your Instagram activity.');
    }
    return recap;
  } finally {
    await reader.close();
  }
}
