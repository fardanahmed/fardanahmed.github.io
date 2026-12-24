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
