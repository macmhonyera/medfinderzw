import { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';

// Fix default leaflet marker icons (they break with bundlers)
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl:       'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl:     'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface Coords { lat: number; lng: number }

interface NominatimResult {
  display_name: string;
  lat: string;
  lon: string;
}

// ── Recenter helper — keeps map synced when coords change externally ──────────
function MapController({ coords }: { coords: Coords }) {
  const map = useMap();
  useEffect(() => { map.setView([coords.lat, coords.lng], map.getZoom()); }, [coords, map]);
  return null;
}

// ── Click-on-map to place pin ─────────────────────────────────────────────────
function ClickHandler({ onPlace }: { onPlace: (c: Coords) => void }) {
  useMapEvents({ click: (e) => onPlace({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

// ── Draggable marker ──────────────────────────────────────────────────────────
function DraggableMarker({ coords, onChange }: { coords: Coords; onChange: (c: Coords) => void }) {
  const markerRef = useRef<L.Marker>(null);
  const eventHandlers = {
    dragend() {
      const m = markerRef.current;
      if (m) { const ll = m.getLatLng(); onChange({ lat: ll.lat, lng: ll.lng }); }
    },
  };
  return (
    <Marker
      draggable
      eventHandlers={eventHandlers}
      position={[coords.lat, coords.lng]}
      ref={markerRef}
    />
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface Props {
  branchName: string;
  initialLat: number;
  initialLng: number;
  address:    string;
  city:       string;
  onSave:     (lat: number, lng: number) => void;
  onClose:    () => void;
  isSaving:   boolean;
}

export function LocationPickerModal({
  branchName, initialLat, initialLng, address, city, onSave, onClose, isSaving,
}: Props) {
  const [coords,  setCoords]  = useState<Coords>({ lat: initialLat || -17.8278, lng: initialLng || 31.0534 });
  const [search,  setSearch]  = useState(address ? `${address}, ${city}` : '');
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchTimeout = useRef<ReturnType<typeof setTimeout>>();

  const searchAddress = useCallback(async (query: string) => {
    if (query.length < 5) { setResults([]); setShowResults(false); return; }
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=zw&limit=5`,
        { headers: { 'Accept-Language': 'en' } },
      );
      const data: NominatimResult[] = await res.json();
      setResults(data);
      setShowResults(data.length > 0);
    } catch {
      // ignore network errors silently
    } finally {
      setSearching(false);
    }
  }, []);

  const handleSearchInput = (val: string) => {
    setSearch(val);
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => searchAddress(val), 600);
  };

  const pickResult = (r: NominatimResult) => {
    const c = { lat: parseFloat(r.lat), lng: parseFloat(r.lon) };
    setCoords(c);
    setSearch(r.display_name);
    setShowResults(false);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
    );
  };

  const openInGoogleMaps = () => {
    window.open(`https://www.google.com/maps?q=${coords.lat},${coords.lng}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col" style={{ maxHeight: '90vh' }}>

        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-bold text-gray-900">Set Branch Location</h2>
            <p className="text-xs text-gray-400 mt-0.5">{branchName} — drag the pin or click on the map</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition p-1">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Address search */}
        <div className="px-6 pt-4 pb-2 shrink-0 relative">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder="Search address or place name…"
                className="w-full pl-10 pr-10 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-gray-50 focus:bg-white transition"
              />
              {searching && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
              )}
            </div>
            <button
              onClick={useMyLocation}
              title="Use my current location"
              className="shrink-0 p-2.5 bg-gray-100 hover:bg-primary-100 text-gray-600 hover:text-primary-700 rounded-xl transition"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
            </button>
          </div>

          {/* Autocomplete results */}
          {showResults && (
            <div className="absolute left-6 right-6 top-full z-50 bg-white rounded-xl border border-gray-200 shadow-xl mt-1 overflow-hidden">
              {results.map((r, i) => (
                <button
                  key={i}
                  onClick={() => pickResult(r)}
                  className="w-full text-left px-4 py-3 text-sm hover:bg-primary-50 border-b border-gray-50 last:border-0 transition"
                >
                  <span className="block font-medium text-gray-800 truncate">{r.display_name.split(',')[0]}</span>
                  <span className="block text-xs text-gray-400 mt-0.5 truncate">{r.display_name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Map */}
        <div className="flex-1 mx-6 mb-3 rounded-2xl overflow-hidden border border-gray-200" style={{ minHeight: 320 }}>
          <MapContainer
            center={[coords.lat, coords.lng]}
            zoom={15}
            style={{ width: '100%', height: '100%', minHeight: 320 }}
            scrollWheelZoom
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapController coords={coords} />
            <ClickHandler onPlace={setCoords} />
            <DraggableMarker coords={coords} onChange={setCoords} />
          </MapContainer>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 shrink-0">
          <div className="flex items-center justify-between">
            {/* Coordinates display */}
            <div className="flex items-center gap-4">
              <div className="text-xs text-gray-500 font-mono bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                <span className="text-gray-400">Lat</span>{' '}
                <span className="font-semibold text-gray-800">{coords.lat.toFixed(6)}</span>
                {'  '}
                <span className="text-gray-400">Lng</span>{' '}
                <span className="font-semibold text-gray-800">{coords.lng.toFixed(6)}</span>
              </div>
              <button
                onClick={openInGoogleMaps}
                className="text-xs text-primary-700 font-semibold hover:text-primary-900 flex items-center gap-1"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
                Verify in Google Maps
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100 transition">
                Cancel
              </button>
              <button
                onClick={() => onSave(coords.lat, coords.lng)}
                disabled={isSaving}
                className="flex items-center gap-2 bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition disabled:opacity-60"
              >
                {isSaving && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                Save Location
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
