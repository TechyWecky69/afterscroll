# Afterscroll

Your Instagram export, rewrapped as a private, interactive story. Open a ZIP in your browser, pick a year, and download a shareable recap card.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Use **Explore the demo** to see the story without selecting a file.

## Get your Instagram export

In Instagram, go to **Accounts Center → Your information and permissions → Export your information** (sometimes **Download your information**). Select your Instagram profile and choose **Export to device**. Include all available information, set the custom date range to **January 1 of this year through today**, choose **Medium** media quality, and select **HTML**. If you requested JSON, request a new copy in HTML. Select the downloaded `.zip` in Afterscroll without extracting it.

Video, post, story, and ad views are separate logs and may cover different date ranges. Video counts are recorded views, including repeated views, and do not indicate playback duration or whether a video was finished. Likes include post, comment, and story likes; comments count comments you wrote on posts and Reels. Metrics depend on which files are present in the archive. HTML exports with English labels and date formats are supported; JSON is not currently supported.

## Privacy

The app reads the selected ZIP in a browser worker. It does not upload or store the export, open media attachments, or make requests to Instagram during processing. With **Remember this recap** selected, one derived recap is saved in this browser's local storage. Saved recaps and PNG downloads exclude account names. Reopen or delete the saved recap from the homepage. Uncheck the option for session-only processing. Local exports under `data/` and ZIP files are ignored by Git; only `dist/` is published.

## Publish on GitHub Pages

Push the app to the `main` branch of a GitHub repository, then select **GitHub Actions** under **Settings → Pages → Build and deployment → Source**. Run the **Deploy to GitHub Pages** workflow from the Actions tab if the first push predates that setting.

Enable **Enforce HTTPS** in Pages settings. The build embeds a content security policy because Pages does not expose per-site custom response headers; policies such as `frame-ancestors` and `Permissions-Policy` would need a host or proxy that supports response headers. For isolation from unrelated sites, prefer a dedicated origin; local storage and the policy's `'self'` scope are origin-wide, not limited to the repository path.

Run `npm test` for the synthetic import checks and `npm run build` to produce the static site in `dist/`.
