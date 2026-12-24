import { ActivityChart } from './ActivityChart';
import type { Recap } from './data/model';

const number = new Intl.NumberFormat();

export function RecapPreview({ recap, onOpen, disabled }: { recap: Recap; onOpen: () => void; disabled: boolean }) {
  const year = Math.max(...Object.keys(recap.years).map(Number));
  const { totals, activityMonths } = recap.years[year];
  const likes = (totals.postLikes?.count ?? 0) + (totals.commentLikes?.count ?? 0) + (totals.storyLikes?.count ?? 0);

  return (
    <figure className="recap-preview">
      <figcaption><span>Inside your recap</span><span>Sample data</span></figcaption>
      <div className="preview-spread">
        <div className="preview-frame preview-likes">
          <span className="preview-label">Likes</span>
          <strong>{number.format(likes)}</strong>
          <span className="preview-detail">Across posts, comments, and stories</span>
        </div>
        <div className="preview-frame preview-activity">
          <span className="preview-label">Activity by month</span>
          <p>When you<br />showed up.</p>
          <ActivityChart values={activityMonths} compact />
          <div className="preview-months"><span>Jan</span><span>Dec</span></div>
        </div>
      </div>
      <button className="text-button preview-link" type="button" onClick={onOpen} disabled={disabled}>Explore the demo<span aria-hidden="true">↗</span></button>
    </figure>
  );
}
