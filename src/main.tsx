import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { ArrowUpRight, FileArchive, LockKeyhole, X } from 'lucide-react';
import '@fontsource-variable/manrope';
import '@fontsource-variable/space-grotesk';
import './styles.css';
import { RecapPreview } from './RecapPreview';
import { Story } from './Story';
import { demoRecap } from './demo';
import { SiteFooter, SiteHeader } from './SiteChrome';
import { readSavedRecap, recapStorageKey, removeSavedRecap, saveRecap } from './data/storage';
import type { ImportMessage } from './data/import.worker';
import type { Recap } from './data/model';
import type { ReadingProgress } from './data/archive';

const sampleRecap = demoRecap();
const importTimeout = 120_000;

function App() {
  const [story, setStory] = useState<{ recap: Recap; demo: boolean; restored?: boolean }>();
  const [saved, setSaved] = useState(readSavedRecap);
  const [remember, setRemember] = useState(true);
  const [storageNotice, setStorageNotice] = useState('');
  const [progress, setProgress] = useState<ReadingProgress>();
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const worker = useRef<Worker | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadButton = useRef<HTMLButtonElement>(null);
  const resumeButton = useRef<HTMLButtonElement>(null);
  const guide = useRef<HTMLDialogElement>(null);
  const dragDepth = useRef(0);

  useEffect(() => {
    function syncSavedRecap(event: StorageEvent) {
      if (event.key !== recapStorageKey && event.key !== null) return;
      setSaved(readSavedRecap());
      setStory((current) => current?.restored ? undefined : current);
    }
    window.addEventListener('storage', syncSavedRecap);
    return () => {
      window.removeEventListener('storage', syncSavedRecap);
      worker.current?.terminate();
      window.clearTimeout(timer.current);
    };
  }, []);

  function cancel() {
    window.clearTimeout(timer.current);
    worker.current?.terminate();
    worker.current = null;
    setProgress(undefined);
  }

  function openFile(file: File | undefined) {
    if (!file) return;
    setError('');
    setStorageNotice('');
    if (!file.name.toLowerCase().endsWith('.zip')) {
      setError('Choose the .zip file you downloaded from Instagram.');
      return;
    }
    cancel();
    setProgress({ fraction: 0, label: 'Checking the archive' });
    try {
      const job = new Worker(new URL('./data/import.worker.ts', import.meta.url), { type: 'module' });
      worker.current = job;
      timer.current = window.setTimeout(() => {
        cancel();
        setError('This export took too long to read. Try an Instagram export for a shorter date range.');
      }, importTimeout);
      job.onmessage = ({ data }: MessageEvent<ImportMessage>) => {
        if (job !== worker.current) return;
        if (data.type === 'progress') {
          setProgress(data.progress);
          return;
        }
        cancel();
        if (data.type === 'complete') {
          if (remember) {
            const stored = saveRecap(data.recap);
            if (stored) setSaved(stored);
            else setStorageNotice('This browser couldn’t save the new recap. You can still view it in this tab.');
          }
          setStory({ recap: data.recap, demo: false });
        } else {
          setError(data.message);
        }
      };
      job.onerror = () => {
        if (job !== worker.current) return;
        cancel();
        setError('The browser couldn’t read this archive. Try opening the original Instagram ZIP again.');
      };
      job.postMessage(file);
    } catch {
      cancel();
      setError('Local ZIP processing couldn’t start. Try opening this page in a current browser.');
    }
  }

  function onDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    if (progress) return;
    if (event.dataTransfer.files.length > 1) {
      setError('Choose one Instagram ZIP at a time.');
      return;
    }
    openFile(event.dataTransfer.files[0]);
  }

  function forgetRecap() {
    if (!window.confirm('Delete the recap saved in this browser? You’ll need your Instagram ZIP to reopen it.')) return;
    if (removeSavedRecap()) {
      setSaved(undefined);
      setStorageNotice('Saved recap deleted.');
      requestAnimationFrame(() => uploadButton.current?.focus());
    } else {
      setStorageNotice('The saved recap couldn’t be deleted here. You can remove it by clearing this site’s browser data.');
    }
  }

  return (
    <div className={`app ${story ? 'in-story' : ''}`}>
      <SiteHeader>
        <button className="text-button guide-button" onClick={() => guide.current?.showModal()} type="button">Export guide</button>
      </SiteHeader>
      {story && storageNotice && <p className="storage-notice story-notice" role="status">{storageNotice}</p>}
      {story ? (
        <Story recap={story.recap} demo={story.demo} onExit={() => {
          const restoreFocus = story.restored ? resumeButton : uploadButton;
          setStory(undefined);
          requestAnimationFrame(() => restoreFocus.current?.focus());
        }} />
      ) : (
        <main className="landing">
          <div className="landing-copy">
            <h1>Your year on<br className="landing-break" /> Instagram.</h1>
            <p className="intro">See the videos you watched, the likes you left, and what you reposted in an interactive recap of your Instagram activity.</p>
            {saved && <section className="saved-recap" aria-labelledby="saved-title">
              <h2 id="saved-title">Your saved recap</h2>
              <div className="saved-actions">
                <button ref={resumeButton} className="button button-primary" type="button" disabled={Boolean(progress)} onClick={() => {
                  setStorageNotice('');
                  setStory({ recap: saved, demo: false, restored: true });
                }}>Reopen recap</button>
                <button className="text-button" type="button" disabled={Boolean(progress)} onClick={forgetRecap}>Delete saved recap</button>
              </div>
            </section>}
            <section
              className={`upload-box ${dragging ? 'is-dragging' : ''}`}
              aria-label="Open your Instagram export"
              onDragEnter={(event) => {
                if (!event.dataTransfer.types.includes('Files')) return;
                event.preventDefault();
                dragDepth.current++;
                if (!progress) setDragging(true);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = progress ? 'none' : 'copy';
              }}
              onDragLeave={() => {
                dragDepth.current = Math.max(0, dragDepth.current - 1);
                if (dragDepth.current === 0) setDragging(false);
              }}
              onDrop={onDrop}
            >
              <input ref={fileInput} hidden type="file" accept=".zip,application/zip" onChange={(event) => {
                openFile(event.currentTarget.files?.[0]);
                event.currentTarget.value = '';
              }} />
              <div className="upload-info">
                <FileArchive size={23} aria-hidden="true" />
                <div>
                  <strong>{progress ? 'Building your recap' : 'Instagram export'}</strong>
                  <span>{progress ? progress.label : 'Drop your ZIP here. Choose HTML when requesting the export.'}</span>
                </div>
              </div>
              {progress ? <>
                <progress value={progress.fraction} max={1} aria-label="ZIP processing progress" />
                <div className="progress-line"><span>{Math.floor(progress.fraction * 100)}%</span><button className="text-button" type="button" onClick={cancel}>Cancel</button></div>
              </> : (
                <>
                  <label className="remember-option">
                    <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                    <span>Remember this recap in this browser</span>
                  </label>
                  <button ref={uploadButton} className={`button ${saved ? 'button-secondary' : 'button-primary'} upload-button`} type="button" onClick={() => fileInput.current?.click()}>{saved ? 'Choose another ZIP' : 'Choose ZIP file'}</button>
                </>
              )}
              {error && <p className="upload-error" role="alert">{error}</p>}
            </section>
            <p className="private-note"><LockKeyhole size={15} aria-hidden="true" /> Your ZIP stays on this device.</p>
            {storageNotice && <p className="storage-notice" role="status">{storageNotice}</p>}
          </div>
          <RecapPreview recap={sampleRecap} disabled={Boolean(progress)} onOpen={() => {
            setError('');
            setStory({ recap: sampleRecap, demo: true });
          }} />
        </main>
      )}
      <SiteFooter />
      <dialog ref={guide} className="guide-dialog" aria-labelledby="guide-title" onClick={(event) => {
        if (event.target === guide.current) guide.current?.close();
      }}>
        <div className="dialog-body">
          <form method="dialog"><button className="icon-button" type="submit" aria-label="Close instructions"><X size={20} /></button></form>
          <h2 id="guide-title">Get your Instagram ZIP</h2>
          <ol>
            <li>In Instagram, go to <strong>Accounts Center → Your information and permissions</strong>.</li>
            <li>Choose <strong>Export your information</strong> (sometimes called <strong>Download your information</strong>) and select your Instagram profile.</li>
            <li>
              Choose <strong>Export to device</strong> and include all available information for the fullest recap. Use these settings:
              <dl className="export-settings">
                <div><dt>Date range</dt><dd>Custom: January 1 of this year through today</dd></div>
                <div><dt>Media quality</dt><dd>Medium</dd></div>
                <div><dt>Format</dt><dd>HTML</dd></div>
              </dl>
              If you already requested a JSON export, request a new copy in HTML. Afterscroll can only read HTML exports.
            </li>
            <li>Start the export. When Instagram says it’s ready, download the ZIP and choose it here without unzipping it.</li>
          </ol>
          <a className="text-button external-link" href="https://accountscenter.instagram.com/info_and_permissions/" target="_blank" rel="noreferrer">Open Accounts Center <ArrowUpRight size={16} /></a>
        </div>
      </dialog>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
