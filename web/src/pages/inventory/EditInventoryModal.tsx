import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { inventoryService } from '@/services/inventory.service';
import { DRUG_FORMS } from '@/types';
import type { DrugForm, InventoryItem, UpsertInventoryPayload } from '@/types';
import toast from 'react-hot-toast';

interface Props {
  item:       InventoryItem;
  pharmacyId: string;
  branchId:   string;
  onClose:    () => void;
  onSuccess:  () => void;
}

const UNITS = ['tablet', 'capsule', 'ml', 'g', 'mg', 'unit', 'sachet', 'vial', 'patch'];

function formatForm(f: string) {
  return f.charAt(0) + f.slice(1).toLowerCase().replace(/_/g, ' ');
}

export function EditInventoryModal({ item, pharmacyId, branchId, onClose, onSuccess }: Props) {
  const [brandName,     setBrandName]     = useState(item.brandName ?? '');
  const [form,          setForm]          = useState<DrugForm>(item.form);
  const [strength,      setStrength]      = useState(item.strength);
  const [packSize,      setPackSize]      = useState(String(item.packSize));
  const [unit,          setUnit]          = useState(item.unit);
  const [pricePerPack,  setPricePerPack]  = useState(parseFloat(item.pricePerPack).toFixed(2));
  const [quantityPacks, setQuantityPacks] = useState(String(item.quantityPacks));
  const [inStock,       setInStock]       = useState(item.inStock);
  const [expiryMonth,   setExpiryMonth]   = useState(item.expiryMonth ? String(item.expiryMonth) : '');
  const [expiryYear,    setExpiryYear]    = useState(item.expiryYear  ? String(item.expiryYear)  : '');

  const mutation = useMutation({
    mutationFn: (payload: UpsertInventoryPayload) =>
      inventoryService.upsert(pharmacyId, branchId, payload),
    onSuccess: () => {
      toast.success('Item updated');
      onSuccess();
    },
    onError: () => toast.error('Failed to update item'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({
      drugId:        item.drugId,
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
            <h2 className="text-base font-bold text-gray-900">Edit Inventory Item</h2>
            <p className="text-xs text-gray-400 mt-0.5">{item.drug.name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* In stock toggle */}
          <div className="flex items-center justify-between py-2">
            <span className="text-sm font-medium text-gray-700">In stock</span>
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
              {mutation.isPending ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
