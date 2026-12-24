import { ArrowDownToLine, ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityChart } from './ActivityChart';
import { activityMetrics, commentMetrics, dayMs, metrics, startOfYear, type Metric, type Recap } from './data/model';
import { downloadCard } from './download';

const number = new Intl.NumberFormat();
const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'long', timeZone: 'UTC' });
const hourFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', timeZone: 'UTC' });

interface Slide {
  chapter: string;
  heading: string;
  theme: string;
  body: ReactNode;
}

function Stat({ count, label }: { count: number | null; label: string }) {
  return (
    <div className="hero-stat">
      <strong>{count === null ? '—' : number.format(count)}</strong>
      <span>{label}</span>
    </div>
  );
}

function Breakdown({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="breakdown">
      {items.map(({ label, value }) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}

function safeDate(date: number | undefined) {
  return date === undefined ? '—' : shortDate.format(date);
}

function peak(values: number[]) {
  const index = values.indexOf(Math.max(...values));
  return values[index] > 0 ? index : undefined;
}

function buildSlides(recap: Recap, year: number, share: () => void) {
  const stats = recap.years[year];
  const otherYearHasRecords = (metric: Metric) => Object.values(recap.years).some((entry) => entry.totals[metric]);
  const count = (metric: Metric) => {
    const recorded = stats.totals[metric];
    return recorded?.count ?? (recap.sources[metric] === 'read' && !otherYearHasRecords(metric) ? 0 : null);
  };
  const sum = (keys: Metric[]) => {
    const values = keys.map(count);
    return values.every((value) => value === null) ? null : values.reduce<number>((total, value) => total + (value ?? 0), 0);
  };
  const isAvailable = (metric: Metric) => recap.sources[metric] === 'read' || stats.totals[metric] !== undefined;
  const text = (metric: Metric) => {
    const value = count(metric);
    if (value !== null) return number.format(value);
    if (recap.sources[metric] === 'read') return 'No records for this year';
    return recap.sources[metric] ? 'Couldn’t read' : 'Not included';
  };
  const windowLabel = (metric: Metric) => {
    const total = stats.totals[metric];
    if (!total) return '';
    const first = shortDate.format(total.first);
    const last = shortDate.format(total.last);
    return first === last ? first : `${first} – ${last}`;
  };
  const itemsFor = (keys: Metric[], withDates = false) => keys.map((key) => ({
    label: metrics[key],
    value: withDates && windowLabel(key) ? `${text(key)} · ${windowLabel(key)}` : text(key),
  }));
  const commentPeak = peak(stats.commentDays);
  const busyDay = peak(stats.activityDays);
  const busyHour = peak(stats.activityHours);
  const weekdays = Array<number>(7).fill(0);
  let streak = 0;
  let longest = 0;
  stats.activityDays.forEach((count, index) => {
    if (count) {
      weekdays[new Date(startOfYear(year) + index * dayMs).getUTCDay()] += count;
      longest = Math.max(longest, ++streak);
    } else {
      streak = 0;
    }
  });
  const busyWeekday = peak(weekdays);
  const published: Metric[] = ['posts', 'reels', 'stories', 'follows'];

  const slides: Slide[] = [
    {
      chapter: 'Overview', heading: 'Your year in the feed', theme: 'cover',
      body: <>
        <div className="story-year">{year}</div>
        {busyDay !== undefined && <div className="cover-chart">
          <ActivityChart values={stats.activityMonths} compact />
          <div className="preview-months"><span>Jan</span><span>Dec</span></div>
          <p>Recorded likes, comments, and reposts by month</p>
        </div>}
      </>,
    },
    {
      chapter: 'Views', heading: 'Just one more video', theme: 'blue',
      body: <>
        <Stat count={count('videos')} label="video views logged in your export" />
        {windowLabel('videos') ? (
          <p><strong>Dates with records: {windowLabel('videos')}.</strong> This log may miss videos you watched, even between those dates.</p>
        ) : (
          <p>Video views: {text('videos').toLowerCase()}.</p>
        )}
        <Breakdown items={itemsFor(['postViews', 'storyViews', 'adViews'], true)} />
      </>,
    },
    {
      chapter: 'Likes', heading: 'You showed some love', theme: 'lime',
      body: <>
        <Stat count={sum(['postLikes', 'commentLikes', 'storyLikes'])} label="recorded likes" />
        <Breakdown items={itemsFor(['postLikes', 'commentLikes', 'storyLikes'])} />
      </>,
    },
    {
      chapter: 'Comments', heading: 'You had thoughts', theme: 'paper',
      body: <>
        <Stat count={sum(commentMetrics)} label="comments you wrote" />
        <Breakdown items={itemsFor(commentMetrics)} />
        {commentPeak !== undefined && <p>Your busiest commenting day was {safeDate(startOfYear(year) + commentPeak * dayMs)}.</p>}
      </>,
    },
    {
      chapter: 'Reposts & saves', heading: 'Worth passing on', theme: 'blue',
      body: <>
        <Stat count={count('reposts')} label="reposts in your export" />
        <Breakdown items={itemsFor(['reposts', 'saves'])} />
      </>,
    },
  ];

  if (stats.topAccounts.length > 0) {
    slides.push({
      chapter: 'Top accounts', heading: 'You kept coming back', theme: 'paper',
      body: <>
        <p>Accounts whose posts you liked most, where the export identifies the author.</p>
        <Breakdown items={stats.topAccounts.map(({ name, count }) => ({ label: `@${name}`, value: `${number.format(count)} likes` }))} />
      </>,
    });
  }

  slides.push({
    chapter: 'Activity by month', heading: 'When you showed up', theme: 'paper',
    body: <>
      {busyDay === undefined ? <p>No likes, comments, or reposts were recorded in this year’s export.</p> : <>
        <ActivityChart values={stats.activityMonths} />
        <Breakdown items={[
          { label: 'Most active weekday', value: busyWeekday === undefined ? '—' : weekday.format(Date.UTC(2023, 0, 1 + busyWeekday)) },
          { label: 'Most active hour', value: busyHour === undefined ? '—' : hourFormat.format(startOfYear(year) + busyHour * 3_600_000) },
          { label: 'Busiest day', value: safeDate(startOfYear(year) + busyDay * dayMs) },
          { label: 'Longest active streak', value: `${longest} ${longest === 1 ? 'day' : 'days'}` },
        ]} />
        <p>Based on recorded likes, comments, and reposts. Clock times are as shown in the export.</p>
      </>}
    </>,
  });

  if (published.some(isAvailable)) {
    slides.push({
      chapter: 'Posts & follows', heading: 'You made the feed, too', theme: 'lime',
      body: <><p>A look at what you put out into the world and who you followed.</p><Breakdown items={itemsFor(published)} /></>,
    });
  }

  const summary = [
    { label: 'Logged video views', value: text('videos'), detail: windowLabel('videos') },
    { label: 'Likes', value: sum(['postLikes', 'commentLikes', 'storyLikes']) },
    { label: 'Comments', value: sum(commentMetrics) },
    { label: 'Reposts', value: text('reposts') },
  ].map((item) => ({
    ...item,
    value: typeof item.value === 'number' ? number.format(item.value) : (item.value ?? 'Unavailable'),
  }));
  const sourceNotes = Object.entries(recap.sources).filter(([, state]) => state !== 'read');
  const missingActivity = activityMetrics.some((key) => count(key) === null || recap.sources[key] === 'partial');
  slides.push({
    chapter: 'Share card', heading: `${year}, wrapped`, theme: 'summary',
    body: <>
      <Breakdown items={summary.map(({ label, value, detail }) => ({ label, value: detail ? `${value} · ${detail}` : value }))} />
      {missingActivity && <p>Likes and comments are totals from the available sections.</p>}
      {sourceNotes.length > 0 && <details className="data-notes"><summary>Data coverage</summary><p>{sourceNotes.map(([key, state]) => `${metrics[key as Metric]}: ${state === 'partial' ? 'partly read' : 'couldn’t read'}`).join(' · ')}</p></details>}
      <button className="button button-primary story-download" type="button" onClick={share}><ArrowDownToLine size={18} /> Save recap card</button>
    </>,
  });
  return { slides, summary };
}

export function Story({ recap, demo, onExit }: { recap: Recap; demo: boolean; onExit: () => void }) {
  const years = Object.keys(recap.years).map(Number).sort((a, b) => b - a);
  const [year, setYear] = useState(years[0]);
  const [index, setIndex] = useState(0);
  const [saveStatus, setSaveStatus] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const { slides, summary } = buildSlides(recap, year, async () => {
    const saved = await downloadCard(year, summary, demo).catch(() => false);
    setSaveStatus(saved ? 'Recap card download started.' : 'Couldn’t save the recap card. Try again.');
  });
  const slide = slides[index];
  const last = index === slides.length - 1;

  useEffect(() => {
    const title = heading.current;
    title?.focus({ preventScroll: true });
    const card = title?.closest('article');
    if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: 'start' });
  }, [index, year]);

  function move(offset: number) {
    setSaveStatus('');
    setIndex((current) => Math.max(0, Math.min(current + offset, slides.length - 1)));
  }

  return (
    <main className="story-shell" onKeyDown={(event) => {
      if (event.key === 'Escape') onExit();
      if ((event.target as HTMLElement).closest('select')) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        move(event.key === 'ArrowRight' ? 1 : -1);
      }
    }}>
      <aside className="story-sidebar" aria-label="Recap controls">
        <div className="story-toolbar">
          <button type="button" className="story-exit" onClick={onExit}><X size={18} /> Exit recap</button>
          {demo && <span className="demo-badge">Demo data</span>}
          <label className="year-select">
            Year
            <select value={year} onChange={(event) => {
              setIndex(0);
              setYear(Number(event.target.value));
              setSaveStatus('');
            }}>
              {years.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
        </div>
        <nav className="story-progress" aria-label="Recap chapters">
          {slides.map((item, position) => (
            <button
              type="button"
              key={item.chapter}
              aria-label={`Slide ${position + 1}: ${item.chapter}`}
              aria-current={position === index ? 'step' : undefined}
              className={position <= index ? 'visited' : ''}
              onClick={() => { setIndex(position); setSaveStatus(''); }}
            >
              <span className="chapter-index">{String(position + 1).padStart(2, '0')}</span>
              <span className="chapter-name">{item.chapter}</span>
            </button>
          ))}
        </nav>
      </aside>
      <div className="story-stage">
        <article
          key={`${year}-${index}`}
          className={`story-card ${slide.theme}`}
          onTouchStart={(event) => {
            const point = event.touches[0];
            touch.current = { x: point.clientX, y: point.clientY };
          }}
          onTouchEnd={(event) => {
            const start = touch.current;
            touch.current = null;
            if (!start) return;
            const point = event.changedTouches[0];
            const dx = point.clientX - start.x;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(point.clientY - start.y)) move(dx < 0 ? 1 : -1);
          }}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest('button, summary, a, details') || window.getSelection()?.toString()) return;
            const { left, width } = event.currentTarget.getBoundingClientRect();
            move(event.clientX < left + width * .34 ? -1 : 1);
          }}
        >
          <header className="story-card-header">
            <span>{slide.chapter}</span>
            <span aria-label={`Slide ${index + 1} of ${slides.length}`}>{String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</span>
          </header>
          <div className="story-content">
            <h1 ref={heading} tabIndex={-1}>{slide.heading}</h1>
            {slide.body}
            {last && saveStatus && <p role="status">{saveStatus}</p>}
          </div>
        </article>
        <div className="story-controls">
          <button type="button" className="button button-secondary" onClick={() => move(-1)} disabled={index === 0}><ArrowLeft size={17} /> Back</button>
          <span className="story-key-hint">Tap, swipe, or use arrow keys</span>
          <button type="button" className="button button-primary" onClick={() => last ? onExit() : move(1)}>{last ? 'Done' : 'Next'} <ArrowRight size={17} /></button>
        </div>
      </div>
    </main>
  );
}
