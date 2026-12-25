import { Check, Clock, TriangleAlert } from 'lucide-react';
import { plural } from '../lib/format';

export default function LoanStatus({ loan }) {
    if (loan.status === 'returned') return <span className="status"><Check size={15} />Returned</span>;
    if (loan.status === 'overdue') {
        return <span className="status late"><TriangleAlert size={15} />{plural(loan.daysOverdue, 'day')} late</span>;
    }
    return <span className="status open"><Clock size={15} />On loan</span>;
}
