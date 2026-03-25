import { useCallback, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryService } from '@/services/inventory.service';
import type { InventoryItem, MyPharmacy } from '@/types';
import { AddInventoryModal } from './AddInventoryModal';
import { EditInventoryModal } from './EditInventoryModal';
import { CsvImportModal } from './CsvImportModal';

type Filter = 'all' | 'inStock' | 'outStock' | 'low';

function formatForm(form: string) {
  return form.charAt(0) + form.slice(1).toLowerCase().replace(/_/g, ' ');
}

export function InventoryPage() {
  const qc = useQueryClient();

  const { data: pharmacies } = useQuery<MyPharmacy[]>({
    queryKey: ['my-pharmacies'],
    queryFn:  inventoryService.myPharmacies,
    staleTime: 60_000,
  });

  const branches = useMemo(
    () => pharmacies?.flatMap((p) => p.branches.map((b) => ({ ...b, pharmacyId: p.id, pharmacyName: p.name }))) ?? [],
    [pharmacies],
  );

  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const selectedBranch = branches.find((b) => b.id === (selectedBranchId ?? branches[0]?.id));
  const activeBranchId = selectedBranchId ?? branches[0]?.id ?? null;

  const { data: inventory = [], isLoading, refetch } = useQuery<InventoryItem[]>({
    queryKey: ['inventory', activeBranchId],
    queryFn:  () => inventoryService.list(selectedBranch!.pharmacyId, activeBranchId!),
    enabled:  !!activeBranchId && !!selectedBranch,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ itemId, inStock }: { itemId: string; inStock: boolean }) =>
      inventoryService.toggleStock(selectedBranch!.pharmacyId, activeBranchId!, itemId, inStock),
    onMutate: async ({ itemId, inStock }) => {
      await qc.cancelQueries({ queryKey: ['inventory', activeBranchId] });
      const prev = qc.getQueryData<InventoryItem[]>(['inventory', activeBranchId]);
      qc.setQueryData<InventoryItem[]>(['inventory', activeBranchId], (old) =>
        old?.map((i) => (i.id === itemId ? { ...i, inStock } : i)) ?? [],
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(['inventory', activeBranchId], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['inventory', activeBranchId] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (itemId: string) =>
      inventoryService.remove(selectedBranch!.pharmacyId, activeBranchId!, itemId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory', activeBranchId] }),
  });

  const [search,     setSearch]     = useState('');
  const [filter,     setFilter]     = useState<Filter>('all');
  const [showAdd,    setShowAdd]    = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editing,    setEditing]    = useState<InventoryItem | null>(null);

  const handleDelete = useCallback((item: InventoryItem) => {
    if (!confirm(`Remove ${item.drug.name} ${item.strength} from inventory?`)) return;
    deleteMutation.mutate(item.id);
  }, [deleteMutation]);

  const displayed = useMemo(() => {
    let list = inventory;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (i) => i.drug.name.toLowerCase().includes(q) ||
               (i.brandName?.toLowerCase().includes(q)) ||
               i.strength.toLowerCase().includes(q),
      );
    }
    switch (filter) {
      case 'inStock':  return list.filter((i) => i.inStock);
      case 'outStock': return list.filter((i) => !i.inStock);
      case 'low':      return list.filter((i) => i.inStock && i.quantityPacks <= 5);
      default:         return list;
    }
  }, [inventory, search, filter]);

  const inStockCount  = inventory.filter((i) => i.inStock).length;
  const outStockCount = inventory.filter((i) => !i.inStock).length;
  const lowCount      = inventory.filter((i) => i.inStock && i.quantityPacks <= 5).length;

  const FILTERS: { id: Filter; label: string; count: number; activeClass: string }[] = [
    { id: 'all',      label: 'All',          count: inventory.length, activeClass: 'bg-gray-900 text-white' },
    { id: 'inStock',  label: 'In Stock',     count: inStockCount,     activeClass: 'bg-emerald-600 text-white' },
    { id: 'outStock', label: 'Out of Stock', count: outStockCount,    activeClass: 'bg-red-600 text-white' },
    { id: 'low',      label: 'Low Stock',    count: lowCount,         activeClass: 'bg-amber-500 text-white' },
  ];

  return (
    <div className="p-8 w-full space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-gray-400 font-medium">
            {selectedBranch?.pharmacyName} · {selectedBranch?.name ?? '…'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowImport(true)}
            className="flex items-center gap-2 bg-white border border-gray-200 hover:border-primary-400 text-gray-700 text-sm font-semibold px-4 py-2.5 rounded-xl transition shadow-sm"
          >
            <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            Import CSV
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition shadow-sm shadow-primary-900/20"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Item
          </button>
        </div>
      </div>

      {/* Branch selector */}
      {branches.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {branches.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedBranchId(b.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
                activeBranchId === b.id
                  ? 'bg-primary-700 text-white border-primary-700 shadow-sm'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-primary-400'
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>
      )}

      {/* Search + filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="relative flex-1">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search drug name, brand, strength…"
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition shadow-sm"
          />
        </div>
        <div className="flex gap-1.5 bg-gray-100 rounded-xl p-1 shrink-0">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                filter === f.id ? f.activeClass : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              {f.label}
              <span className={`ml-1.5 ${filter === f.id ? 'opacity-80' : 'text-gray-400'}`}>
                {f.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Table card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center">
            <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : displayed.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto">
              <svg className="w-7 h-7 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-gray-600">
              {search || filter !== 'all' ? 'No items match your filter' : 'No inventory items yet'}
            </p>
            {!search && filter === 'all' && (
              <button onClick={() => setShowAdd(true)} className="text-sm text-primary-700 font-semibold hover:underline">
                + Add your first item
              </button>
            )}
          </div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/80">
                <th className="px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-widest">Medicine</th>
                <th className="px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-widest">Form / Strength</th>
                <th className="px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-widest text-right">Price</th>
                <th className="px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-widest text-right">Qty</th>
                <th className="px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-widest">Status</th>
                <th className="px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {displayed.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50/60 transition-colors group">
                  <td className="px-5 py-4">
                    <p className="text-sm font-semibold text-gray-900">
                      {item.drug.name}
                      {item.brandName && (
                        <span className="ml-1.5 font-normal text-gray-400 text-xs">({item.brandName})</span>
                      )}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{item.drug.category}</p>
                    <div className="flex gap-1 mt-1.5">
                      {item.drug.requiresPrescription && (
                        <span className="px-1.5 py-0.5 bg-amber-50 border border-amber-200 text-amber-700 text-xs rounded-md font-semibold">Rx</span>
                      )}
                      {item.drug.isControlled && (
                        <span className="px-1.5 py-0.5 bg-red-50 border border-red-200 text-red-600 text-xs rounded-md font-semibold">Controlled</span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-sm font-medium text-gray-700">{formatForm(item.form)}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{item.strength} · {item.packSize} {item.unit}s</p>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <span className="text-sm font-bold text-gray-900">${parseFloat(item.pricePerPack).toFixed(2)}</span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <span className={`text-sm font-bold ${item.quantityPacks <= 5 && item.inStock ? 'text-orange-600' : 'text-gray-800'}`}>
                      {item.quantityPacks}
                    </span>
                    {item.expiryYear && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        Exp {item.expiryMonth ? `${item.expiryMonth}/` : ''}{item.expiryYear}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => toggleMutation.mutate({ itemId: item.id, inStock: !item.inStock })}
                      className="flex items-center gap-2"
                      title="Toggle stock status"
                    >
                      <div className={`relative w-10 h-5 rounded-full transition-colors ${item.inStock ? 'bg-emerald-500' : 'bg-gray-200'}`}>
                        <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${item.inStock ? 'translate-x-5' : 'translate-x-0'}`} />
                      </div>
                      <span className={`text-xs font-semibold ${item.inStock ? 'text-emerald-700' : 'text-gray-400'}`}>
                        {item.inStock ? 'In Stock' : 'Out'}
                      </span>
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => setEditing(item)}
                        className="text-xs font-semibold text-primary-700 hover:text-primary-900 px-3 py-1.5 rounded-lg hover:bg-primary-50 transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        className="text-xs font-semibold text-red-600 hover:text-red-800 px-3 py-1.5 rounded-lg hover:bg-red-50 transition"
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <p className="text-xs text-gray-400 text-right font-medium">
        Showing {displayed.length} of {inventory.length} items
      </p>

      {showImport && selectedBranch && (
        <CsvImportModal
          pharmacyId={selectedBranch.pharmacyId}
          branchId={activeBranchId!}
          onClose={() => setShowImport(false)}
          onSuccess={() => { setShowImport(false); refetch(); }}
        />
      )}
      {showAdd && selectedBranch && (
        <AddInventoryModal
          pharmacyId={selectedBranch.pharmacyId}
          branchId={activeBranchId!}
          onClose={() => setShowAdd(false)}
          onSuccess={() => { setShowAdd(false); refetch(); }}
        />
      )}
      {editing && selectedBranch && (
        <EditInventoryModal
          item={editing}
          pharmacyId={selectedBranch.pharmacyId}
          branchId={activeBranchId!}
          onClose={() => setEditing(null)}
          onSuccess={() => { setEditing(null); refetch(); }}
        />
      )}
    </div>
  );
}
