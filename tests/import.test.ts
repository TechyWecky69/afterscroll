import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BlobWriter, TextReader, ZipWriter } from '@zip.js/zip.js';
import { readArchive } from '../src/data/archive';
import { parseTimestamp } from '../src/data/html';

const start = 'Dec 10, 2026 12:05 am';
const end = 'Dec 23, 2026 3:46 pm';
const wrap = (body: string) => `<html><body><main>${body}</main></body></html>`;
const row = (body: string) => `<div class="pam _a6-g">${body}</div>`;
const timestamp = (date: string) => `<div class="_3-94 _a6-o">${date}</div>`;
const cells = (label: string, text: string) => `<tr><td class="_a6_q">${label}</td><td class="_a6_r">${text}</td></tr>`;
const flat = (date: string) => row(`<h2>Account</h2><div><div><div><a>Link</a></div><div>${date}</div></div></div>`);
const comment = (date: string) => row(`<table>${cells('Time', date)}</table>`);

async function zip(files: Record<string, string>) {
  const writer = new ZipWriter(new BlobWriter(), { useWebWorkers: false });
  for (const [path, html] of Object.entries(files)) {
    await writer.add(`wrapped-export/${path}`, new TextReader(html));
  }
  return writer.close();
}

test('imports paginated, nested and flat HTML while keeping repeated views and per-metric dates', async () => {
  const nested = row(`<table>${cells('Time', 'Nov 28, 2126 3:30 pm')}${cells('Username', 'Example.Account')}</table>`);
  const archive = await zip({
    'ads_information/ads_and_topics/videos_watched.html': wrap(row(nested + timestamp(end)).repeat(2)),
    'your_instagram_activity/likes/liked_posts.html': wrap(row(nested + timestamp(start))),
    'your_instagram_activity/likes/liked_comments.html': wrap(flat(end)),
    'your_instagram_activity/comments/post_comments_1.html': wrap(comment(end)),
    'your_instagram_activity/comments/post_comments_2.html': wrap(comment(start) + comment('not a date')),
    'your_instagram_activity/comments/reels_comments.html': wrap(comment(end)),
    'your_instagram_activity/media/reposts.html': wrap(row(nested + timestamp(end))),
    'your_instagram_activity/media/posts_1.html': wrap(row('<a href="../../media/posts/photo.jpg">Photo</a>' + timestamp(end))),
    'your_instagram_activity/media/posts.html': wrap(row('<a href="../../media/posts/thumbnail.jpg">Thumbnail</a><a href="../../media/posts/photo.jpg">Photo</a>' + timestamp(start))),
    'your_instagram_activity/saved/saved_posts.html': wrap(''),
    'your_instagram_activity/story_interactions/story_likes.html': wrap(row('broken record')),
    'logged_information/past_instagram_insights/posts.html': wrap(row(timestamp(end))),
  });
  const result = await readArchive(archive, () => {});

  assert.deepEqual(Object.keys(result.years), ['2026']);
  assert.deepEqual(result.years[2026].totals.videos, {
    count: 2,
    first: parseTimestamp(end),
    last: parseTimestamp(end),
  });
  assert.equal(result.years[2026].totals.postComments?.count, 2);
  assert.equal(result.years[2026].totals.reelComments?.count, 1);
  assert.equal(result.years[2026].totals.commentLikes?.count, 1);
  assert.equal(result.years[2026].totals.reposts?.count, 1);
  assert.equal(result.years[2026].totals.posts?.count, 1);
  assert.deepEqual(result.years[2026].topAccounts, [{ name: 'example.account', count: 1 }]);
  assert.equal(result.sources.postComments, 'partial');
  assert.equal(result.sources.storyLikes, 'unreadable');
  assert.equal(result.sources.saves, 'read');
  assert.equal(result.sources.storyViews, undefined);
});

test('validates displayed clock times and keeps the calendar date intact', () => {
  assert.equal(parseTimestamp(start), Date.UTC(2026, 11, 10, 0, 5));
  assert.equal(parseTimestamp('Feb 29, 2024 12:15 pm'), Date.UTC(2024, 1, 29, 12, 15));
  assert.equal(parseTimestamp('Feb 29, 2026 12:15 pm'), undefined);
  assert.equal(parseTimestamp('Dec 10, 2026 25:00'), undefined);
});

test('explains when an archive has no supported HTML files', async () => {
  const archive = await zip({ 'your_instagram_activity/likes/liked_posts.json': '[]' });
  await assert.rejects(readArchive(archive, () => {}), /Instagram ZIP exported in HTML/);
});
