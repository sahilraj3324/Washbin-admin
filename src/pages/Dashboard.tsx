import { useEffect, useState } from 'react';
import ErrorAlert from '../components/ErrorAlert';
import { useAuth } from '../hooks/useAuth';
import api from '../lib/api';
import { getErrorMessage } from '../lib/errors';

interface RecentBooking {
  _id: string;
  customerId?: { name: string } | null;
  serviceId?: { name: string } | null;
  status: string;
  createdAt: string;
}

interface DashboardData {
  counts: {
    customers: number;
    partners: number;
    bookings: number;
    categories: number;
    services: number;
    bookingsToday: number;
    activeBookings: number;
    completedBookings: number;
  };
  totalRevenue: number;
  bookingsByStatus: Record<string, number>;
  recentBookings: RecentBooking[];
}

export default function Dashboard() {
  const { admin } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((response) => setData(response.data))
      .catch((requestError: unknown) =>
        setError(getErrorMessage(requestError, 'Unable to load the dashboard.')),
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-gray-400">Loading dashboard...</div>;
  }

  const cards = data
    ? [
        { label: 'Customers', value: data.counts.customers, detail: 'registered', color: 'bg-blue-50 text-blue-700' },
        { label: 'Partners', value: data.counts.partners, detail: 'registered', color: 'bg-green-50 text-green-700' },
        { label: 'Bookings', value: data.counts.bookings, detail: `${data.counts.bookingsToday} today`, color: 'bg-amber-50 text-amber-700' },
        { label: 'Revenue', value: `₹${data.totalRevenue.toLocaleString('en-IN')}`, detail: `${data.counts.completedBookings} completed`, color: 'bg-purple-50 text-purple-700' },
      ]
    : [];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <p className="mt-1 text-gray-500">Welcome back, {admin?.name}</p>
      <div className="mt-6"><ErrorAlert message={error} /></div>

      {data && (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
              <div key={card.label} className="rounded-xl border border-gray-200 bg-white p-6">
                <p className="text-sm text-gray-500">{card.label}</p>
                <p className={`mt-2 inline-block rounded-lg px-3 py-1 text-3xl font-bold ${card.color}`}>{card.value}</p>
                <p className="mt-2 text-xs text-gray-400">{card.detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <section className="rounded-xl border border-gray-200 bg-white p-6">
              <h2 className="font-semibold text-gray-900">Operations</h2>
              <dl className="mt-4 space-y-3 text-sm">
                {[
                  ['Active bookings', data.counts.activeBookings],
                  ['Categories', data.counts.categories],
                  ['Services', data.counts.services],
                  ['No partner found', data.bookingsByStatus.no_partner_found ?? 0],
                ].map(([label, value]) => (
                  <div key={String(label)} className="flex justify-between border-b border-gray-100 pb-2">
                    <dt className="text-gray-500">{label}</dt>
                    <dd className="font-semibold text-gray-900">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="rounded-xl border border-gray-200 bg-white xl:col-span-2">
              <div className="border-b border-gray-200 px-6 py-4"><h2 className="font-semibold text-gray-900">Recent bookings</h2></div>
              {data.recentBookings.length === 0 ? (
                <div className="p-8 text-center text-sm text-gray-400">No bookings yet</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b text-left text-gray-500"><th className="px-4 py-3 font-medium">Customer</th><th className="px-4 py-3 font-medium">Service</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Created</th></tr></thead>
                    <tbody>
                      {data.recentBookings.map((booking) => (
                        <tr key={booking._id} className="border-b border-gray-100">
                          <td className="px-4 py-3 font-medium text-gray-900">{booking.customerId?.name ?? 'Deleted customer'}</td>
                          <td className="px-4 py-3 text-gray-600">{booking.serviceId?.name ?? 'Deleted service'}</td>
                          <td className="px-4 py-3 text-gray-600">{booking.status.replaceAll('_', ' ')}</td>
                          <td className="px-4 py-3 text-gray-500">{new Date(booking.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
