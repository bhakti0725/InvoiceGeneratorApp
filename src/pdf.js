import { toCanvas } from 'html-to-image';
import { jsPDF } from 'jspdf';

const PAGE = { width: 210, height: 297, margin: 15 }; // A4, in mm
const CONTENT_WIDTH_PX = 680;

/** Finds where to cut the pages: always after a whole block, never through a row. */
export function pageBreaks(blockBottoms, totalHeight, pageHeight) {
  const breaks = [0];
  while (totalHeight - breaks.at(-1) > pageHeight) {
    const start = breaks.at(-1);
    const fits = blockBottoms.filter((bottom) => bottom > start && bottom <= start + pageHeight);
    breaks.push(fits.length ? Math.max(...fits) : start + pageHeight);
  }
  return [...breaks, totalHeight];
}

export async function downloadPdf(node, filename) {
  // Lay the invoice out at A4 width, so a phone and a laptop produce the same PDF.
  const previousWidth = node.style.width;
  node.style.width = `${CONTENT_WIDTH_PX}px`;

  try {
    const top = node.getBoundingClientRect().top;
    const height = node.scrollHeight;
    const bottoms = [...node.querySelectorAll('[data-block]')].map((block) =>
      Math.ceil(block.getBoundingClientRect().bottom - top)
    );

    const contentWidth = PAGE.width - 2 * PAGE.margin;
    const mmPerPx = contentWidth / CONTENT_WIDTH_PX;
    const pageHeight = Math.floor((PAGE.height - 2 * PAGE.margin) / mmPerPx);

    const scale = 3; // about 290 dpi, sharp when printed
    const image = await toCanvas(node, { pixelRatio: scale, backgroundColor: '#ffffff' });

    const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
    const breaks = pageBreaks(bottoms, height, pageHeight);

    breaks.slice(1).forEach((end, i) => {
      const start = breaks[i];
      const page = document.createElement('canvas');
      page.width = image.width;
      page.height = (end - start) * scale;
      const ctx = page.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, page.width, page.height);
      ctx.drawImage(image, 0, -start * scale);

      if (i > 0) pdf.addPage();
      pdf.addImage(
        page.toDataURL('image/jpeg', 0.92),
        'JPEG',
        PAGE.margin,
        PAGE.margin,
        contentWidth,
        (end - start) * mmPerPx
      );
    });

    pdf.save(filename);
  } finally {
    node.style.width = previousWidth;
  }
}
