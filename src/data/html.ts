import { Parser } from 'htmlparser2';
import type { Metric } from './model';

const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export function parseTimestamp(value: string) {
  const match = value.trim().match(/^([a-z]{3})\s+(\d{1,2}),\s+(\d{4})(?:\s+at)?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]m)?$/i);
  if (!match) return undefined;

  const [, monthName, dayText, yearText, hourText, minuteText, secondText, period] = match;
  const month = months.indexOf(monthName.toLowerCase());
  const day = Number(dayText);
  const year = Number(yearText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText ?? 0);
  if (month === -1 || day < 1 || year < 2010 || minute > 59 || second > 59) return undefined;
  if (period ? hour < 1 || hour > 12 : hour > 23) return undefined;

  // HTML exports omit the timezone. Preserve the displayed calendar date and clock time.
  const clockHour = period ? hour % 12 + (period.toLowerCase() === 'pm' ? 12 : 0) : hour;
  const timestamp = Date.UTC(year, month, day, clockHour, minute, second);
  return new Date(timestamp).getUTCDate() === day ? timestamp : undefined;
}

interface Event {
  time: number;
  account?: string;
  media?: string[];
}

interface Frame {
  tag: string;
  className: string;
  capture?: 'date' | 'cell' | 'flat';
  text?: string;
  label?: string;
  tableDepth: number;
}

interface Row {
  depth: number;
  time?: number;
  account?: string;
  media?: string[];
}

export function createHtmlReader(metric: Metric) {
  const frames: Frame[] = [];
  const events: Event[] = [];
  let containerDepth: number | undefined;
  let sawContainer = false;
  let sawEmptyMessage = false;
  let sawContent = false;
  let rows = 0;
  let row: Row | undefined;
  const comment = metric === 'postComments' || metric === 'reelComments';
  const flat = metric === 'commentLikes' || metric === 'follows';

  const parser = new Parser({
    onopentag(tag, attrs) {
      const parent = frames.at(-1);
      const depth = frames.length;
      const className = ` ${attrs.class ?? ''} `;
      if (tag === 'main' || className.includes(' _a706 ')) {
        containerDepth = depth;
        sawContainer = true;
      }
      if (containerDepth !== undefined && depth === containerDepth + 1 && className.includes(' _a6-g ')) {
        row = { depth };
        rows++;
      }

      const frame: Frame = {
        tag,
        className,
        tableDepth: (parent?.tableDepth ?? 0) + Number(tag === 'table'),
      };
      if (row) {
        if (tag === 'div' && depth === row.depth + 1 && className.includes(' _a6-o ')) {
          frame.capture = 'date';
        } else if (tag === 'td' && (comment || metric === 'postLikes')) {
          frame.capture = 'cell';
        } else if (flat && tag === 'div' && depth === row.depth + 3 && parent?.tag === 'div') {
          frame.capture = 'flat';
        }

        if (metric === 'posts' && (tag === 'a' || tag === 'video')) {
          const path = (attrs.href ?? attrs.src ?? '').replace(/^(?:(?:\.\.\/)|(?:\.\/))+/, '');
          if (path.startsWith('media/')) (row.media ??= []).push(path);
        }
      }
      frames.push(frame);
    },
    ontext(text) {
      const frame = frames.at(-1);
      if (frame?.capture && (frame.text?.length ?? 0) < 120) {
        frame.text = (frame.text ?? '') + text.slice(0, 120);
      }
      if (containerDepth !== undefined && !row && text.trim()) {
        sawContent = true;
        if (/^\s*(?:no data(?: available)?|no information(?: available)?)\.?\s*$/i.test(text)) {
          sawEmptyMessage = true;
        }
      }
    },
    onclosetag() {
      const frame = frames.pop();
      const parent = frames.at(-1);
      if (frames.length === containerDepth) containerDepth = undefined;
      if (!row || !frame) return;

      const text = frame.text?.trim() ?? '';
      if (frame.capture === 'date' || (frame.capture === 'flat' && !row.time)) {
        row.time = parseTimestamp(text);
      } else if (frame.capture === 'cell' && parent?.tag === 'tr') {
        if (frame.className.includes(' _a6_q ')) {
          parent.label = text;
        } else if (frame.className.includes(' _a6_r ')) {
          if (comment && parent.label === 'Time' && frame.tableDepth === 1) {
            row.time = parseTimestamp(text);
          }
          if (metric === 'postLikes' && parent.label === 'Username' && /^[a-z0-9_.]{1,30}$/i.test(text)) {
            row.account ??= text.toLowerCase();
          }
        }
      }

      if (frames.length === row.depth) {
        if (row.time !== undefined) events.push({ time: row.time, account: row.account, media: row.media });
        row = undefined;
      }
    },
  });

  return {
    write: (chunk: string) => parser.write(chunk),
    finish() {
      parser.end();
      const empty = sawContainer && rows === 0 && (!sawContent || sawEmptyMessage);
      return { events, failed: events.length === 0 && !empty, skipped: rows - events.length };
    },
  };
}
