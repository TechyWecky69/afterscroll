import { ImportError, readArchive, type ReadingProgress } from './archive';
import type { Recap } from './model';

export type ImportMessage =
  | { type: 'progress'; progress: ReadingProgress }
  | { type: 'complete'; recap: Recap }
  | { type: 'error'; message: string };

function send(message: ImportMessage) {
  self.postMessage(message);
}

self.onmessage = async (event: MessageEvent<Blob>) => {
  try {
    const recap = await readArchive(event.data, (progress) => send({ type: 'progress', progress }));
    send({ type: 'complete', recap });
  } catch (error) {
    send({
      type: 'error',
      message: error instanceof ImportError
        ? error.message
        : 'This ZIP couldn’t be opened. Check that it’s the original Instagram download and try again.',
    });
  }
};
