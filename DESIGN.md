# Afterscroll design

Afterscroll turns a local Instagram export into a short sequence of personal data portraits. The landing page shows sample stats printed as adjacent story frames; the recap opens those frames into a single reading surface. The step-shaped mark echoes moving from one frame to the next.

## Color and type

| Role | Token | Value |
| --- | --- | --- |
| Page | `--ground` | `#f2f3ef` |
| Neutral surface | `--sheet` | `#ffffff` |
| Main text and cover | `--ink` | `#171c1b` |
| Secondary text | `--muted` | `#505953` |
| Rules and control boundaries | `--rule`, `--frame` | `#bfc6bf`, `#717b74` |
| Primary action, selection, and feature frame | `--blue` | `#233dcc` |
| Highlight figure and charts on dark surfaces | `--lime` | `#ddf579` |
| Inline errors | `--danger` | `#a0212c` |

Manrope Variable is used for copy, controls, and headings. Space Grotesk Variable is reserved for big figures, dates, and chapter numbers. Both are bundled. Use sentence case, clear units, and visible coverage dates where the export varies by metric.

Dark mode swaps the page ground to `#111715`, neutral surfaces to `#1d2521`, main text to `#f1f5ee`, secondary text to `#b6c2bb`, and the action accent to `#a7b6ff`. The header toggle is shared by the recap and Terms pages. It follows the system until changed and then remembers the choice in the browser. The cobalt, lime, and near-black feature frames and the exported share card retain their own palette in both modes.

## Layout and components

- `src/main.tsx` keeps the upload adjacent to the labeled sample recap on desktop and ahead of it on narrow screens. The upload uses an explicit drop boundary. Buttons and the guide use the shared `5px` control radius.
- `src/RecapPreview.tsx` uses synthetic demo data and shares `src/ActivityChart.tsx` with the story. The bars show recorded activity rather than filler illustrations. The captions and legend clarify what the bars count.
- `src/Story.tsx` pairs a chapter list with a flat story frame on desktop. Narrow screens replace the list with labeled-for-assistive-technology tap segments. Color is expressive; text and navigation identify the chapter and provide context. Chart bars grow from the baseline, but figures are displayed at their final values immediately. Reduced-motion preferences disable the effects.
- At the smallest viewport widths, the masthead and story controls can wrap, the sample figures size to their own frame, and the activity chart shows quarterly labels while keeping all twelve bars and their accessible descriptions.
- `src/download.ts` uses the same blue, white, lime, and typography for the downloadable summary. It preserves metric date ranges and excludes account names.

Shared tokens, interaction states, chart geometry, and responsive rules are in `src/styles.css`. Keep local import, keyboard and touch navigation, the demo label, and the distinction between missing data and recorded totals intact.
