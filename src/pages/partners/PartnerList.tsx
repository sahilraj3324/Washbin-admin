import { useEffect, useState, type FormEvent } from 'react';
import ErrorAlert from '../../components/ErrorAlert';
import api from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';

interface Partner {
  _id: string;
  businessName: string;
  ownerName: string;
  phone: string;
  email?: string;
  status: 'active' | 'inactive' | 'suspended';
  verificationStatus: 'pending' | 'submitted' | 'verified' | 'rejected';
  rating: number;
  createdAt: string;
}

const verificationColors: Record<string, string> = {
  pending: 'bg-gray-100 text-gray-700',
  submitted: 'bg-amber-100 text-amber-800',
  verified: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
};

export default function PartnerList() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPartners = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/admin/partners', {
          params: {
            page,
            limit: 20,
            search: search || undefined,
            status: status || undefined,
            verificationStatus: verificationStatus || undefined,
          },
        });
        setPartners(res.data.data);
        setTotal(res.data.total);
        setTotalPages(res.data.totalPages || 1);
      } catch (requestError) {
        setError(getErrorMessage(requestError, 'Unable to load partners.'));
      } finally {
        setLoading(false);
      }
    };

    void fetchPartners();
  }, [page, search, status, verificationStatus]);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const replacePartner = (partner: Partner) => {
    setPartners((current) =>
      current.map((row) => (row._id === partner._id ? partner : row)),
    );
  };

  const updateStatus = async (partner: Partner, nextStatus: Partner['status']) => {
    setUpdatingId(partner._id);
    setError('');
    try {
      const res = await api.patch(`/admin/partners/${partner._id}/status`, {
        status: nextStatus,
      });
      replacePartner(res.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to update the partner.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const approve = async (partner: Partner) => {
    if (!window.confirm(`Approve ${partner.businessName}?`)) return;
    setUpdatingId(partner._id);
    setError('');
    try {
      const res = await api.post(`/admin/partners/${partner._id}/approve`);
      replacePartner(res.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to approve the partner.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const reject = async (partner: Partner) => {
    const reason = window.prompt(`Why is ${partner.businessName} being rejected?`);
    if (!reason?.trim()) return;
    setUpdatingId(partner._id);
    setError('');
    try {
      const res = await api.post(`/admin/partners/${partner._id}/reject`, {
        reason: reason.trim(),
      });
      replacePartner(res.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to reject the partner.'));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Partners</h1>
        <p className="mt-1 text-sm text-gray-500">{total} total partners</p>
      </div>

      <ErrorAlert message={error} />

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-gray-200 p-4 lg:flex-row">
          <form onSubmit={submitSearch} className="flex flex-1 gap-2">
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search business, owner, phone or email..."
              className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button className="rounded-lg bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-800">
              Search
            </button>
          </form>
          <select
            value={verificationStatus}
            onChange={(event) => {
              setPage(1);
              setVerificationStatus(event.target.value);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All verification</option>
            <option value="pending">Pending</option>
            <option value="submitted">Submitted</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
          <select
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All account status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        {loading ? (
          <div className="p-10 text-center text-gray-400">Loading...</div>
        ) : partners.length === 0 ? (
          <div className="p-10 text-center text-gray-400">No partners found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="px-4 py-3 font-medium">Business</th>
                  <th className="px-4 py-3 font-medium">Contact</th>
                  <th className="px-4 py-3 font-medium">Verification</th>
                  <th className="px-4 py-3 font-medium">Account</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {partners.map((partner) => {
                  const updating = updatingId === partner._id;
                  return (
                    <tr key={partner._id} className="border-b border-gray-100 align-top hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{partner.businessName}</div>
                        <div className="text-xs text-gray-500">{partner.ownerName}</div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        <div>{partner.phone}</div>
                        <div className="text-xs text-gray-400">{partner.email ?? '—'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${verificationColors[partner.verificationStatus]}`}>
                          {partner.verificationStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{partner.status}</td>
                      <td className="px-4 py-3 text-gray-500">
                        {new Date(partner.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex min-w-52 flex-wrap gap-2">
                          {partner.verificationStatus !== 'verified' && (
                            <button disabled={updating} onClick={() => approve(partner)} className="text-xs font-medium text-green-700 disabled:opacity-40">
                              Approve
                            </button>
                          )}
                          {partner.verificationStatus !== 'rejected' && (
                            <button disabled={updating} onClick={() => reject(partner)} className="text-xs font-medium text-red-600 disabled:opacity-40">
                              Reject
                            </button>
                          )}
                          {partner.status === 'suspended' ? (
                            <button disabled={updating} onClick={() => updateStatus(partner, 'active')} className="text-xs font-medium text-blue-700 disabled:opacity-40">
                              Reactivate
                            </button>
                          ) : (
                            <button disabled={updating} onClick={() => updateStatus(partner, 'suspended')} className="text-xs font-medium text-gray-600 disabled:opacity-40">
                              Suspend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
