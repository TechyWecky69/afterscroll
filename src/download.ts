interface CardStat {
  label: string;
  value: string;
  detail?: string;
}

export async function downloadCard(year: number, stats: CardStat[], demo: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1500;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const palette = getComputedStyle(document.documentElement);
  const blue = palette.getPropertyValue('--feature-blue').trim();
  const sheet = palette.getPropertyValue('--feature-white').trim();
  const lime = palette.getPropertyValue('--lime').trim();
  ctx.fillStyle = blue;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = sheet;
  ctx.font = '800 34px "Manrope Variable", sans-serif';
  ctx.fillText(demo ? 'Afterscroll / Sample data' : 'Afterscroll / Instagram recap', 90, 128);
  ctx.fillStyle = lime;
  ctx.font = '700 190px "Space Grotesk Variable", sans-serif';
  ctx.fillText(String(year), 80, 330);
  ctx.fillStyle = sheet;
  ctx.font = '850 118px "Manrope Variable", sans-serif';
  ctx.fillText('Wrapped', 80, 455);

  stats.forEach(({ label, value, detail }, index) => {
    const y = 565 + index * 168;
    ctx.strokeStyle = `${sheet}80`;
    ctx.beginPath();
    ctx.moveTo(90, y);
    ctx.lineTo(990, y);
    ctx.stroke();
    ctx.font = '800 32px "Manrope Variable", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, 90, y + 65);
    ctx.font = 'bold 44px "Space Grotesk Variable", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, 990, y + 65, 560);
    if (detail) {
      ctx.font = '26px "Space Grotesk Variable", sans-serif';
      ctx.fillText(detail, 990, y + 109);
    }
  });
  ctx.textAlign = 'left';
  ctx.font = '700 25px "Manrope Variable", sans-serif';
  ctx.fillText('Based on available Instagram export data', 90, 1395);

  const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!image) return false;
  const url = URL.createObjectURL(image);
  const link = document.createElement('a');
  link.href = url;
  link.download = `afterscroll${demo ? '-demo' : ''}-${year}.png`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return true;
}
