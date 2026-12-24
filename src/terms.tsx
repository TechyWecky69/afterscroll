import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import './styles.css';
import { SiteFooter, SiteHeader } from './SiteChrome';

function Terms() {
  return (
    <div className="app">
      <SiteHeader><a className="text-button" href="./">Back to recap</a></SiteHeader>
      <main className="terms-page">
        <h1>Terms and conditions</h1>
        <section>
          <h2>Using Afterscroll</h2>
          <p>Afterscroll turns an Instagram export into a personal recap. Only open exports you have permission to use. The site is independent of Instagram and Meta. The recap is for personal use and may be incomplete or inaccurate if the export omits records or its format changes.</p>
        </section>
        <section>
          <h2>What stays in your browser</h2>
          <p>Your browser reads the ZIP locally. Afterscroll does not upload it or send your activity to a server. With “Remember this recap” selected, this browser saves one recap using local storage: counts, date ranges, activity charts, and section availability. It does not save the ZIP, raw activity records, or account names. Account rankings are available only during the current import session.</p>
          <p>The saved recap remains until you replace it, choose “Delete saved recap,” or clear this site’s browser data. It does not sync across browsers or devices. Other people using the same browser profile can reopen it. Uncheck “Remember this recap” before importing if you don’t want to save the new recap.</p>
          <p>If you switch between light and dark mode, your browser also remembers that preference separately from the recap.</p>
        </section>
        <section>
          <h2>Sharing and support</h2>
          <p>Downloading a recap creates a PNG on your device. You decide where to share it. Support through Ko-fi is optional; if you visit Ko-fi, its terms and privacy policy apply there.</p>
        </section>
        <section>
          <h2>How it was built</h2>
          <p>AI-assisted tools helped build Afterscroll. The site calculates your recap in your browser without sending it to an AI service.</p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Terms />);
