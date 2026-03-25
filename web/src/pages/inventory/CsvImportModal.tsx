import { useRef, useState } from 'react';
import { pharmaciesService } from '@/services/pharmacies.service';

interface Props {
  pharmacyId: string;
  branchId:   string;
  onClose:    () => void;
  onSuccess:  () => void;
}

const TEMPLATE = `drug_name,strength,form,brand_name,quantity_packs,price_per_pack,pack_size,unit,in_stock,expiry_year,expiry_month
Amoxicillin,500mg,CAPSULE,,24,2.50,28,capsule,true,2026,6
Metformin,850mg,TABLET,,18,1.80,30,tablet,true,2026,9
Paracetamol,500mg,TABLET,Panado,50,0.90,100,tablet,true,,`;

export function CsvImportModal({ pharmacyId, branchId, onClose, onSuccess }: Props) {
  const fileRef  = useRef<HTMLInputElement>(null);
  const [csv,    setCsv]    = useState('');
  const [result, setResult] = useState<{ imported: number; skipped: string[]; errors: string[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setCsv((ev.target?.result as string) ?? '');
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (!csv.trim()) { setError('Please paste or upload a CSV first.'); return; }
    setError('');
    setLoading(true);
    try {
      const res = await pharmaciesService.importCsv(pharmacyId, branchId, csv);
      setResult(res);
      if (res.imported > 0) onSuccess();
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Import failed');
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([TEMPLATE], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'medfinder_inventory_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-bold text-gray-900">Import Inventory from CSV</h2>
            <p className="text-xs text-gray-400 mt-0.5">Upload a CSV file or paste the contents below</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

          {result ? (
            /* ── Results view ── */
            <div className="space-y-4">
              <div className={`rounded-2xl p-5 ${result.imported > 0 ? 'bg-emerald-50 border border-emerald-200' : 'bg-amber-50 border border-amber-200'}`}>
                <p className={`text-sm font-bold ${result.imported > 0 ? 'text-emerald-800' : 'text-amber-800'}`}>
                  {result.imported} item{result.imported !== 1 ? 's' : ''} imported successfully
                </p>
              </div>
              {result.skipped.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-gray-600 uppercase tracking-widest mb-2">Skipped ({result.skipped.length})</p>
                  <ul className="space-y-1">
                    {result.skipped.map((s, i) => (
                      <li key={i} className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">{s}</li>
                    ))}
                  </ul>
                </div>
              )}
              {result.errors.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-gray-600 uppercase tracking-widest mb-2">Errors ({result.errors.length})</p>
                  <ul className="space-y-1">
                    {result.errors.map((e, i) => (
                      <li key={i} className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">{e}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            /* ── Upload view ── */
            <>
              {/* CSV format hint */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <p className="text-xs font-semibold text-blue-800 mb-1">Required CSV columns</p>
                <p className="text-xs text-blue-700 font-mono leading-relaxed">
                  drug_name, strength, form, brand_name, quantity_packs,<br />
                  price_per_pack, pack_size, unit, in_stock, expiry_year, expiry_month
                </p>
                <p className="text-xs text-blue-600 mt-2">
                  <strong>form</strong> values: TABLET, CAPSULE, SYRUP, SUSPENSION, INJECTION, CREAM, etc.
                  Drug names must match the catalogue. Unknown drugs are skipped.
                </p>
              </div>

              {/* File upload */}
              <div>
                <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={handleFile} className="hidden" />
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold px-4 py-2.5 rounded-xl transition"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                    </svg>
                    Upload CSV
                  </button>
                  <button
                    onClick={downloadTemplate}
                    className="text-xs text-primary-700 font-semibold hover:text-primary-900 underline underline-offset-2"
                  >
                    Download template
                  </button>
                </div>
              </div>

              {/* Paste area */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Or paste CSV content</label>
                <textarea
                  value={csv}
                  onChange={(e) => setCsv(e.target.value)}
                  rows={10}
                  placeholder={TEMPLATE}
                  className="w-full px-3.5 py-3 border border-gray-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-gray-50 focus:bg-white transition resize-none"
                />
              </div>

              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-end gap-3 shrink-0">
          <button onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100 transition">
            {result ? 'Close' : 'Cancel'}
          </button>
          {!result && (
            <button
              onClick={handleImport}
              disabled={loading || !csv.trim()}
              className="flex items-center gap-2 bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition disabled:opacity-60"
            >
              {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              {loading ? 'Importing…' : 'Import'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
