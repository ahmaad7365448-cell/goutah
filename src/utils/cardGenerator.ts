import type { MartyrRecord } from '../types';
import { formatMartyrDateOrYear, getInitialMonogram } from './format';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapArabicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function downloadMartyrCardPng(martyr: MartyrRecord): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if font loading check fails
    }
  }

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذّر إنشاء لوحة الرسم.');
  }

  // Deep museum charcoal gradient backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#0A0A0C');
  bgGrad.addColorStop(0.55, '#131316');
  bgGrad.addColorStop(1, '#08080A');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle radial sandy-bronze ambient glow behind portrait
  const glow = ctx.createRadialGradient(W / 2, 470, 40, W / 2, 470, 420);
  glow.addColorStop(0, 'rgba(197, 164, 126, 0.12)');
  glow.addColorStop(1, 'rgba(10, 10, 12, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Double bronze archival frame
  ctx.strokeStyle = 'rgba(197, 164, 126, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  ctx.strokeRect(56, 56, W - 112, H - 112);

  // Top Platform Branding Header
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';

  ctx.fillStyle = '#F4F4F6';
  ctx.font = 'bold 34px "Amiri", "Cairo", serif';
  ctx.fillText('سِجلّ الغوطة الشرقية', W / 2, 128);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 22px "Cairo", sans-serif';
  ctx.fillText(`سِجلّ شهداء ${martyr.cityName}`, W / 2, 170);

  // Thin bronze separator line under header
  ctx.strokeStyle = 'rgba(197, 164, 126, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 140, 198);
  ctx.lineTo(W / 2 + 140, 198);
  ctx.stroke();

  // Portrait Box
  const boxW = 390;
  const boxH = 490;
  const boxX = (W - boxW) / 2;
  const boxY = 238;

  ctx.fillStyle = '#0A0A0C';
  ctx.fillRect(boxX, boxY, boxW, boxH);

  const img = martyr.photoUrl ? await loadImage(martyr.photoUrl) : null;
  if (img) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(boxX, boxY, boxW, boxH);
    ctx.clip();

    const imgRatio = img.width / img.height;
    const boxRatio = boxW / boxH;
    let drawW = boxW;
    let drawH = boxH;
    let drawX = boxX;
    let drawY = boxY;

    if (imgRatio > boxRatio) {
      drawH = boxH;
      drawW = boxH * imgRatio;
      drawX = boxX - (drawW - boxW) / 2;
    } else {
      drawW = boxW;
      drawH = boxW / imgRatio;
      drawY = boxY; // Keep top aligned (object-top) for portraits
    }

    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    const scrim = ctx.createLinearGradient(0, boxY + boxH - 130, 0, boxY + boxH);
    scrim.addColorStop(0, 'rgba(10, 10, 12, 0)');
    scrim.addColorStop(1, 'rgba(10, 10, 12, 0.72)');
    ctx.fillStyle = scrim;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.restore();
  } else {
    // Calligraphic archival crest fallback
    const cx = W / 2;
    const cy = boxY + boxH / 2 - 15;

    ctx.strokeStyle = 'rgba(197, 164, 126, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 105, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = 'rgba(197, 164, 126, 0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy, 88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#C5A47E';
    ctx.font = 'bold 92px "Amiri", serif';
    ctx.fillText(getInitialMonogram(martyr.fullName), cx, cy + 30);

    ctx.fillStyle = '#A1A1AA';
    ctx.font = '500 24px "Cairo", sans-serif';
    ctx.fillText(martyr.cityName, cx, boxY + boxH - 46);
  }

  // Portrait outer bronze hairline frame
  ctx.strokeStyle = 'rgba(197, 164, 126, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  // Martyr Identity Typography
  let cursorY = boxY + boxH + 74;

  // Kunya & Verified tag
  ctx.fillStyle = '#C5A47E';
  ctx.font = '600 26px "Cairo", sans-serif';
  const kunyaLine = martyr.verified ? `${martyr.kunya}  ·  موثّق` : martyr.kunya;
  ctx.fillText(kunyaLine, W / 2, cursorY);

  cursorY += 66;
  ctx.fillStyle = '#F4F4F6';
  ctx.font = 'bold 54px "Amiri", "Cairo", serif';
  const nameLines = wrapArabicText(ctx, martyr.fullName, W - 180);
  for (const line of nameLines.slice(0, 2)) {
    ctx.fillText(line, W / 2, cursorY);
    cursorY += 64;
  }

  // Profession
  ctx.fillStyle = '#D4D4D8';
  ctx.font = '500 28px "Cairo", sans-serif';
  const profLines = wrapArabicText(ctx, martyr.profession, W - 200);
  for (const line of profLines.slice(0, 2)) {
    ctx.fillText(line, W / 2, cursorY);
    cursorY += 40;
  }

  // Date & City pill-free line
  cursorY += 22;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(220, cursorY);
  ctx.lineTo(W - 220, cursorY);
  ctx.stroke();

  cursorY += 54;
  ctx.fillStyle = '#F4F4F6';
  ctx.font = '600 28px "Cairo", sans-serif';
  const formattedDate = formatMartyrDateOrYear(
    martyr.martyrdomDate,
    martyr.martyrdomYear
  );
  ctx.fillText(`${martyr.cityName}  ·  استُشهد في ${formattedDate}`, W / 2, cursorY);

  // Memorial Prayer Line
  cursorY += 52;
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '400 24px "Amiri", "Cairo", serif';
  ctx.fillText('رحمه الله وتقبّله في عليّين · لا تنسوه من صالح الدعاء والفاتحة', W / 2, cursorY);

  // Bottom Footer Emblem
  ctx.fillStyle = 'rgba(197, 164, 126, 0.9)';
  ctx.font = '600 20px "Cairo", sans-serif';
  ctx.fillText('سِجلّ الغوطة · توثيق إنساني وتاريخي', W / 2, H - 88);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!blob) {
    throw new Error('تعذّر تصدير بطاقة الشهيد.');
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = martyr.fullName.replace(/[\\/:*?"<>|]/g, '-');
  link.href = url;
  link.download = `بطاقة-الشهيد-${safeName}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
