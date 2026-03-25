import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryService } from '@/services/inventory.service';
import { pharmaciesService } from '@/services/pharmacies.service';
import { LocationPickerModal } from '@/components/LocationPickerModal';
import type { MyPharmacy, MyBranch } from '@/types';
import toast from 'react-hot-toast';

const PAYMENT_OPTIONS = ['CASH', 'ECOCASH', 'INNBUCKS', 'VISA', 'MASTERCARD', 'ZIMSWITCH', 'RTGS'];
const AID_OPTIONS     = ['CIMAS', 'PSMAS', 'NSSA', 'PREMIER', 'FIDELITY', 'RESOLUTION'];

// ── Helpers ──────────────────────────────────────────────────────────────────

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-base font-bold text-gray-900">{title}</h2>
      {subtitle && <p className="text-sm text-gray-400 mt-0.5">{subtitle}</p>}
    </div>
  );
}

function InputField({
  label, value, onChange, placeholder, type = 'text', hint,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; type?: string; hint?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-gray-50 focus:bg-white transition"
      />
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

function TagToggle({
  label, options, selected, onChange,
}: { label: string; options: string[]; selected: string[]; onChange: (v: string[]) => void }) {
  const toggle = (opt: string) =>
    onChange(selected.includes(opt) ? selected.filter(x => x !== opt) : [...selected, opt]);
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-2">{label}</label>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => toggle(opt)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              selected.includes(opt)
                ? 'bg-primary-700 text-white border-primary-700'
                : 'bg-white text-gray-600 border-gray-200 hover:border-primary-400'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Branch Settings Panel ─────────────────────────────────────────────────────

function BranchPanel({
  branch, pharmacyId,
}: { branch: MyBranch; pharmacyId: string }) {
  const qc = useQueryClient();

  const [phone,       setPhone]       = useState(branch.phone ?? '');
  const [whatsapp,    setWhatsapp]    = useState(branch.whatsapp ?? '');
  const [email,       setEmail]       = useState(branch.email ?? '');
  const [opening,     setOpening]     = useState(branch.openingTime ?? '08:00');
  const [closing,     setClosing]     = useState(branch.closingTime ?? '17:00');
  const [is24h,       setIs24h]       = useState(branch.isOpen24h ?? false);
  const [payments,    setPayments]    = useState<string[]>(branch.paymentMethods ?? []);
  const [aids,        setAids]        = useState<string[]>(branch.acceptedMedicalAids ?? []);
  const [webhookKey,   setWebhookKey]   = useState(branch.webhookKey ?? '');
  const [copied,       setCopied]       = useState(false);
  const [showMap,      setShowMap]      = useState(false);
  const [branchLat,    setBranchLat]    = useState<number>(branch.latitude ?? -17.8278);
  const [branchLng,    setBranchLng]    = useState<number>(branch.longitude ?? 31.0534);

  const saveMutation = useMutation({
    mutationFn: () => pharmaciesService.updateBranch(pharmacyId, branch.id, {
      phone, whatsapp, email, openingTime: opening, closingTime: closing,
      isOpen24h: is24h, paymentMethods: payments, acceptedMedicalAids: aids,
    }),
    onSuccess: () => {
      toast.success('Branch updated');
      qc.invalidateQueries({ queryKey: ['my-pharmacies'] });
    },
    onError: () => toast.error('Failed to save branch'),
  });

  const locationMutation = useMutation({
    mutationFn: ({ lat, lng }: { lat: number; lng: number }) =>
      pharmaciesService.updateBranch(pharmacyId, branch.id, { latitude: lat as any, longitude: lng as any }),
    onSuccess: (_data, { lat, lng }) => {
      setBranchLat(lat);
      setBranchLng(lng);
      setShowMap(false);
      toast.success('Location updated');
      qc.invalidateQueries({ queryKey: ['my-pharmacies'] });
    },
    onError: () => toast.error('Failed to save location'),
  });

  const webhookMutation = useMutation({
    mutationFn: () => pharmaciesService.regenerateWebhookKey(pharmacyId, branch.id),
    onSuccess: (data) => {
      setWebhookKey(data.webhookKey);
      toast.success('Webhook key generated');
      qc.invalidateQueries({ queryKey: ['my-pharmacies'] });
    },
    onError: () => toast.error('Failed to generate webhook key'),
  });

  const copyKey = () => {
    navigator.clipboard.writeText(webhookKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const webhookUrl = `${window.location.origin.replace(':5173', ':3000')}/api/v1/integrations/webhook/${webhookKey}`;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-6">
      <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
        <svg className="w-4 h-4 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
        </svg>
        {branch.name}
        <span className="text-xs text-gray-400 font-normal">{branch.city}</span>
      </h3>

      {/* Contact */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <InputField label="Phone" value={phone} onChange={setPhone} placeholder="+263…" />
        <InputField label="WhatsApp" value={whatsapp} onChange={setWhatsapp} placeholder="+263…" />
        <InputField label="Email" value={email} onChange={setEmail} type="email" placeholder="branch@pharmacy.co.zw" />
      </div>

      {/* Hours */}
      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-2">Operating Hours</label>
        <div className="flex items-center gap-4 flex-wrap">
          <label className="flex items-center gap-2 cursor-pointer">
            <div
              onClick={() => setIs24h(!is24h)}
              className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${is24h ? 'bg-emerald-500' : 'bg-gray-200'}`}
            >
              <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${is24h ? 'translate-x-5' : ''}`} />
            </div>
            <span className="text-xs font-semibold text-gray-600">Open 24 hours</span>
          </label>
          {!is24h && (
            <div className="flex items-center gap-2">
              <input
                type="time" value={opening} onChange={(e) => setOpening(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              <span className="text-gray-400 text-sm">to</span>
              <input
                type="time" value={closing} onChange={(e) => setClosing(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          )}
        </div>
      </div>

      {/* Payment + Medical Aid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <TagToggle label="Accepted Payments" options={PAYMENT_OPTIONS} selected={payments} onChange={setPayments} />
        <TagToggle label="Medical Aid Accepted" options={AID_OPTIONS} selected={aids} onChange={setAids} />
      </div>

      <button
        onClick={() => saveMutation.mutate()}
        disabled={saveMutation.isPending}
        className="flex items-center gap-2 bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition disabled:opacity-60"
      >
        {saveMutation.isPending && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
        Save Branch
      </button>

      {/* Location */}
      <div className="border-t border-gray-100 pt-6">
        <p className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1">Branch Location</p>
        <p className="text-xs text-gray-400 mb-4 leading-relaxed">
          Accurate coordinates help patients see the correct distance and get directions to your branch.
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5">
            <svg className="w-4 h-4 text-primary-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
            </svg>
            <span className="text-xs font-mono text-gray-700">
              {branchLat.toFixed(5)}, {branchLng.toFixed(5)}
            </span>
          </div>
          <button
            onClick={() => setShowMap(true)}
            className="flex items-center gap-2 bg-primary-50 hover:bg-primary-100 text-primary-700 text-sm font-semibold px-4 py-2.5 rounded-xl transition"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" />
            </svg>
            Update on Map
          </button>
          <a
            href={`https://www.google.com/maps?q=${branchLat},${branchLng}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-primary-700 font-semibold transition"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
            </svg>
            View in Google Maps
          </a>
        </div>
      </div>

      {/* Location picker modal */}
      {showMap && (
        <LocationPickerModal
          branchName={branch.name}
          initialLat={branchLat}
          initialLng={branchLng}
          address={branch.address}
          city={branch.city}
          isSaving={locationMutation.isPending}
          onSave={(lat, lng) => locationMutation.mutate({ lat, lng })}
          onClose={() => setShowMap(false)}
        />
      )}

      {/* Webhook / POS Integration */}
      <div className="border-t border-gray-100 pt-6">
        <p className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1">POS Integration</p>
        <p className="text-xs text-gray-400 mb-4 leading-relaxed">
          Generate a webhook key and give it to your Point-of-Sale provider. They can then push live
          stock updates to this branch automatically — no manual entry required.
        </p>
        {webhookKey ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-mono text-gray-700 truncate">
                {webhookUrl}
              </div>
              <button
                onClick={copyKey}
                className="shrink-0 px-3 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-xl text-xs font-semibold text-gray-700 transition"
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <p className="text-xs text-gray-400">
              POST JSON: <code className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-700">{'{ "drug": "Amoxicillin", "strength": "500mg", "quantityPacks": 20, "inStock": true }'}</code>
            </p>
            <button
              onClick={() => webhookMutation.mutate()}
              disabled={webhookMutation.isPending}
              className="text-xs text-red-600 hover:text-red-800 font-semibold"
            >
              Regenerate key (invalidates old key)
            </button>
          </div>
        ) : (
          <button
            onClick={() => webhookMutation.mutate()}
            disabled={webhookMutation.isPending}
            className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold px-4 py-2.5 rounded-xl transition"
          >
            {webhookMutation.isPending && <span className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />}
            Generate Webhook Key
          </button>
        )}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export function SettingsPage() {
  const qc = useQueryClient();

  const { data: pharmacies, isLoading } = useQuery<MyPharmacy[]>({
    queryKey: ['my-pharmacies'],
    queryFn:  inventoryService.myPharmacies,
    staleTime: 60_000,
  });

  const pharmacy = pharmacies?.[0];

  const [name,        setName]        = useState('');
  const [legalName,   setLegalName]   = useState('');
  const [description, setDescription] = useState('');
  const [website,     setWebsite]     = useState('');
  const [logoUrl,     setLogoUrl]     = useState('');

  // Populate form when pharmacy loads
  useEffect(() => {
    if (pharmacy) {
      setName(pharmacy.name ?? '');
      setLegalName(pharmacy.legalName ?? '');
      setDescription(pharmacy.description ?? '');
      setWebsite(pharmacy.website ?? '');
      setLogoUrl(pharmacy.logoUrl ?? '');
    }
  }, [pharmacy]);

  const saveMutation = useMutation({
    mutationFn: () => pharmaciesService.updatePharmacy(pharmacy!.id, {
      name, legalName, description, website,
      ...(logoUrl ? { logoUrl } : {}),
    }),
    onSuccess: () => {
      toast.success('Pharmacy profile saved');
      qc.invalidateQueries({ queryKey: ['my-pharmacies'] });
    },
    onError: () => toast.error('Failed to save profile'),
  });

  if (isLoading) {
    return (
      <div className="p-8 w-full flex items-center justify-center min-h-64">
        <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!pharmacy) {
    return (
      <div className="p-8 w-full">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-sm text-amber-700">
          No pharmacy found for your account.
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 w-full space-y-8">

      {/* ── Pharmacy Profile ─────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <SectionTitle
          title="Pharmacy Profile"
          subtitle="This information is shown to patients searching for your pharmacy on the mobile app."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
          <InputField label="Trading Name *" value={name} onChange={setName} placeholder="e.g. City Health Pharmacy" />
          <InputField label="Legal / Registered Name" value={legalName} onChange={setLegalName} placeholder="e.g. City Health (Pvt) Ltd" />
          <InputField label="Website" value={website} onChange={setWebsite} placeholder="https://…" type="url" />
          <InputField
            label="Logo URL"
            value={logoUrl}
            onChange={setLogoUrl}
            placeholder="https://…/logo.png"
            hint="Paste a URL to your logo image (PNG/JPG). Patients will see this."
          />
        </div>

        <div className="mb-5">
          <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Brief description of your pharmacy's services, specialities, etc."
            className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-gray-50 focus:bg-white transition resize-none"
          />
        </div>

        {/* Logo preview */}
        {logoUrl && (
          <div className="flex items-center gap-3 mb-5 p-3 bg-gray-50 rounded-xl border border-gray-200 w-fit">
            <img src={logoUrl} alt="Logo preview" className="w-12 h-12 object-contain rounded-lg" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            <p className="text-xs text-gray-500 font-medium">Logo preview</p>
          </div>
        )}

        <button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending || !name.trim()}
          className="flex items-center gap-2 bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition disabled:opacity-60 shadow-sm"
        >
          {saveMutation.isPending && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
          Save Profile
        </button>
      </div>

      {/* ── Branch Settings ───────────────────────────────────────────────── */}
      <div>
        <SectionTitle
          title="Branch Settings"
          subtitle="Configure hours, contact details, payment methods, and POS integration per branch."
        />
        <div className="space-y-4">
          {pharmacy.branches.map((branch) => (
            <BranchPanel key={branch.id} branch={branch} pharmacyId={pharmacy.id} />
          ))}
        </div>
      </div>

    </div>
  );
}
