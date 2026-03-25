import { useState, useCallback } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { inventoryService } from '@/services/inventory.service';
import { DRUG_FORMS } from '@/types';
import type { DrugCatalogItem, DrugForm, UpsertInventoryPayload } from '@/types';
import toast from 'react-hot-toast';

interface Props {
  pharmacyId: string;
  branchId:   string;
  onClose:    () => void;
  onSuccess:  () => void;
}

const UNITS = ['tablet', 'capsule', 'ml', 'g', 'mg', 'unit', 'sachet', 'vial', 'patch'];

function formatForm(f: string) {
  return f.charAt(0) + f.slice(1).toLowerCase().replace(/_/g, ' ');
}

export function AddInventoryModal({ pharmacyId, branchId, onClose, onSuccess }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<DrugCatalogItem | null>(null);

  // Step 2 fields
  const [brandName,     setBrandName]     = useState('');
  const [form,          setForm]          = useState<DrugForm>('TABLET');
  const [strength,      setStrength]      = useState('');
  const [packSize,      setPackSize]      = useState('');
  const [unit,          setUnit]          = useState('tablet');
  const [pricePerPack,  setPricePerPack]  = useState('');
  const [quantityPacks, setQuantityPacks] = useState('');
  const [inStock,       setInStock]       = useState(true);
  const [expiryMonth,   setExpiryMonth]   = useState('');
  const [expiryYear,    setExpiryYear]    = useState('');

  const { data: results = [], isFetching } = useQuery<DrugCatalogItem[]>({
    queryKey: ['drug-search', search],
    queryFn:  () => inventoryService.searchDrugs(search),
    enabled:  search.trim().length >= 2,
    staleTime: 30_000,
  });

  const mutation = useMutation({
    mutationFn: (payload: UpsertInventoryPayload) =>
      inventoryService.upsert(pharmacyId, branchId, payload),
    onSuccess: () => {
      toast.success('Item added to inventory');
      onSuccess();
    },
    onError: () => toast.error('Failed to add item'),
  });

  const handleSelect = useCallback((drug: DrugCatalogItem) => {
    setSelected(drug);
    setSearch(drug.name);
    setStep(2);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    mutation.mutate({
      drugId:        selected.id,
      brandName:     brandName.trim() || undefined,
      form,
      strength:      strength.trim(),
      packSize:      parseInt(packSize, 10),
      unit:          unit.trim(),
      pricePerPack:  parseFloat(pricePerPack),
      quantityPacks: parseInt(quantityPacks, 10),
      inStock,
      expiryYear:    expiryYear  ? parseInt(expiryYear, 10)  : undefined,
      expiryMonth:   expiryMonth ? parseInt(expiryMonth, 10) : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">Add Inventory Item</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Step {step} of 2 — {step === 1 ? 'Find medicine' : 'Enter details'}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>

        {step === 1 ? (
          <div className="p-6 space-y-4">
            {/* Drug search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Search drug catalogue</label>
              <input
                autoFocus
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="e.g. Amoxicillin, Metformin…"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            {isFetching && (
              <div className="flex justify-center py-4">
                <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
              </div>
            )}

            {!isFetching && results.length > 0 && (
              <ul className="border border-gray-200 rounded-lg divide-y divide-gray-100 max-h-64 overflow-y-auto">
                {results.map((drug) => (
                  <li key={drug.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(drug)}
                      className="w-full text-left px-4 py-3 hover:bg-primary-50 transition-colors"
                    >
                      <p className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                        {drug.name}
                        {drug.requiresPrescription && (
                          <span className="px-1.5 py-0.5 bg-yellow-50 border border-yellow-200 text-yellow-700 text-xs rounded font-semibold">Rx</span>
                        )}
                        {drug.isControlled && (
                          <span className="px-1.5 py-0.5 bg-red-50 border border-red-200 text-red-600 text-xs rounded font-semibold">Controlled</span>
                        )}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">{drug.category}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {!isFetching && search.trim().length >= 2 && results.length === 0 && (
              <p className="text-sm text-center text-gray-400 py-4">No results for "{search}"</p>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            {/* Selected drug banner */}
            <div className="flex items-center gap-3 bg-primary-50 border border-primary-200 rounded-lg px-4 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-primary-800">{selected?.name}</p>
                <p className="text-xs text-primary-600">{selected?.category}</p>
              </div>
              <button
                type="button"
                onClick={() => { setStep(1); setSelected(null); setSearch(''); }}
                className="text-xs text-primary-600 hover:text-primary-900 font-medium shrink-0"
              >
                Change
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Brand name */}
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Brand name <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g. Augmentin"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              {/* Form */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Form</label>
                <select
                  value={form}
                  onChange={(e) => setForm(e.target.value as DrugForm)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  {DRUG_FORMS.map((f) => (
                    <option key={f} value={f}>{formatForm(f)}</option>
                  ))}
                </select>
              </div>

              {/* Strength */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Strength</label>
                <input
                  required
                  type="text"
                  value={strength}
                  onChange={(e) => setStrength(e.target.value)}
                  placeholder="e.g. 500mg, 5mg/5ml"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              {/* Pack size */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Pack size</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={packSize}
                  onChange={(e) => setPackSize(e.target.value)}
                  placeholder="e.g. 28"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              {/* Unit */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Unit</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>

              {/* Price */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Price per pack ($)</label>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={pricePerPack}
                  onChange={(e) => setPricePerPack(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Quantity (packs)</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={quantityPacks}
                  onChange={(e) => setQuantityPacks(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              {/* Expiry month */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Expiry month <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <select
                  value={expiryMonth}
                  onChange={(e) => setExpiryMonth(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="">—</option>
                  {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m, i) => (
                    <option key={i} value={i + 1}>{m}</option>
                  ))}
                </select>
              </div>

              {/* Expiry year */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Expiry year <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <input
                  type="number"
                  min={new Date().getFullYear()}
                  max={new Date().getFullYear() + 10}
                  value={expiryYear}
                  onChange={(e) => setExpiryYear(e.target.value)}
                  placeholder={String(new Date().getFullYear() + 1)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* In stock toggle */}
            <div className="flex items-center justify-between py-2">
              <span className="text-sm font-medium text-gray-700">Mark as in stock</span>
              <button
                type="button"
                onClick={() => setInStock(!inStock)}
                className={`relative w-10 h-6 rounded-full transition-colors ${inStock ? 'bg-green-500' : 'bg-gray-300'}`}
              >
                <div className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${inStock ? 'translate-x-4' : 'translate-x-0'}`} />
              </button>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={mutation.isPending}
                className="flex-1 bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition disabled:opacity-60"
              >
                {mutation.isPending ? 'Saving…' : 'Add to Inventory'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
