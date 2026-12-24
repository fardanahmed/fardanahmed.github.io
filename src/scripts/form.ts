// The leave form: the same rules as Spent Once (src/requests/requests.service.ts in that repository).
export type Status = 'approved' | 'rejected' | 'unclear';
export interface Request { name: string; days: number; online: boolean; balance: number }
export interface Result { status: Status; text: string; balance: number }

export function decide(r: Request): Result {
  const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
  if (!r.online)
    return { status: 'unclear', balance: r.balance, text: `Not clear yet. The HR system did not answer, so nobody knows if it took your ${days(r.days)}. Switch it on and it gets asked again.` };
  if (r.balance < r.days)
    return { status: 'rejected', balance: r.balance, text: `Rejected. You asked for ${days(r.days)} and the HR system says you have ${r.balance}.` };
  const balance = r.balance - r.days;
  return { status: 'approved', balance, text: `Approved. The HR system took ${days(r.days)} and you have ${balance} left.` };
}

export const stampText: Record<Status, string> = { approved: 'APPROVED', rejected: 'REJECTED', unclear: 'NOT CLEAR YET' };
export const stampColor: Record<Status, string> = { approved: '#0a6b43', rejected: '#b5122b', unclear: '#8a5200' };
export const W = 1000;
export const H = 1300;
const INK = '#232d86';
const sans = (size: number, weight = 600) => `${weight} ${size}px "Archivo Variable", Arial, sans-serif`;

export function drawForm(c: CanvasRenderingContext2D, color: string, copy: string, r: Request) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = color;
  c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(22,29,92,.28)';
  for (let x = 40; x < W; x += 46) { c.beginPath(); c.arc(x, 38, 9, 0, 7); c.fill(); }
  c.fillStyle = INK;
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.textBaseline = 'alphabetic';
  c.fontStretch = 'condensed';
  c.font = sans(112, 800);
  c.fillText('Leave request', 70, 180);
  c.fontStretch = 'normal';
  const box = (x: number, y: number, w: number, h: number, label: string) => {
    c.strokeRect(x, y, w, h);
    c.font = sans(29);
    c.fillStyle = INK;
    c.fillText(label, x + 22, y + 44);
  };
  box(70, 235, 860, 190, 'Name');
  box(70, 425, 430, 190, 'Days asked for');
  box(500, 425, 430, 190, 'Days left in the HR system');
  box(70, 615, 860, 150, 'HR system');
  box(70, 765, 860, 350, 'Decision');
  const hand = (t: string, x: number, y: number, size: number, max: number) => {
    c.font = `${size}px "Reenie Beanie", "Segoe Print", cursive`;
    c.fillStyle = '#11174d';
    c.fillText(t, x, y, max);
  };
  hand(r.name || 'your name here', 110, 392, 150, 780);
  hand(String(r.days), 120, 592, 165, 330);
  hand(String(r.balance), 550, 592, 165, 330);
  hand(r.online ? 'on, answering' : 'off, no answer', 260, 738, 120, 640);
  c.font = sans(29);
  c.fillStyle = INK;
  c.fillText(copy, 70, 1190);
}

export function drawStamp(c: CanvasRenderingContext2D, status: Status, w: number, h: number) {
  const t = stampText[status];
  c.strokeStyle = c.fillStyle = stampColor[status];
  c.lineWidth = 14;
  c.strokeRect(14, 14, w - 28, h - 28);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = sans(112, 850);
  c.fillText(t, w / 2, h / 2 + 8, w - 90);
}
