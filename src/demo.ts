import { RecapBuilder, type Metric } from './data/model';

export function demoRecap() {
  const builder = new RecapBuilder();
  const sample: [Metric, number, number][] = [
    ['videos', 368, 349], ['postViews', 216, 349], ['storyViews', 1821, 326], ['adViews', 39, 356],
    ['postLikes', 8264, 0], ['commentLikes', 912, 0], ['storyLikes', 419, 0],
    ['postComments', 236, 0], ['reelComments', 47, 28], ['reposts', 173, 51],
    ['saves', 308, 0], ['posts', 14, 0], ['reels', 7, 0], ['stories', 81, 0], ['follows', 46, 0],
  ];
  const names = ['studio.aster', 'sundae.archive', 'citrusclub', 'tinydetours', 'made.by.moon'];
  const sampleMonths = [0, 1, 2, 2, 3, 4, 4, 4, 5, 6, 7, 7, 8, 8, 8, 8, 9, 10, 10, 11, 11, 11];
  for (const [metric, count, start] of sample) {
    builder.recap.sources[metric] = 'read';
    for (let index = 0; index < count; index++) {
      const day = start + (index * 47 % (365 - start));
      const hour = 17 + (index * 13 % 7);
      const account = metric === 'postLikes' && index % 4 === 0 ? names[index % names.length] : undefined;
      const time = start === 0
        ? Date.UTC(2025, sampleMonths[index % sampleMonths.length], 1 + index * 13 % 28, hour)
        : Date.UTC(2025, 0, day + 1, hour);
      builder.add(metric, time, account);
    }
  }
  return builder.finish();
}
