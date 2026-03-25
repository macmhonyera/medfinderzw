import { useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { pharmaciesService } from '@/services/pharmacies.service';

type Step = 1 | 2;

export function RegisterPage() {
  const [step, setStep] = useState<Step>(1);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 1 — personal info
  const [firstName, setFirstName] = useState('');
  const [lastName,  setLastName]  = useState('');
  const [email,     setEmail]     = useState('');
  const [phone,     setPhone]     = useState('');
  const [password,  setPassword]  = useState('');
  const [showPw,    setShowPw]    = useState(false);

  // Step 2 — pharmacy info
  const [pharmName,   setPharmName]   = useState('');
  const [legalName,   setLegalName]   = useState('');
  const [description, setDescription] = useState('');
  const [address,     setAddress]     = useState('');
  const [suburb,      setSuburb]      = useState('');
  const [city,        setCity]        = useState('');
  const [pharmPhone,  setPharmPhone]  = useState('');
  const [pharmEmail,  setPharmEmail]  = useState('');
  const [whatsapp,    setWhatsapp]    = useState('');
  const [latitude,    setLatitude]    = useState('');
  const [longitude,   setLongitude]   = useState('');
  const [note,        setNote]        = useState('');

  const handleStep1 = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setStep(2);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    if (isNaN(lat) || isNaN(lng)) { setError('Please enter valid latitude and longitude.'); return; }

    setLoading(true);
    try {
      await pharmaciesService.onboard({
        user:     { firstName, lastName, email, password, phone: phone || undefined },
        pharmacy: {
          name: pharmName, legalName: legalName || undefined,
          description: description || undefined,
          address, suburb: suburb || undefined, city,
          phone: pharmPhone, whatsapp: whatsapp || undefined,
          email: pharmEmail || undefined,
          latitude: lat, longitude: lng,
          registrationNote: note || undefined,
        },
      });
      setDone(true);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const InputRow = ({
    label, value, onChange, placeholder, type = 'text', required = false,
  }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string; required?: boolean }) => (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <input
        type={type} value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder} required={required}
        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-gray-50 focus:bg-white transition"
      />
    </div>
  );

  if (done) {
    return (
      <div className="min-h-screen bg-primary-700 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-10 text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Application Submitted!</h1>
          <p className="text-gray-500 text-sm leading-relaxed mb-6">
            Your pharmacy registration is under review. Our team will verify your details and approve
            your account within 1–2 business days. You'll be able to log in once approved.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 bg-primary-700 hover:bg-primary-800 text-white font-semibold px-6 py-3 rounded-xl text-sm transition"
          >
            Back to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-primary-700 flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden">

        {/* Header */}
        <div className="bg-primary-700 px-8 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl overflow-hidden ring-2 ring-white/20">
              <img src="/logo.png" alt="MedFinderZW" className="w-full h-full object-cover" />
            </div>
            <div>
              <p className="text-white font-bold text-sm">MedFinderZW</p>
              <p className="text-primary-300 text-xs">Pharmacy Registration</p>
            </div>
          </div>
          {/* Step indicator */}
          <div className="flex items-center gap-2">
            {([1, 2] as const).map((s) => (
              <div
                key={s}
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition ${
                  s === step ? 'bg-white text-primary-700' :
                  s < step   ? 'bg-primary-500 text-white' :
                               'bg-primary-600 text-primary-300'
                }`}
              >
                {s < step ? '✓' : s}
              </div>
            ))}
          </div>
        </div>

        <div className="px-8 py-7">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-5 text-sm text-red-700">
              <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {error}
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleStep1} className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Your Account</h2>
                <p className="text-sm text-gray-400 mt-0.5">Step 1 of 2 — Personal details</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InputRow label="First Name" value={firstName} onChange={setFirstName} required placeholder="John" />
                <InputRow label="Last Name"  value={lastName}  onChange={setLastName}  required placeholder="Doe" />
              </div>
              <InputRow label="Email" value={email} onChange={setEmail} type="email" required placeholder="you@pharmacy.co.zw" />
              <InputRow label="Phone" value={phone} onChange={setPhone} placeholder="+263 77 000 0000" />
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Password <span className="text-red-500">*</span></label>
                <div className="flex items-center gap-3 border border-gray-200 rounded-xl px-4 py-2.5 bg-gray-50 focus-within:bg-white focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-100 transition">
                  <input
                    type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)}
                    required minLength={8} placeholder="Min. 8 characters"
                    className="flex-1 bg-transparent text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
                  />
                  <button type="button" onClick={() => setShowPw(!showPw)} tabIndex={-1}
                    className="text-xs font-semibold text-primary-600 hover:text-primary-800 shrink-0">
                    {showPw ? 'HIDE' : 'SHOW'}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <Link to="/login" className="text-sm text-gray-400 hover:text-gray-600 transition">
                  Already have an account?
                </Link>
                <button type="submit"
                  className="bg-primary-700 hover:bg-primary-800 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition">
                  Next →
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Pharmacy Details</h2>
                <p className="text-sm text-gray-400 mt-0.5">Step 2 of 2 — Your pharmacy information</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InputRow label="Pharmacy Name" value={pharmName} onChange={setPharmName} required placeholder="City Health Pharmacy" />
                <InputRow label="Legal Name" value={legalName} onChange={setLegalName} placeholder="City Health (Pvt) Ltd" />
              </div>
              <InputRow label="Street Address" value={address} onChange={setAddress} required placeholder="123 Samora Machel Ave" />
              <div className="grid grid-cols-2 gap-4">
                <InputRow label="Suburb" value={suburb} onChange={setSuburb} placeholder="Avondale" />
                <InputRow label="City" value={city} onChange={setCity} required placeholder="Harare" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InputRow label="Phone" value={pharmPhone} onChange={setPharmPhone} required placeholder="+263 4 000 000" />
                <InputRow label="WhatsApp" value={whatsapp} onChange={setWhatsapp} placeholder="+263 77 000 0000" />
              </div>
              <InputRow label="Pharmacy Email" value={pharmEmail} onChange={setPharmEmail} type="email" placeholder="info@pharmacy.co.zw" />
              <div className="grid grid-cols-2 gap-4">
                <InputRow label="Latitude" value={latitude} onChange={setLatitude} required placeholder="-17.8278" />
                <InputRow label="Longitude" value={longitude} onChange={setLongitude} required placeholder="31.0534" />
              </div>
              <p className="text-xs text-gray-400 -mt-3">
                Find coordinates at{' '}
                <a href="https://www.google.com/maps" target="_blank" rel="noreferrer" className="text-primary-600 underline">
                  Google Maps
                </a>
                {' '}— right-click any location and copy the coordinates.
              </p>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">About Your Pharmacy</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)}
                  rows={2} placeholder="Brief description of services…"
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 transition resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Note to Reviewer (optional)</label>
                <textarea value={note} onChange={(e) => setNote(e.target.value)}
                  rows={2} placeholder="Any additional information for the approval team…"
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 transition resize-none"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                <button type="button" onClick={() => setStep(1)}
                  className="text-sm text-gray-400 hover:text-gray-600 transition">
                  ← Back
                </button>
                <button type="submit" disabled={loading}
                  className="flex items-center gap-2 bg-primary-700 hover:bg-primary-800 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition disabled:opacity-60">
                  {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  {loading ? 'Submitting…' : 'Submit Application'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
