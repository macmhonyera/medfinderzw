// ─── Auth ─────────────────────────────────────────────────────────────────────

export type Role = 'PATIENT' | 'PHARMACIST' | 'ADMIN';

export interface User {
  id:          string;
  email:       string;
  firstName:   string;
  lastName:    string;
  phone:       string | null;
  role:        Role;
  createdAt:   string;
  lastLoginAt: string | null;
}

// Backend sends access_token; we normalise to `token` in the service layer
export interface AuthResponse {
  token: string;
  user:  User;
}

// ─── AI drug suggestion ───────────────────────────────────────────────────────

export interface DrugSuggestionResult {
  drugs:  string[];  // generic drug names to search for
  advice: string;    // one-line pharmacist note
}

// ─── Drug catalogue ───────────────────────────────────────────────────────────

export interface DrugCatalogEntry {
  id:                   string;
  name:                 string;
  category:             string;
  requiresPrescription: boolean;
  isControlled:         boolean;
  isOnZimEML:           boolean;
  aliases: { name: string; type: string }[];
  _count:  { inventory: number };
}

export interface DrugCatalogPage {
  items: DrugCatalogEntry[];
  meta: {
    total:      number;
    page:       number;
    limit:      number;
    totalPages: number;
  };
}

// ─── Autocomplete ─────────────────────────────────────────────────────────────

export interface AutocompleteResult {
  drugId:   string;
  name:     string;
  category: string;
  /** Non-null when the matched token is a brand/alias — contains the generic drug name. */
  aliasOf:  string | null;
}

// ─── Pharmacy map types ───────────────────────────────────────────────────────

export interface PharmacyBranch {
  id:          string;
  name:        string;
  address:     string;
  city:        string;
  suburb:      string | null;
  latitude:    number;
  longitude:   number;
  phone:       string;
  isVerified:  boolean;
  isOpen24h:   boolean;
  openingTime: string;
  closingTime: string;
}

export interface Pharmacy {
  id:       string;
  name:     string;
  branches: PharmacyBranch[];
}

// ─── Search ───────────────────────────────────────────────────────────────────

export interface DrugSearchResult {
  // Branch
  branchId:        string;
  branchName:      string;
  address:         string;
  suburb:          string | null;
  city:            string;
  latitude:        number;
  longitude:       number;
  phone:           string;
  whatsapp:        string | null;
  openingTime:     string;
  closingTime:     string;
  isOpen24h:       boolean;
  isVerified:      boolean;
  // Parent pharmacy
  pharmacyId:      string;
  pharmacyName:    string;
  // Drug
  drugId:          string;
  drugName:        string;
  category:        string;
  aliasNames:      string[];
  requiresPrescription: boolean;
  isControlled:    boolean;
  // Inventory
  inventoryItemId: string;
  brandName:       string | null;
  form:            string;   // e.g. "CAPSULE"
  strength:        string;   // e.g. "500mg"
  packSize:        number;
  unit:            string;   // e.g. "caps"
  pricePerPack:    string;   // Decimal serialised as string
  pricePerUnit:    string | null;
  quantityPacks:   number;
  inStock:         boolean;
  // Payment & insurance
  paymentMethods:      string[];
  acceptedMedicalAids: string[];
  // Computed
  distanceKm:      number;
  relevanceScore:  number;
}

export interface DrugSuggestion {
  drugId:      string;
  drugName:    string;
  category:    string;
  matchReason: 'name' | 'alias' | 'category';
}

export interface SearchResponse {
  results:     DrugSearchResult[];
  totalFound:  number;
  parsedQuery: {
    original:     string;
    namePart:     string;
    strengthHint: string | null;
    formHint:     string | null;
  };
  suggestions?:           DrugSuggestion[];
  outOfStockNearbyCount?: number;
}

export type SearchSortBy = 'relevance' | 'distance' | 'price' | 'name';

// ─── Multi-drug search ────────────────────────────────────────────────────────

export interface MultiDrugBranchResult {
  branchId:    string;
  branchName:  string;
  pharmacyId:  string;
  pharmacyName: string;
  address:     string;
  suburb:      string | null;
  city:        string;
  latitude:    number;
  longitude:   number;
  phone:       string;
  whatsapp:    string | null;
  openingTime: string;
  closingTime: string;
  isOpen24h:   boolean;
  isVerified:  boolean;
  paymentMethods:      string[];
  acceptedMedicalAids: string[];
  distanceKm:  number;
  matchedDrugs:   DrugSearchResult[];
  missingDrugs:   string[];
  matchCount:     number;
  totalRequested: number;
}

