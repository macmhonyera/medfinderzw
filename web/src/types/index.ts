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

export interface AuthResponse {
  token: string;
  user:  User;
}

// ─── Pharmacy ─────────────────────────────────────────────────────────────────

export interface MyBranch {
  id:          string;
  name:        string;
  address:     string;
  suburb:      string | null;
  city:        string;
  latitude:    number;
  longitude:   number;
  phone:       string;
  whatsapp:    string | null;
  email:       string | null;
  openingTime: string;
  closingTime: string;
  isOpen24h:   boolean;
  isActive:    boolean;
  webhookKey:  string | null;
  paymentMethods:      string[];
  acceptedMedicalAids: string[];
}

export interface MyPharmacy {
  id:              string;
  name:            string;
  legalName:       string | null;
  description:     string | null;
  logoUrl:         string | null;
  website:         string | null;
  isOwner:         boolean;
  branches:        MyBranch[];
}

export interface PendingPharmacy {
  id:              string;
  name:            string;
  legalName:       string | null;
  description:     string | null;
  registrationNote: string | null;
  createdAt:       string;
  branches:        { id: string; name: string; city: string; address: string; phone: string }[];
  staff:           { isOwner: boolean; user: { id: string; firstName: string; lastName: string; email: string } }[];
}

// ─── Inventory ────────────────────────────────────────────────────────────────

export const DRUG_FORMS = [
  'TABLET','CAPSULE','SYRUP','SUSPENSION','INJECTION',
  'CREAM','OINTMENT','EYE_DROPS','EAR_DROPS','NASAL_SPRAY',
  'INHALER','SUPPOSITORY','PATCH','POWDER','LOZENGE','GEL','OTHER',
] as const;
export type DrugForm = typeof DRUG_FORMS[number];

export interface DrugCatalogItem {
  id:                   string;
  name:                 string;
  category:             string;
  requiresPrescription: boolean;
  isControlled:         boolean;
}

export interface InventoryItem {
  id:            string;
  branchId:      string;
  drugId:        string;
  brandName:     string | null;
  form:          DrugForm;
  strength:      string;
  packSize:      number;
  unit:          string;
  pricePerPack:  string;
  pricePerUnit:  string | null;
  quantityPacks: number;
  inStock:       boolean;
  isActive:      boolean;
  expiryYear:    number | null;
  expiryMonth:   number | null;
  updatedAt:     string;
  drug: {
    name:                 string;
    category:             string;
    requiresPrescription: boolean;
    isControlled:         boolean;
  };
}

export interface UpsertInventoryPayload {
  drugId:        string;
  brandName?:    string;
  form:          DrugForm;
  strength:      string;
  packSize:      number;
  unit:          string;
  pricePerPack:  number;
  quantityPacks: number;
  inStock:       boolean;
  expiryYear?:   number;
  expiryMonth?:  number;
  reason?:       string;
}

// ─── Reservations ─────────────────────────────────────────────────────────────

export type ReservationStatus =
  | 'PENDING' | 'CONFIRMED' | 'READY' | 'COLLECTED'
  | 'CANCELLED' | 'DECLINED' | 'EXPIRED' | 'NO_SHOW';

export const STATUS_LABELS: Record<ReservationStatus, string> = {
  PENDING:   'Pending',
  CONFIRMED: 'Confirmed',
  READY:     'Ready',
  COLLECTED: 'Collected',
  CANCELLED: 'Cancelled',
  DECLINED:  'Declined',
  EXPIRED:   'Expired',
  NO_SHOW:   'No Show',
};

export const STATUS_COLORS: Record<ReservationStatus, string> = {
  PENDING:   'bg-yellow-100 text-yellow-800 border-yellow-200',
  CONFIRMED: 'bg-blue-100 text-blue-800 border-blue-200',
  READY:     'bg-green-100 text-green-800 border-green-200',
  COLLECTED: 'bg-gray-100 text-gray-600 border-gray-200',
  CANCELLED: 'bg-red-50 text-red-600 border-red-200',
  DECLINED:  'bg-red-100 text-red-800 border-red-200',
  EXPIRED:   'bg-gray-100 text-gray-500 border-gray-200',
  NO_SHOW:   'bg-orange-100 text-orange-800 border-orange-200',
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
  user: {
    firstName: string;
    lastName:  string;
    phone:     string | null;
    email:     string;
  };
  branch: {
    name:     string;
    address:  string;
    city:     string;
    phone:    string;
    pharmacy: { name: string };
  };
  inventoryItem: {
    form:     string;
    strength: string;
    packSize: number;
    unit:     string;
    drug:     { name: string };
  };
  response?: {
    action:  string;
    message: string | null;
  } | null;
}
