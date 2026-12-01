import { useEffect, useState, type FormEvent } from 'react';
import ErrorAlert from '../../components/ErrorAlert';
import ServiceAreaMap from '../../components/ServiceAreaMap';
import api from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';

interface ServiceOption {
  _id: string;
  name: string;
  isActive: boolean;
}

interface OperationalArea {
  _id: string;
  name: string;
  city: string;
  centreLatitude: number;
  centreLongitude: number;
  radiusKm: number;
  serviceIds: string[];
  isActive: boolean;
}

export default function OperationalAreaList() {
  const [areas, setAreas] = useState<OperationalArea[]>([]);
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [editing, setEditing] = useState<OperationalArea | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [areasResponse, servicesResponse] = await Promise.all([
          api.get('/admin/operational-areas'),
          api.get('/admin/services'),
        ]);
        setAreas(areasResponse.data);
        setServices(servicesResponse.data);
      } catch (requestError) {
        setError(getErrorMessage(requestError, 'Unable to load service areas.'));
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [reloadKey]);

  const saved = () => {
    setEditing(null);
    setShowForm(false);
    setReloadKey((value) => value + 1);
  };

  const toggleActive = async (area: OperationalArea) => {
    setError('');
    try {
      const response = await api.patch(`/admin/operational-areas/${area._id}`, {
        isActive: !area.isActive,
      });
      setAreas((current) =>
        current.map((row) => (row._id === area._id ? response.data : row)),
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to update the service area.'));
    }
  };

  const remove = async (area: OperationalArea) => {
    if (!window.confirm(`Delete service area "${area.name}"?`)) return;
    setError('');
    try {
      await api.delete(`/admin/operational-areas/${area._id}`);
      setAreas((current) => current.filter((row) => row._id !== area._id));
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to delete the service area.'));
    }
  };

  const serviceNames = (ids: string[]) => {
    if (ids.length === 0) return 'All services';
    return ids
      .map((id) => services.find((service) => service._id === id)?.name ?? 'Unknown')
      .join(', ');
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Service Areas</h1>
          <p className="mt-1 text-sm text-gray-500">Manage where each service can be booked</p>
        </div>
        <button
          onClick={() => { setEditing(null); setShowForm(true); }}
          className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-amber-500"
        >
          + Add Area
        </button>
      </div>

      <ErrorAlert message={error} />

      {showForm && (
        <AreaForm
          area={editing}
          services={services}
          onClose={() => { setEditing(null); setShowForm(false); }}
          onSaved={saved}
        />
      )}

      <ServiceabilityTester services={services.filter((service) => service.isActive)} />

      {loading ? (
        <div className="py-12 text-center text-gray-400">Loading...</div>
      ) : areas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white py-12 text-center text-gray-400">No service areas configured</div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-gray-200 text-left text-gray-500"><th className="px-4 py-3 font-medium">Area</th><th className="px-4 py-3 font-medium">Centre</th><th className="px-4 py-3 font-medium">Radius</th><th className="px-4 py-3 font-medium">Services</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Actions</th></tr></thead>
              <tbody>
                {areas.map((area) => (
                  <tr key={area._id} className="border-b border-gray-100 align-top hover:bg-gray-50">
                    <td className="px-4 py-3"><div className="font-medium text-gray-900">{area.name}</div><div className="text-xs text-gray-500">{area.city}</div></td>
                    <td className="px-4 py-3 text-gray-600"><div>{area.centreLatitude.toFixed(5)}</div><div>{area.centreLongitude.toFixed(5)}</div></td>
                    <td className="px-4 py-3 text-gray-700">{area.radiusKm} km</td>
                    <td className="max-w-72 px-4 py-3 text-gray-600">{serviceNames(area.serviceIds)}</td>
                    <td className="px-4 py-3"><button onClick={() => toggleActive(area)} className={`rounded-full px-2 py-0.5 text-xs font-medium ${area.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{area.isActive ? 'Active' : 'Inactive'}</button></td>
                    <td className="px-4 py-3"><div className="flex gap-3"><button onClick={() => { setEditing(area); setShowForm(true); }} className="text-xs font-medium text-gray-600">Edit</button><button onClick={() => remove(area)} className="text-xs font-medium text-red-600">Delete</button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function AreaForm({ area, services, onClose, onSaved }: { area: OperationalArea | null; services: ServiceOption[]; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(area?.name ?? '');
  const [city, setCity] = useState(area?.city ?? '');
  const [latitude, setLatitude] = useState(area?.centreLatitude ?? '');
  const [longitude, setLongitude] = useState(area?.centreLongitude ?? '');
  const [radius, setRadius] = useState(String(area?.radiusKm ?? 10));
  const [serviceIds, setServiceIds] = useState<string[]>(area?.serviceIds ?? []);
  const [isActive, setIsActive] = useState(area?.isActive ?? true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const toggleService = (id: string) => {
    setServiceIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    const payload = {
      name,
      city,
      centreLatitude: Number(latitude),
      centreLongitude: Number(longitude),
      radiusKm: Number(radius),
      serviceIds,
      isActive,
    };
    try {
      if (area) await api.patch(`/admin/operational-areas/${area._id}`, payload);
      else await api.post('/admin/operational-areas', payload);
      onSaved();
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to save the service area.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6">
      <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">{area ? 'Edit Service Area' : 'New Service Area'}</h2><button onClick={onClose} className="text-xl text-gray-400">&times;</button></div>
      <ErrorAlert message={error} />
      <form onSubmit={submit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Name" value={name} onChange={setName} required />
        <Field label="City" value={city} onChange={setCity} required />
        <Field label="Radius (km)" value={radius} onChange={setRadius} type="number" min="0" step="0.001" required />
        <label className="flex items-center gap-2 pt-7 text-sm text-gray-700"><input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} /> Active</label>
        <div className="md:col-span-2">
          <ServiceAreaMap
            latitude={latitude === '' ? null : Number(latitude)}
            longitude={longitude === '' ? null : Number(longitude)}
            radiusKm={radius === '' ? 0 : Number(radius)}
            onLocationChange={(nextLatitude, nextLongitude) => {
              setLatitude(nextLatitude.toFixed(6));
              setLongitude(nextLongitude.toFixed(6));
            }}
          />
        </div>
        <Field label="Centre latitude" value={latitude} onChange={setLatitude} type="number" min="-90" max="90" step="any" required />
        <Field label="Centre longitude" value={longitude} onChange={setLongitude} type="number" min="-180" max="180" step="any" required />
        <div className="md:col-span-2"><p className="mb-2 text-sm font-medium text-gray-700">Services <span className="font-normal text-gray-400">(none selected means all services)</span></p><div className="grid grid-cols-1 gap-2 rounded-lg border border-gray-200 p-3 sm:grid-cols-2 lg:grid-cols-3">{services.map((service) => <label key={service._id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={serviceIds.includes(service._id)} onChange={() => toggleService(service._id)} />{service.name}</label>)}</div></div>
        <div className="flex justify-end gap-3 md:col-span-2"><button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-600">Cancel</button><button disabled={submitting} className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold disabled:opacity-50">{submitting ? 'Saving...' : 'Save Area'}</button></div>
      </form>
    </div>
  );
}

function ServiceabilityTester({ services }: { services: ServiceOption[] }) {
  const [serviceId, setServiceId] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [result, setResult] = useState<boolean | null>(null);
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setResult(null);
    try {
      const response = await api.post('/addresses/check-serviceability', { serviceId, latitude: Number(latitude), longitude: Number(longitude) });
      setResult(response.data.serviceable);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to check this location.'));
    }
  };

  return (
    <form onSubmit={submit} className="mb-6 rounded-xl border border-gray-200 bg-white p-4">
      <h2 className="mb-3 font-semibold text-gray-900">Test a location</h2>
      <ErrorAlert message={error} />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-4"><select required value={serviceId} onChange={(event) => setServiceId(event.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm"><option value="">Select service</option>{services.map((service) => <option key={service._id} value={service._id}>{service.name}</option>)}</select><input required type="number" step="any" min="-90" max="90" value={latitude} onChange={(event) => setLatitude(event.target.value)} placeholder="Latitude" className="rounded-lg border border-gray-300 px-3 py-2 text-sm" /><input required type="number" step="any" min="-180" max="180" value={longitude} onChange={(event) => setLongitude(event.target.value)} placeholder="Longitude" className="rounded-lg border border-gray-300 px-3 py-2 text-sm" /><button className="rounded-lg bg-gray-900 px-4 py-2 text-sm text-white">Check</button></div>
      {result !== null && <p className={`mt-3 text-sm font-medium ${result ? 'text-green-700' : 'text-red-700'}`}>{result ? 'This location is serviceable.' : 'This location is not serviceable.'}</p>}
    </form>
  );
}

function Field({ label, value, onChange, ...inputProps }: { label: string; value: string | number; onChange: (value: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return <label className="text-sm font-medium text-gray-700">{label}<input {...inputProps} value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>;
}
