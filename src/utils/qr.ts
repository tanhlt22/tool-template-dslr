import QRCode from 'qrcode';
import { FrameElement } from '../types/canvas';

/** Link mẫu các bản cũ tự gán khi thêm QR; người dùng chưa từng điền nên coi như để trống. */
const LEGACY_DEFAULT_LINKS = new Set([
  'https://picadesign.vn',
  'https://picadesign.vn/gallery',
  'https://lumibooth.com',
  'https://lumibooth.com/gallery',
  'https://haivustudio.com'
]);

const SAMPLE_CONTENT = 'QR tu dong theo phien chup';
const QR_PIXELS = 600;
const QUIET_ZONE = 2;

/** Link cố định người dùng đã điền, hoặc '' nếu QR do phần mềm chụp tự sinh theo từng phiên. */
export function getQrLink(element: Pick<FrameElement, 'content'>): string {
  const link = (element.content || '').trim();
  return LEGACY_DEFAULT_LINKS.has(link) ? '' : link;
}

/** Vẽ mã QR ngay trên máy (không gọi dịch vụ ngoài). QR tự động hiện màu xám để phân biệt. */
export function createQrCanvas(link: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = QR_PIXELS;
  canvas.height = QR_PIXELS;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, QR_PIXELS, QR_PIXELS);

  let modules: { size: number; data: Uint8Array | Uint8ClampedArray | number[] };
  try {
    modules = QRCode.create(link || SAMPLE_CONTENT, { errorCorrectionLevel: 'M' }).modules as typeof modules;
  } catch {
    // Link quá dài so với sức chứa của mã QR
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Link quá dài', QR_PIXELS / 2, QR_PIXELS / 2);
    return canvas;
  }

  const total = modules.size + QUIET_ZONE * 2;
  const edge = (cell: number) => Math.round((cell * QR_PIXELS) / total);
  ctx.fillStyle = link ? '#000000' : '#94a3b8';
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (!modules.data[row * modules.size + col]) continue;
      const x = edge(col + QUIET_ZONE);
      const y = edge(row + QUIET_ZONE);
      ctx.fillRect(x, y, edge(col + QUIET_ZONE + 1) - x, edge(row + QUIET_ZONE + 1) - y);
    }
  }
  return canvas;
}
