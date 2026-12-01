import { useEffect, useState } from 'react';
import ErrorAlert from '../../components/ErrorAlert';
import api from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';

interface Booking {
  _id: string;
  customerId?: { name: string; phone: string } | null;
  serviceId?: { name: string } | null;
  assignedPartnerId?: { businessName: string; ownerName: string } | null;
  addressSnapshot: { city: string; pincode: string };
  bookingType: string;
  scheduledAt?: string;
  status: string;
  price?: { finalAmount?: number; baseAmount: number; currency: string };
  createdAt: string;
}

const statuses = [
  'pending',
  'searching_partner',
  'partner_assigned',
  'accepted',
  'on_the_way',
  'arrived',
  'in_progress',
  'completed',
  'cancelled',
  'no_partner_found',
];

const statusColors: Record<string, string> = {
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
  no_partner_found: 'bg-red-100 text-red-700',
  in_progress: 'bg-blue-100 text-blue-700',
  accepted: 'bg-indigo-100 text-indigo-700',
  pending: 'bg-amber-100 text-amber-800',
};

export default function BookingList() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('');
  const [bookingType, setBookingType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchBookings = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/admin/bookings', {
          params: {
            page,
            limit: 20,
            status: status || undefined,
            bookingType: bookingType || undefined,
          },
        });
        setBookings(res.data.data);
        setTotal(res.data.total);
        setTotalPages(res.data.totalPages || 1);
      } catch (requestError) {
        setError(getErrorMessage(requestError, 'Unable to load bookings.'));
      } finally {
        setLoading(false);
      }
    };

    void fetchBookings();
  }, [page, status, bookingType]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Bookings</h1>
        <p className="mt-1 text-sm text-gray-500">{total} total bookings</p>
      </div>

      <ErrorAlert message={error} />

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex gap-3 border-b border-gray-200 p-4">
          <select
            value={status}
            onChange={(event) => { setPage(1); setStatus(event.target.value); }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All statuses</option>
            {statuses.map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}
          </select>
          <select
            value={bookingType}
            onChange={(event) => { setPage(1); setBookingType(event.target.value); }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All types</option>
            <option value="instant">Instant</option>
            <option value="scheduled">Scheduled</option>
          </select>
        </div>

        {loading ? (
          <div className="p-10 text-center text-gray-400">Loading...</div>
        ) : bookings.length === 0 ? (
          <div className="p-10 text-center text-gray-400">No bookings found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Service</th>
                  <th className="px-4 py-3 font-medium">Type / Time</th>
                  <th className="px-4 py-3 font-medium">Partner</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking._id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{booking.customerId?.name ?? 'Deleted customer'}</div>
                      <div className="text-xs text-gray-400">{booking.customerId?.phone ?? booking.addressSnapshot.pincode}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{booking.serviceId?.name ?? 'Deleted service'}</td>
                    <td className="px-4 py-3 text-gray-600">
                      <div className="capitalize">{booking.bookingType}</div>
                      <div className="text-xs text-gray-400">
                        {new Date(booking.scheduledAt ?? booking.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{booking.assignedPartnerId?.businessName ?? '—'}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      ₹{booking.price?.finalAmount ?? booking.price?.baseAmount ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[booking.status] ?? 'bg-gray-100 text-gray-700'}`}>
                        {booking.status.replaceAll('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-200 p-4">
            <span className="text-sm text-gray-500">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40">Previous</button>
              <button disabled={page === totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
