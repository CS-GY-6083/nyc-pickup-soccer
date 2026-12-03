// The state of a game's field booking as a coloured pill, in words:
// "Booking pending", "Booking approved", "Booking rejected", "Booking withdrawn".
//   <BookingPill status={game.booking_status} />
import { cn } from '@/lib/utils.js';

const BOOKING = {
  pending: { label: 'Booking pending', className: 'bg-warning-soft text-warning' },
  approved: { label: 'Booking approved', className: 'bg-primary-soft text-accent-ink' },
  rejected: { label: 'Booking rejected', className: 'bg-destructive-soft text-destructive' },
  cancelled: { label: 'Booking withdrawn', className: 'bg-surface-2 text-muted-foreground dark:bg-surface-3' },
};

export default function BookingPill({ status, className }) {
  const b = BOOKING[status] ?? { label: status, className: 'bg-surface-2' };
  return <span className={cn('inline-flex h-7 w-fit items-center rounded-full px-3 text-[13px] font-semibold whitespace-nowrap', b.className, className)}>{b.label}</span>;
}