export interface MultiDrugSearchResponse {
  results:           MultiDrugBranchResult[];
  fullyStockedCount: number;
  requestedDrugs:    string[];
}

export interface MultiSearchParams {
  drugs:   string[];
  lat:     number;
  lng:     number;
  radius?: number;
}

export interface SearchParams {
  query:        string;
  lat:          number;
  lng:          number;
  radius?:      number;
  sortBy?:      SearchSortBy;
  inStockOnly?: boolean;
  form?:        string;
  strength?:    string;
  city?:        string;
}

// ─── History & Favourites ─────────────────────────────────────────────────────

export interface SearchHistoryEntry {
  id:          string;
  userId:      string;
  query:       string;
  lat:         number;
  lng:         number;
  city:        string | null;
  resultCount: number;
  createdAt:   string;
}

export interface FavoriteBranch {
  id:        string;
  userId:    string;
  branchId:  string;
  notes:     string | null;
  createdAt: string;
  branch: {
    id:          string;
    name:        string;
    address:     string;
    city:        string;
    phone:       string;
    whatsapp:    string | null;
    isOpen24h:   boolean;
    openingTime: string;
    closingTime: string;
    isVerified:  boolean;
    pharmacy:    { name: string };
  };
}

// ─── Reservations ─────────────────────────────────────────────────────────────

// Must match the Prisma ReservationStatus enum in the backend exactly
export type ReservationStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'READY'
  | 'COLLECTED'
  | 'CANCELLED'
  | 'DECLINED'
  | 'EXPIRED';

export const RESERVATION_STATUS_LABEL: Record<ReservationStatus, string> = {
  PENDING:   'Pending',
  CONFIRMED: 'Confirmed',
  READY:     'Ready to collect',
  COLLECTED: 'Collected',
  CANCELLED: 'Cancelled',
  DECLINED:  'Declined',
  EXPIRED:   'Expired',
};

export interface Reservation {
  id:              string;
  userId:          string;
  branchId:        string;
  inventoryItemId: string;
  status:          ReservationStatus;
  quantityPacks:   number;
  priceSnapshot:   string;
  notes:           string | null;
  expiresAt:       string;
  createdAt:       string;
  branch: {
    name:     string;
    address:  string;
    city:     string;
    phone:    string;
    whatsapp: string | null;
    pharmacy: { name: string };
  };
  inventoryItem: {
    form:     string;
    strength: string;
    packSize: number;
    unit:     string;
    drug:     { name: string };
  };
}

// ─── Pharmacy Admin ───────────────────────────────────────────────────────────

export const DRUG_FORMS = [
  'TABLET', 'CAPSULE', 'SYRUP', 'SUSPENSION', 'INJECTION',
  'CREAM', 'OINTMENT', 'EYE_DROPS', 'EAR_DROPS', 'NASAL_SPRAY',
  'INHALER', 'SUPPOSITORY', 'PATCH', 'POWDER', 'LOZENGE', 'GEL', 'OTHER',
] as const;
export type DrugForm = typeof DRUG_FORMS[number];

export interface DrugCatalogItem {
  id:                   string;
  name:                 string;
  category:             string;
  requiresPrescription: boolean;
  isControlled:         boolean;
}

export interface InventoryItemFull {
  id:            string;
  branchId:      string;
  drugId:        string;
  brandName:     string | null;
  form:          DrugForm;
  strength:      string;
  packSize:      number;
  unit:          string;
  pricePerPack:  string;   // Decimal serialised as string
  pricePerUnit:  string | null;
  quantityPacks: number;
  inStock:       boolean;
  isActive:      boolean;
  expiryYear:    number | null;
  expiryMonth:   number | null;
  updatedBy:     string | null;
  updatedAt:     string;
  drug: {
    name:                 string;
    category:             string;
    requiresPrescription: boolean;
    isControlled:         boolean;
  };
}

export interface MyBranch {
  id:       string;
  name:     string;
  address:  string;
  city:     string;
  phone:    string;
  isActive: boolean;
}

export interface MyPharmacy {
  id:       string;
  name:     string;
  isOwner:  boolean;
  branches: MyBranch[];
}
