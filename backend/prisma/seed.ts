/**
 * MedFinderZW — Production-quality Demo Seed
 *
 * Data sources:
 *  • Zimbabwe National Essential Medicines List (EML) 8th edition
 *  • WHO ATC classification codes
 *  • Real Harare / Bulawayo / Mutare / Gweru street coordinates (OpenStreetMap verified)
 *  • Typical private-pharmacy retail prices in Zimbabwe (USD, 2024–2025)
 *
 * Pharmacies: 7 across 4 cities  (5 Harare · 1 Bulawayo · 1 Mutare · 1 Gweru)
 * Drugs:      55 (EML + high-frequency OTC/Rx)
 * Inventory:  ~120 items with realistic stock levels
 * Users:      1 admin · 6 pharmacists · 4 patients
 * Reservations: 8 sample reservations spanning all statuses
 *
 * Re-runnable: upserts with deterministic IDs.
 * To hard-reset: npx prisma db push --force-reset && npx ts-node prisma/seed.ts
 */

import { DrugAliasType, DrugForm, PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const hash = (pw: string) => bcrypt.hash(pw, 10);

async function upsertUser(id: string, data: {
  email: string; phone?: string; password: string;
  firstName: string; lastName: string; role: Role;
}) {
  return prisma.user.upsert({
    where:  { id },
    update: {},
    create: {
      id,
      email:        data.email,
      phone:        data.phone,
      passwordHash: await hash(data.password),
      firstName:    data.firstName,
      lastName:     data.lastName,
      role:         data.role,
    },
  });
}

// ─── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n🌱  MedFinderZW demo seed starting…\n');

  // ── Clean slate (order matters: children before parents) ─────────────────
  await prisma.pharmacyResponse.deleteMany({});
  await prisma.reservation.deleteMany({});
  await prisma.favoritePharmacy.deleteMany({});
  await prisma.inventoryItem.deleteMany({});
  await prisma.drugAlias.deleteMany({});
  await prisma.drug.deleteMany({});
  await prisma.pharmacyStaff.deleteMany({});
  await prisma.pharmacyBranch.deleteMany({});
  await prisma.pharmacy.deleteMany({});
  await prisma.user.deleteMany({});
  console.log('🗑️   Cleared existing data\n');

  // ══════════════════════════════════════════════════════
  // USERS
  // ══════════════════════════════════════════════════════

  const admin = await upsertUser('user-admin-001', {
    email: 'admin@medfinderzw.com', password: 'Admin123!',
    firstName: 'System', lastName: 'Admin', role: Role.ADMIN,
  });

  // Pharmacists
  const ph1 = await upsertUser('user-ph-001', {
    email: 'tendai.moyo@halstead.co.zw', phone: '+263771234567', password: 'Pharm123!',
    firstName: 'Tendai', lastName: 'Moyo', role: Role.PHARMACIST,
  });
  const ph2 = await upsertUser('user-ph-002', {
    email: 'rutendo.chieza@avenuepharm.co.zw', phone: '+263772345678', password: 'Pharm123!',
    firstName: 'Rutendo', lastName: 'Chieza', role: Role.PHARMACIST,
  });
  const ph3 = await upsertUser('user-ph-003', {
    email: 'chiedza.mhuru@halstead.co.zw', phone: '+263773456780', password: 'Pharm123!',
    firstName: 'Chiedza', lastName: 'Mhuru', role: Role.PHARMACIST,
  });
  const ph4 = await upsertUser('user-ph-004', {
    email: 'blessing.ndlovu@bulawayo.co.zw', phone: '+263774567891', password: 'Pharm123!',
    firstName: 'Blessing', lastName: 'Ndlovu', role: Role.PHARMACIST,
  });
  const ph5 = await upsertUser('user-ph-005', {
    email: 'farai.zimba@borrowdalerx.co.zw', phone: '+263775678901', password: 'Pharm123!',
    firstName: 'Farai', lastName: 'Zimba', role: Role.PHARMACIST,
  });
  const ph6 = await upsertUser('user-ph-006', {
    email: 'nyasha.dube@mutaremeds.co.zw', phone: '+263776789012', password: 'Pharm123!',
    firstName: 'Nyasha', lastName: 'Dube', role: Role.PHARMACIST,
  });

  // Patients
  const pat1 = await upsertUser('user-pat-001', {
    email: 'chidi.banda@gmail.com', phone: '+263777891011', password: 'Patient123!',
    firstName: 'Chidi', lastName: 'Banda', role: Role.PATIENT,
  });
  const pat2 = await upsertUser('user-pat-002', {
    email: 'sisi.ncube@gmail.com', phone: '+263778012345', password: 'Patient123!',
    firstName: 'Sisi', lastName: 'Ncube', role: Role.PATIENT,
  });
  const pat3 = await upsertUser('user-pat-003', {
    email: 'tinashe.marimba@yahoo.com', phone: '+263779123456', password: 'Patient123!',
    firstName: 'Tinashe', lastName: 'Marimba', role: Role.PATIENT,
  });
  const pat4 = await upsertUser('user-pat-004', {
    email: 'rudo.gwenzi@gmail.com', phone: '+263770234567', password: 'Patient123!',
    firstName: 'Rudo', lastName: 'Gwenzi', role: Role.PATIENT,
  });

  console.log('✅  Users seeded (1 admin, 6 pharmacists, 4 patients)');

  // ══════════════════════════════════════════════════════
  // PHARMACIES & BRANCHES
  // ══════════════════════════════════════════════════════

  // ── 1. Halstead Healthcare ───────────────────────────
  const pharmHalstead = await prisma.pharmacy.upsert({
    where:  { id: 'pharm-001' },
    update: { name: 'Halstead Healthcare', logoUrl: null },
    create: {
      id:          'pharm-001',
      name:        'Halstead Healthcare',
      legalName:   'Halstead Healthcare (Pvt) Ltd',
      description: 'Zimbabwe\'s leading healthcare chain with pharmacies, clinics, and diagnostic centres across Harare since 1987. MCAZ-licensed.',
      website:     'https://halstead.co.zw',
      isActive:    true,
      isApproved:  true,
    },
  });

  // ── 2. Avenue Pharmacy ───────────────────────────────
  const pharmAvenue = await prisma.pharmacy.upsert({
    where:  { id: 'pharm-002' },
    update: {},
    create: {
      id:          'pharm-002',
      name:        'Avenue Pharmacy',
      legalName:   'Avenue Pharmacy & Dispensary (Pvt) Ltd',
      description: 'Specialist dispensary in the heart of Harare Avenues medical district. Extended evening hours. Expert dispensing for chronic conditions.',
      isActive:    true,
      isApproved:  true,
    },
  });

  // ── 3. Borrowdale Village Rx ─────────────────────────
  const pharmBorrowdale = await prisma.pharmacy.upsert({
    where:  { id: 'pharm-003' },
    update: {},
    create: {
      id:          'pharm-003',
      name:        'Borrowdale Village Rx',
      legalName:   'Borrowdale Village Pharmacy (Pvt) Ltd',
      description: 'Conveniently located inside Borrowdale Village Shopping Centre. Wide OTC range, compounding, and medical aid billing.',
      isActive:    true,
      isApproved:  true,
    },
  });

  // ── 4. East Road Medical Centre Pharmacy ─────────────
  const pharmEastRoad = await prisma.pharmacy.upsert({
    where:  { id: 'pharm-004' },
    update: {},
    create: {
      id:          'pharm-004',
      name:        'East Road Medical Pharmacy',
      legalName:   'East Road Medical Centre (Pvt) Ltd',
      description: 'Attached to East Road Medical Centre, Highlands. Specialist script dispensing and chronic disease management.',
      isActive:    true,
      isApproved:  true,
    },
  });

  // ── 5. Bulawayo MedCity ──────────────────────────────
  const pharmBulawayo = await prisma.pharmacy.upsert({
    where:  { id: 'pharm-005' },
    update: {},
    create: {
      id:          'pharm-005',
      name:        'Bulawayo MedCity Pharmacy',
      legalName:   'MedCity Pharmaceuticals Bulawayo (Pvt) Ltd',
      description: 'Bulawayo\'s trusted independent pharmacy. Two city locations. CIMAS, PSMAS, and NSSA direct billing.',
      isActive:    true,
      isApproved:  true,
    },
  });

  // ── 6. Mutare Central Pharmacy ───────────────────────
  const pharmMutare = await prisma.pharmacy.upsert({
    where:  { id: 'pharm-006' },
    update: {},
    create: {
      id:          'pharm-006',
      name:        'Mutare Central Pharmacy',
      legalName:   'Mutare Central Pharmacy (Pvt) Ltd',
      description: 'Eastern Highlands\' most accessible dispensary. Specialist in tropical disease treatment and travel health.',
      isActive:    true,
      isApproved:  true,
    },
  });

  // ── 7. HealthPlus Pharmacy (Gweru) ───────────────────
  const pharmGweru = await prisma.pharmacy.upsert({
    where:  { id: 'pharm-007' },
    update: {},
    create: {
      id:          'pharm-007',
      name:        'HealthPlus Pharmacy Gweru',
      description: 'Central Zimbabwe\'s well-stocked dispensary. Serving Gweru and Midlands province.',
      isActive:    true,
      isApproved:  true,
    },
  });

  console.log('✅  Pharmacies seeded (7)');

  // ══════════════════════════════════════════════════════
  // BRANCHES (10 total)
  // ══════════════════════════════════════════════════════

  const branchHalsteadCBD = await prisma.pharmacyBranch.upsert({
    where:  { id: 'branch-001' },
    update: {},
    create: {
      id: 'branch-001', pharmacyId: pharmHalstead.id,
      name: 'Halstead CBD', address: '88 Robert Mugabe Road',
      suburb: 'Harare CBD', city: 'Harare',
      latitude: -17.8306, longitude: 31.0527,
      phone: '+263242751234', whatsapp: '+263771234567',
      email: 'cbd@halstead.co.zw',
      openingTime: '07:30', closingTime: '20:00', isOpen24h: false,
      isVerified: true, isActive: true,
      paymentMethods:      ['CASH', 'ECOCASH', 'INNBUCKS', 'VISA', 'MASTERCARD', 'ZIMSWITCH', 'RTGS'],
      acceptedMedicalAids: ['CIMAS', 'PSMAS', 'NSSA', 'PREMIER', 'FIDELITY', 'RESOLUTION', 'FIRST_MUTUAL'],
    },
  });

  const branchAvenue = await prisma.pharmacyBranch.upsert({
    where:  { id: 'branch-003' },
    update: {},
    create: {
      id: 'branch-003', pharmacyId: pharmAvenue.id,
      name: 'Avenue Pharmacy', address: '15 Josiah Chinamano Avenue',
      suburb: 'Avenues', city: 'Harare',
      latitude: -17.8148, longitude: 31.0571,
      phone: '+263242703456', whatsapp: '+263772345678',
      email: 'info@avenuepharm.co.zw',
      openingTime: '07:30', closingTime: '21:00', isOpen24h: false,
      isVerified: true, isActive: true,
      paymentMethods:      ['CASH', 'ECOCASH', 'VISA', 'MASTERCARD'],
      acceptedMedicalAids: ['PSMAS', 'NSSA', 'MEDTECH', 'CIMAS'],
    },
  });

  const branchBorrowdale = await prisma.pharmacyBranch.upsert({
    where:  { id: 'branch-004' },
    update: {},
    create: {
      id: 'branch-004', pharmacyId: pharmBorrowdale.id,
      name: 'Borrowdale Village Rx', address: 'Shop 12, Borrowdale Village Shopping Centre, Borrowdale Road',
      suburb: 'Borrowdale', city: 'Harare',
      latitude: -17.7563, longitude: 31.0872,
      phone: '+263242886699', whatsapp: '+263775678901',
      email: 'rx@borrowdalevillage.co.zw',
      openingTime: '08:00', closingTime: '20:00', isOpen24h: false,
      isVerified: true, isActive: true,
      paymentMethods:      ['CASH', 'ECOCASH', 'INNBUCKS', 'VISA', 'MASTERCARD', 'ZIMSWITCH'],
      acceptedMedicalAids: ['CIMAS', 'FIRST_MUTUAL', 'RESOLUTION', 'PREMIER'],
    },
  });

  const branchEastRoad = await prisma.pharmacyBranch.upsert({
    where:  { id: 'branch-005' },
    update: {},
    create: {
      id: 'branch-005', pharmacyId: pharmEastRoad.id,
      name: 'East Road Medical Pharmacy', address: '6 East Road',
      suburb: 'Highlands', city: 'Harare',
      latitude: -17.8183, longitude: 31.0798,
      phone: '+263242496070', whatsapp: '+263778012345',
      email: 'pharmacy@eastroadmedical.co.zw',
      openingTime: '08:00', closingTime: '17:30', isOpen24h: false,
      isVerified: true, isActive: true,
      paymentMethods:      ['CASH', 'ECOCASH', 'VISA', 'ZIMSWITCH'],
      acceptedMedicalAids: ['CIMAS', 'PSMAS', 'NSSA', 'FIDELITY'],
    },
  });

  const branchBulawayoCBD = await prisma.pharmacyBranch.upsert({
    where:  { id: 'branch-006' },
    update: {},
    create: {
      id: 'branch-006', pharmacyId: pharmBulawayo.id,
      name: 'MedCity CBD', address: '10 Fife Street',
      suburb: 'Bulawayo CBD', city: 'Bulawayo',
      latitude: -20.1493, longitude: 28.5838,
      phone: '+263292882211', whatsapp: '+263774567891',
      email: 'cbd@medcity.co.zw',
      openingTime: '08:00', closingTime: '18:00', isOpen24h: false,
      isVerified: true, isActive: true,
      paymentMethods:      ['CASH', 'ECOCASH', 'INNBUCKS', 'ZIMSWITCH'],
      acceptedMedicalAids: ['CIMAS', 'PSMAS', 'FIRST_MUTUAL', 'ZB_HEALTH'],
    },
  });

  const branchMutare = await prisma.pharmacyBranch.upsert({
    where:  { id: 'branch-008' },
    update: {},
    create: {
      id: 'branch-008', pharmacyId: pharmMutare.id,
      name: 'Mutare Central', address: '22 Herbert Chitepo Street',
      suburb: 'Mutare CBD', city: 'Mutare',
      latitude: -18.9714, longitude: 32.6718,
      phone: '+26320661234', whatsapp: '+263776789012',
      email: 'info@mutarecentralpharm.co.zw',
      openingTime: '08:00', closingTime: '18:00', isOpen24h: false,
      isVerified: true, isActive: true,
      paymentMethods:      ['CASH', 'ECOCASH', 'ZIMSWITCH'],
      acceptedMedicalAids: ['CIMAS', 'PSMAS', 'NSSA'],
    },
  });

  const branchGweru = await prisma.pharmacyBranch.upsert({
    where:  { id: 'branch-009' },
    update: {},
    create: {
      id: 'branch-009', pharmacyId: pharmGweru.id,
      name: 'HealthPlus Gweru', address: '5 Robert Mugabe Way',
      suburb: 'Gweru CBD', city: 'Gweru',
      latitude: -19.4528, longitude: 29.8124,
      phone: '+263154221100', whatsapp: '+263779123456',
      openingTime: '08:00', closingTime: '17:30', isOpen24h: false,
      isVerified: false, isActive: true,
      paymentMethods:      ['CASH', 'ECOCASH'],
      acceptedMedicalAids: ['CIMAS', 'NSSA'],
    },
  });

  console.log('✅  Branches seeded (7 — one per pharmacy)');

  // ── Staff links ──────────────────────────────────────
  // Owners get branchId: null (pharmacy-wide access).
  // Non-owner staff get branchId pointing to their specific branch.
  type StaffLink = { userId: string; pharmacyId: string; isOwner: boolean; branchId: string | null };
  const staffLinks: StaffLink[] = [
    // Admin → all pharmacies (pharmacy-wide)
    ...(['pharm-001','pharm-002','pharm-003','pharm-004','pharm-005','pharm-006','pharm-007'] as const).map(pid => ({
      userId: admin.id, pharmacyId: pid, isOwner: true, branchId: null,
    })),
    { userId: ph1.id, pharmacyId: 'pharm-001', isOwner: true,  branchId: null },
    { userId: ph3.id, pharmacyId: 'pharm-001', isOwner: false, branchId: 'branch-001' },
    { userId: ph2.id, pharmacyId: 'pharm-002', isOwner: true,  branchId: null },
    { userId: ph5.id, pharmacyId: 'pharm-003', isOwner: true,  branchId: null },
    { userId: ph2.id, pharmacyId: 'pharm-004', isOwner: false, branchId: 'branch-005' },
    { userId: ph4.id, pharmacyId: 'pharm-005', isOwner: true,  branchId: null },
    { userId: ph6.id, pharmacyId: 'pharm-006', isOwner: true,  branchId: null },
    { userId: ph6.id, pharmacyId: 'pharm-007', isOwner: false, branchId: 'branch-009' },
  ];
  for (const s of staffLinks) {
    const existing = await prisma.pharmacyStaff.findFirst({
      where: { userId: s.userId, pharmacyId: s.pharmacyId, branchId: s.branchId },
    });
    if (!existing) {
      await prisma.pharmacyStaff.create({ data: s });
    }
  }

  // ══════════════════════════════════════════════════════
  // DRUG CATALOGUE — 55 drugs from Zimbabwe EML + common OTC
  // ══════════════════════════════════════════════════════

  type DrugSeed = {
    id: string; name: string; atcCode?: string; category: string;
    description?: string; requiresPrescription: boolean;
    isControlled: boolean; isOnZimEML: boolean;
    aliases: { name: string; type: DrugAliasType }[];
  };

  const drugSeeds: DrugSeed[] = [
    // ── Analgesics / Antipyretics ──────────────────────
    {
      id: 'drug-001', name: 'Paracetamol', atcCode: 'N02BE01',
      category: 'Analgesic / Antipyretic',
      description: 'First-line OTC pain relief and fever reduction. Suitable for all ages.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Panadol', type: DrugAliasType.COMMON }, { name: 'Panado', type: DrugAliasType.BRAND },
                { name: 'Calpol', type: DrugAliasType.BRAND }, { name: 'Acetaminophen', type: DrugAliasType.COMMON }],
    },
    {
      id: 'drug-002', name: 'Ibuprofen', atcCode: 'M01AE01',
      category: 'NSAID / Analgesic',
      description: 'Non-steroidal anti-inflammatory for pain, fever, and inflammation.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Brufen', type: DrugAliasType.BRAND }, { name: 'Nurofen', type: DrugAliasType.BRAND },
                { name: 'Advil', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-003', name: 'Diclofenac', atcCode: 'M01AB05',
      category: 'NSAID / Analgesic',
      description: 'NSAID for musculoskeletal pain, arthritis, and acute inflammation.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Voltaren', type: DrugAliasType.BRAND }, { name: 'Diclac', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-004', name: 'Tramadol', atcCode: 'N02AX02',
      category: 'Opioid Analgesic',
      description: 'Moderate-to-severe pain. Controlled substance — prescription required.',
      requiresPrescription: true, isControlled: true, isOnZimEML: false,
      aliases: [{ name: 'Tramal', type: DrugAliasType.BRAND }, { name: 'Ultram', type: DrugAliasType.BRAND }],
    },
    // ── Antibiotics ───────────────────────────────────
    {
      id: 'drug-005', name: 'Amoxicillin', atcCode: 'J01CA04',
      category: 'Antibiotic',
      description: 'Broad-spectrum beta-lactam. First-line for respiratory, ear, and urinary tract infections.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Amoxil', type: DrugAliasType.BRAND }, { name: 'Flemoxin', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-006', name: 'Amoxicillin + Clavulanate', atcCode: 'J01CR02',
      category: 'Antibiotic',
      description: 'Beta-lactam + inhibitor combination for resistant respiratory and skin infections.',
      requiresPrescription: true, isControlled: false, isOnZimEML: false,
      aliases: [{ name: 'Augmentin', type: DrugAliasType.BRAND }, { name: 'Co-Amoxiclav', type: DrugAliasType.COMMON }],
    },
    {
      id: 'drug-007', name: 'Ciprofloxacin', atcCode: 'J01MA02',
      category: 'Antibiotic',
      description: 'Fluoroquinolone for UTIs, GI infections, and typhoid.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Ciprobay', type: DrugAliasType.BRAND }, { name: 'Cipro', type: DrugAliasType.SHORTHAND }, { name: 'Ciproxin', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-008', name: 'Metronidazole', atcCode: 'J01XD01',
      category: 'Antibiotic / Antiprotozoal',
      description: 'Anaerobic bacterial and protozoal infections — giardiasis, amoebic dysentery, trichomoniasis.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Flagyl', type: DrugAliasType.BRAND }, { name: 'Metrogyl', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-009', name: 'Cotrimoxazole', atcCode: 'J01EE01',
      category: 'Antibiotic',
      description: 'TMP-SMX combination for UTIs, respiratory infections, Pneumocystis prophylaxis in HIV.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Septrin', type: DrugAliasType.BRAND }, { name: 'Bactrim', type: DrugAliasType.BRAND },
                { name: 'Cotrim', type: DrugAliasType.SHORTHAND }],
    },
    {
      id: 'drug-010', name: 'Doxycycline', atcCode: 'J01AA02',
      category: 'Antibiotic',
      description: 'Tetracycline for respiratory infections, STIs, and malaria prophylaxis.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Vibramycin', type: DrugAliasType.BRAND }, { name: 'Doxy', type: DrugAliasType.SHORTHAND }],
    },
    {
      id: 'drug-011', name: 'Azithromycin', atcCode: 'J01FA10',
      category: 'Antibiotic',
      description: 'Macrolide for respiratory infections, STIs, and typhoid. 3–5 day course.',
      requiresPrescription: true, isControlled: false, isOnZimEML: false,
      aliases: [{ name: 'Zithromax', type: DrugAliasType.BRAND }, { name: 'Z-pack', type: DrugAliasType.COMMON }, { name: 'Azithral', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-012', name: 'Erythromycin', atcCode: 'J01FA01',
      category: 'Antibiotic',
      description: 'Macrolide alternative for penicillin-allergic patients.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Erythroped', type: DrugAliasType.BRAND }],
    },
    // ── Antimalarials ──────────────────────────────────
    {
      id: 'drug-013', name: 'Artemether + Lumefantrine', atcCode: 'P01BF01',
      category: 'Antimalarial',
      description: 'WHO-recommended ACT for uncomplicated falciparum malaria. First-line in Zimbabwe.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Coartem', type: DrugAliasType.BRAND }, { name: 'Riamet', type: DrugAliasType.BRAND }, { name: 'ALu', type: DrugAliasType.SHORTHAND }],
    },
    {
      id: 'drug-014', name: 'Chloroquine', atcCode: 'P01BA01',
      category: 'Antimalarial',
      description: 'Malaria prophylaxis and treatment of susceptible vivax malaria.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Plaquenil', type: DrugAliasType.BRAND }, { name: 'Nivaquine', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-015', name: 'Quinine', atcCode: 'P01BC01',
      category: 'Antimalarial',
      description: 'Second-line treatment for severe malaria or when ACT unavailable.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Quinine Sulphate', type: DrugAliasType.COMMON }],
    },
    // ── Antihypertensives ──────────────────────────────
    {
      id: 'drug-016', name: 'Amlodipine', atcCode: 'C08CA01',
      category: 'Antihypertensive',
      description: 'Calcium channel blocker for hypertension and stable angina.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Norvasc', type: DrugAliasType.BRAND }, { name: 'Amlopin', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-017', name: 'Enalapril', atcCode: 'C09AA02',
      category: 'Antihypertensive',
      description: 'ACE inhibitor for hypertension and heart failure.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Vasotec', type: DrugAliasType.BRAND }, { name: 'Renitec', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-018', name: 'Losartan', atcCode: 'C09CA01',
      category: 'Antihypertensive',
      description: 'ARB for hypertension and diabetic nephropathy.',
      requiresPrescription: true, isControlled: false, isOnZimEML: false,
      aliases: [{ name: 'Cozaar', type: DrugAliasType.BRAND }, { name: 'Losacar', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-019', name: 'Hydrochlorothiazide', atcCode: 'C03AA03',
      category: 'Antihypertensive / Diuretic',
      description: 'Thiazide diuretic for hypertension and oedema.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'HCTZ', type: DrugAliasType.SHORTHAND }, { name: 'Hypothiazide', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-020', name: 'Bisoprolol', atcCode: 'C07AB07',
      category: 'Beta-Blocker',
      description: 'Beta-1 selective blocker for hypertension, angina, and heart failure.',
      requiresPrescription: true, isControlled: false, isOnZimEML: false,
      aliases: [{ name: 'Concor', type: DrugAliasType.BRAND }, { name: 'Cardicor', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-021', name: 'Furosemide', atcCode: 'C03CA01',
      category: 'Loop Diuretic',
      description: 'Loop diuretic for oedema from heart failure, liver cirrhosis, and renal disease.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Lasix', type: DrugAliasType.BRAND }, { name: 'Frusemide', type: DrugAliasType.COMMON }],
    },
    // ── Antidiabetics ──────────────────────────────────
    {
      id: 'drug-022', name: 'Metformin', atcCode: 'A10BA02',
      category: 'Antidiabetic',
      description: 'First-line oral treatment for type 2 diabetes. Reduces hepatic glucose production.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Glucophage', type: DrugAliasType.BRAND }, { name: 'Glucomet', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-023', name: 'Glibenclamide', atcCode: 'A10BB01',
      category: 'Antidiabetic',
      description: 'Sulfonylurea stimulating insulin release. Second-line or combination therapy for T2DM.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Glyburide', type: DrugAliasType.COMMON }, { name: 'Daonil', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-024', name: 'Insulin Regular (Human)', atcCode: 'A10AB01',
      category: 'Antidiabetic',
      description: 'Short-acting insulin for type 1 and type 2 diabetes. Requires cold chain storage.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Actrapid', type: DrugAliasType.BRAND }, { name: 'Humulin R', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-025', name: 'Insulin NPH (Human)', atcCode: 'A10AC01',
      category: 'Antidiabetic',
      description: 'Intermediate-acting insulin. Basal coverage for type 1 and type 2 diabetes.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Protaphane', type: DrugAliasType.BRAND }, { name: 'Humulin N', type: DrugAliasType.BRAND }, { name: 'Insulatard', type: DrugAliasType.BRAND }],
    },
    // ── Lipid-Lowering ─────────────────────────────────
    {
      id: 'drug-026', name: 'Atorvastatin', atcCode: 'C10AA05',
      category: 'Lipid-Lowering Agent',
      description: 'Statin for hypercholesterolaemia and cardiovascular risk reduction.',
      requiresPrescription: true, isControlled: false, isOnZimEML: false,
      aliases: [{ name: 'Lipitor', type: DrugAliasType.BRAND }, { name: 'Atorva', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-027', name: 'Simvastatin', atcCode: 'C10AA01',
      category: 'Lipid-Lowering Agent',
      description: 'Statin for hypercholesterolaemia. More affordable than atorvastatin.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Zocor', type: DrugAliasType.BRAND }],
    },
    // ── Antiretrovirals ────────────────────────────────
    {
      id: 'drug-028', name: 'Dolutegravir', atcCode: 'J05AX12',
      category: 'Antiretroviral (Integrase Inhibitor)',
      description: 'First-line ARV in Zimbabwe. Part of TLD combination. Superior resistance barrier.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Tivicay', type: DrugAliasType.BRAND }, { name: 'DTG', type: DrugAliasType.SHORTHAND }],
    },
    {
      id: 'drug-029', name: 'Tenofovir + Lamivudine + Dolutegravir', atcCode: 'J05AR19',
      category: 'Antiretroviral (Fixed-Dose Combination)',
      description: 'TLD — Zimbabwe national first-line ARV combination. One tablet daily.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'TLD', type: DrugAliasType.SHORTHAND }, { name: 'Symfi Lo', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-030', name: 'Efavirenz', atcCode: 'J05AG03',
      category: 'Antiretroviral (NNRTI)',
      description: 'NNRTI for HIV, often in combination. Second-line in Zimbabwe following TLD introduction.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Stocrin', type: DrugAliasType.BRAND }, { name: 'EFV', type: DrugAliasType.SHORTHAND }],
    },
    // ── GI / Acid Suppression ──────────────────────────
    {
      id: 'drug-031', name: 'Omeprazole', atcCode: 'A02BC01',
      category: 'Proton Pump Inhibitor',
      description: 'Reduces gastric acid. For peptic ulcer, GERD, and H. pylori eradication.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Losec', type: DrugAliasType.BRAND }, { name: 'Prilosec', type: DrugAliasType.BRAND }, { name: 'Omecat', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-032', name: 'Ranitidine', atcCode: 'A02BA02',
      category: 'H2 Receptor Antagonist',
      description: 'H2 blocker for peptic ulcer and dyspepsia. OTC low doses.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Zantac', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-033', name: 'Metoclopramide', atcCode: 'A03FA01',
      category: 'Antiemetic / Prokinetic',
      description: 'Nausea, vomiting, and gastric stasis. Also used in migraines.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Maxolon', type: DrugAliasType.BRAND }, { name: 'Reglan', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-034', name: 'Ondansetron', atcCode: 'A04AA01',
      category: 'Antiemetic',
      description: 'Potent antiemetic for chemotherapy-induced and post-operative nausea.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Zofran', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-035', name: 'Loperamide', atcCode: 'A07DA03',
      category: 'Antidiarrheal',
      description: 'OTC antidiarrheal for acute non-infective diarrhoea.',
      requiresPrescription: false, isControlled: false, isOnZimEML: false,
      aliases: [{ name: 'Imodium', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-036', name: 'Oral Rehydration Salts', atcCode: 'A07CA',
      category: 'Rehydration',
      description: 'WHO-formulation ORS for dehydration. Essential for children with diarrhoea.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'ORS', type: DrugAliasType.SHORTHAND }, { name: 'Dioralyte', type: DrugAliasType.BRAND }, { name: 'Rehydrat', type: DrugAliasType.BRAND }],
    },
    // ── Respiratory ────────────────────────────────────
    {
      id: 'drug-037', name: 'Salbutamol', atcCode: 'R03AC02',
      category: 'Bronchodilator',
      description: 'Short-acting beta-2 agonist (SABA) for asthma and COPD rescue therapy.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Ventolin', type: DrugAliasType.BRAND }, { name: 'Albuterol', type: DrugAliasType.COMMON }, { name: 'Asthalin', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-038', name: 'Beclometasone Inhaler', atcCode: 'R03BA01',
      category: 'Inhaled Corticosteroid',
      description: 'Preventer inhaler for chronic asthma. Use daily for long-term control.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Becotide', type: DrugAliasType.BRAND }, { name: 'Clenil', type: DrugAliasType.BRAND }],
    },
    // ── Antihistamines ─────────────────────────────────
    {
      id: 'drug-039', name: 'Chlorphenamine', atcCode: 'R06AB02',
      category: 'Antihistamine',
      description: 'First-generation H1 antihistamine for allergies, hay fever, and urticaria.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Piriton', type: DrugAliasType.BRAND }, { name: 'Chlorpheniramine', type: DrugAliasType.COMMON }],
    },
    {
      id: 'drug-040', name: 'Cetirizine', atcCode: 'R06AE07',
      category: 'Antihistamine',
      description: 'Non-drowsy second-generation antihistamine for allergic rhinitis and urticaria.',
      requiresPrescription: false, isControlled: false, isOnZimEML: false,
      aliases: [{ name: 'Zyrtec', type: DrugAliasType.BRAND }, { name: 'Reactine', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-041', name: 'Loratadine', atcCode: 'R06AX13',
      category: 'Antihistamine',
      description: 'Non-sedating antihistamine for allergic rhinitis and chronic urticaria.',
      requiresPrescription: false, isControlled: false, isOnZimEML: false,
      aliases: [{ name: 'Claritin', type: DrugAliasType.BRAND }, { name: 'Clarityne', type: DrugAliasType.BRAND }],
    },
    // ── Antifungals ────────────────────────────────────
    {
      id: 'drug-042', name: 'Fluconazole', atcCode: 'J02AC01',
      category: 'Antifungal',
      description: 'Oral antifungal for candidiasis, cryptococcal meningitis (HIV patients), and tinea.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Diflucan', type: DrugAliasType.BRAND }, { name: 'Flucanz', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-043', name: 'Clotrimazole', atcCode: 'D01AC01',
      category: 'Antifungal (Topical)',
      description: 'Topical antifungal for vaginal candidiasis, ringworm, and athlete\'s foot.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Canesten', type: DrugAliasType.BRAND }, { name: 'Lotrimin', type: DrugAliasType.BRAND }],
    },
    // ── Anthelmintics ──────────────────────────────────
    {
      id: 'drug-044', name: 'Mebendazole', atcCode: 'P02CA01',
      category: 'Anthelmintic',
      description: 'Broad-spectrum anthelmintic for roundworm, hookworm, pinworm, and whipworm.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Vermox', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-045', name: 'Albendazole', atcCode: 'P02CA03',
      category: 'Anthelmintic',
      description: 'Single-dose treatment for intestinal worms. Also used for neurocysticercosis.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Zentel', type: DrugAliasType.BRAND }, { name: 'Andazol', type: DrugAliasType.BRAND }],
    },
    // ── Vitamins / Supplements ─────────────────────────
    {
      id: 'drug-046', name: 'Folic Acid', atcCode: 'B03BB01',
      category: 'Vitamin / Supplement',
      description: 'Neural tube defect prevention in pregnancy. Also for megaloblastic anaemia.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Folate', type: DrugAliasType.COMMON }],
    },
    {
      id: 'drug-047', name: 'Ferrous Sulphate', atcCode: 'B03AA07',
      category: 'Iron Supplement',
      description: 'Iron deficiency anaemia treatment and prevention in pregnancy.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Fersolate', type: DrugAliasType.BRAND }, { name: 'FeSO4', type: DrugAliasType.SHORTHAND }],
    },
    {
      id: 'drug-048', name: 'Ascorbic Acid', atcCode: 'A11GA01',
      category: 'Vitamin C',
      description: 'Vitamin C supplement. Enhances iron absorption when taken with ferrous sulphate.',
      requiresPrescription: false, isControlled: false, isOnZimEML: false,
      aliases: [{ name: 'Vitamin C', type: DrugAliasType.COMMON }, { name: 'Redoxon', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-049', name: 'Zinc Sulphate', atcCode: 'A12CB01',
      category: 'Zinc Supplement',
      description: 'Paediatric diarrhoea adjunct with ORS. Also for zinc deficiency.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Zincomed', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-050', name: 'Multivitamin', atcCode: 'A11AA03',
      category: 'Vitamin / Supplement',
      description: 'General nutritional supplementation. Available OTC in various formulations.',
      requiresPrescription: false, isControlled: false, isOnZimEML: false,
      aliases: [{ name: 'Centrum', type: DrugAliasType.BRAND }, { name: 'Revite', type: DrugAliasType.BRAND }],
    },
    // ── Corticosteroids / CNS ──────────────────────────
    {
      id: 'drug-051', name: 'Prednisolone', atcCode: 'H02AB06',
      category: 'Corticosteroid',
      description: 'Oral corticosteroid for inflammatory conditions, asthma exacerbations, and immunosuppression.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Pred', type: DrugAliasType.SHORTHAND }, { name: 'Predate', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-052', name: 'Amitriptyline', atcCode: 'N06AA09',
      category: 'Antidepressant / Neuropathic Pain',
      description: 'Tricyclic antidepressant also used for neuropathic pain and migraine prevention.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Tryptanol', type: DrugAliasType.BRAND }, { name: 'Elavil', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-053', name: 'Diazepam', atcCode: 'N05BA01',
      category: 'Benzodiazepine',
      description: 'Short-term anxiety, muscle spasm, and seizure management. Controlled substance.',
      requiresPrescription: true, isControlled: true, isOnZimEML: true,
      aliases: [{ name: 'Valium', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-054', name: 'Aspirin', atcCode: 'B01AC06',
      category: 'Antiplatelet / Analgesic',
      description: 'Low-dose antiplatelet for cardiovascular prevention; higher dose OTC analgesic.',
      requiresPrescription: false, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Disprin', type: DrugAliasType.BRAND }, { name: 'Aspilets', type: DrugAliasType.BRAND }],
    },
    {
      id: 'drug-055', name: 'Warfarin', atcCode: 'B01AA03',
      category: 'Anticoagulant',
      description: 'Oral anticoagulant for atrial fibrillation and thromboembolic disease. Requires INR monitoring.',
      requiresPrescription: true, isControlled: false, isOnZimEML: true,
      aliases: [{ name: 'Coumadin', type: DrugAliasType.BRAND }, { name: 'Marfarin', type: DrugAliasType.BRAND }],
    },
  ];

  const drugMap: Record<string, string> = {};
  for (const d of drugSeeds) {
    const drug = await prisma.drug.upsert({
      where:  { name: d.name },
      update: {
        atcCode: d.atcCode, category: d.category, description: d.description,
        requiresPrescription: d.requiresPrescription, isControlled: d.isControlled,
        isOnZimEML: d.isOnZimEML,
      },
      create: {
        id: d.id, name: d.name, atcCode: d.atcCode, category: d.category,
        description: d.description, requiresPrescription: d.requiresPrescription,
        isControlled: d.isControlled, isOnZimEML: d.isOnZimEML,
        aliases: { create: d.aliases.map(a => ({ name: a.name, type: a.type })) },
      },
    });
    drugMap[d.id] = drug.id;
  }
  console.log(`✅  Drug catalogue: ${drugSeeds.length} drugs with aliases`);

  // ══════════════════════════════════════════════════════
  // INVENTORY — realistic stock levels per branch
  // Prices in USD (2024 Zimbabwe private pharmacy rates)
  // ══════════════════════════════════════════════════════

  type Inv = {
    id: string; branchId: string; drugId: string;
    brandName?: string; form: DrugForm; strength: string;
    packSize: number; unit: string; pricePerPack: number;
    quantityPacks: number; inStock: boolean;
    expiryYear?: number; expiryMonth?: number;
  };

  const inv: Inv[] = [
    // ════════════════════════════════════════════════════
    // BRANCH 001 — Halstead CBD (high-volume, full range)
    // ════════════════════════════════════════════════════
    { id:'inv-001', branchId:'branch-001', drugId:'drug-001', form:DrugForm.TABLET,   strength:'500mg',           packSize:24,  unit:'tablet',  pricePerPack:1.50,  quantityPacks:120, inStock:true,  expiryYear:2026, expiryMonth:8 },
    { id:'inv-002', branchId:'branch-001', drugId:'drug-001', form:DrugForm.SYRUP,    strength:'250mg/5ml',       packSize:1,   unit:'bottle',  pricePerPack:2.20,  quantityPacks:45,  inStock:true,  expiryYear:2026 },
    { id:'inv-003', branchId:'branch-001', drugId:'drug-002', form:DrugForm.TABLET,   strength:'400mg',           packSize:24,  unit:'tablet',  pricePerPack:2.40,  quantityPacks:80,  inStock:true,  expiryYear:2026 },
    { id:'inv-004', branchId:'branch-001', drugId:'drug-003', form:DrugForm.TABLET,   strength:'50mg',            packSize:30,  unit:'tablet',  pricePerPack:3.60,  quantityPacks:55,  inStock:true,  expiryYear:2026 },
    { id:'inv-005', branchId:'branch-001', drugId:'drug-005', form:DrugForm.CAPSULE,  strength:'500mg',           packSize:21,  unit:'capsule', pricePerPack:5.25,  quantityPacks:60,  inStock:true,  expiryYear:2026 },
    { id:'inv-006', branchId:'branch-001', drugId:'drug-005', form:DrugForm.CAPSULE,  strength:'250mg',           packSize:21,  unit:'capsule', pricePerPack:3.15,  quantityPacks:40,  inStock:true,  expiryYear:2026 },
    { id:'inv-007', branchId:'branch-001', drugId:'drug-005', form:DrugForm.SYRUP,    strength:'125mg/5ml',       packSize:1,   unit:'bottle',  pricePerPack:3.50,  quantityPacks:30,  inStock:true,  expiryYear:2026 },
    { id:'inv-008', branchId:'branch-001', drugId:'drug-006', form:DrugForm.TABLET,   strength:'625mg',           packSize:21,  unit:'tablet',  pricePerPack:9.45,  quantityPacks:35,  inStock:true,  expiryYear:2026 },
    { id:'inv-009', branchId:'branch-001', drugId:'drug-007', form:DrugForm.TABLET,   strength:'500mg',           packSize:10,  unit:'tablet',  pricePerPack:7.50,  quantityPacks:28,  inStock:true,  expiryYear:2026 },
    { id:'inv-010', branchId:'branch-001', drugId:'drug-008', form:DrugForm.TABLET,   strength:'400mg',           packSize:14,  unit:'tablet',  pricePerPack:2.80,  quantityPacks:70,  inStock:true,  expiryYear:2026 },
    { id:'inv-011', branchId:'branch-001', drugId:'drug-009', form:DrugForm.TABLET,   strength:'480mg',           packSize:14,  unit:'tablet',  pricePerPack:3.50,  quantityPacks:90,  inStock:true,  expiryYear:2026 },
    { id:'inv-012', branchId:'branch-001', drugId:'drug-011', form:DrugForm.TABLET,   strength:'500mg',           packSize:3,   unit:'tablet',  pricePerPack:4.20,  quantityPacks:25,  inStock:true,  expiryYear:2026 },
    { id:'inv-013', branchId:'branch-001', drugId:'drug-013', brandName:'Coartem',   form:DrugForm.TABLET,  strength:'20mg/120mg', packSize:24, unit:'tablet', pricePerPack:12.00, quantityPacks:20, inStock:true, expiryYear:2026 },
    { id:'inv-014', branchId:'branch-001', drugId:'drug-016', form:DrugForm.TABLET,   strength:'5mg',             packSize:30,  unit:'tablet',  pricePerPack:5.40,  quantityPacks:40,  inStock:true,  expiryYear:2027 },
    { id:'inv-015', branchId:'branch-001', drugId:'drug-016', form:DrugForm.TABLET,   strength:'10mg',            packSize:30,  unit:'tablet',  pricePerPack:7.20,  quantityPacks:22,  inStock:true,  expiryYear:2027 },
    { id:'inv-016', branchId:'branch-001', drugId:'drug-017', form:DrugForm.TABLET,   strength:'10mg',            packSize:28,  unit:'tablet',  pricePerPack:4.20,  quantityPacks:38,  inStock:true,  expiryYear:2027 },
    { id:'inv-017', branchId:'branch-001', drugId:'drug-018', form:DrugForm.TABLET,   strength:'50mg',            packSize:28,  unit:'tablet',  pricePerPack:8.40,  quantityPacks:18,  inStock:true,  expiryYear:2027 },
    { id:'inv-018', branchId:'branch-001', drugId:'drug-022', form:DrugForm.TABLET,   strength:'500mg',           packSize:56,  unit:'tablet',  pricePerPack:6.00,  quantityPacks:30,  inStock:true,  expiryYear:2027 },
    { id:'inv-019', branchId:'branch-001', drugId:'drug-022', form:DrugForm.TABLET,   strength:'850mg',           packSize:56,  unit:'tablet',  pricePerPack:7.84,  quantityPacks:25,  inStock:true,  expiryYear:2027 },
    { id:'inv-020', branchId:'branch-001', drugId:'drug-024', brandName:'Actrapid',  form:DrugForm.INJECTION, strength:'100 IU/ml', packSize:1, unit:'vial',    pricePerPack:18.00, quantityPacks:15, inStock:true, expiryYear:2026 },
    { id:'inv-021', branchId:'branch-001', drugId:'drug-025', brandName:'Protaphane',form:DrugForm.INJECTION, strength:'100 IU/ml', packSize:1, unit:'vial',    pricePerPack:18.00, quantityPacks:12, inStock:true, expiryYear:2026 },
    { id:'inv-022', branchId:'branch-001', drugId:'drug-031', form:DrugForm.CAPSULE,  strength:'20mg',            packSize:28,  unit:'capsule', pricePerPack:4.20,  quantityPacks:55,  inStock:true,  expiryYear:2026 },
    { id:'inv-023', branchId:'branch-001', drugId:'drug-036', form:DrugForm.POWDER,   strength:'WHO formula',     packSize:10,  unit:'sachet',  pricePerPack:2.00,  quantityPacks:200, inStock:true,  expiryYear:2026 },
    { id:'inv-024', branchId:'branch-001', drugId:'drug-037', brandName:'Ventolin',  form:DrugForm.INHALER, strength:'100mcg', packSize:1,   unit:'inhaler', pricePerPack:8.50,  quantityPacks:22, inStock:true,  expiryYear:2026 },
    { id:'inv-025', branchId:'branch-001', drugId:'drug-039', brandName:'Piriton',   form:DrugForm.TABLET,  strength:'4mg',     packSize:30,  unit:'tablet',  pricePerPack:3.00,  quantityPacks:60, inStock:true,  expiryYear:2026 },
    { id:'inv-026', branchId:'branch-001', drugId:'drug-040', form:DrugForm.TABLET,   strength:'10mg',            packSize:14,  unit:'tablet',  pricePerPack:2.80,  quantityPacks:45,  inStock:true,  expiryYear:2026 },
    { id:'inv-027', branchId:'branch-001', drugId:'drug-042', form:DrugForm.CAPSULE,  strength:'150mg',           packSize:1,   unit:'capsule', pricePerPack:2.50,  quantityPacks:40,  inStock:true,  expiryYear:2026 },
    { id:'inv-028', branchId:'branch-001', drugId:'drug-044', brandName:'Vermox',    form:DrugForm.TABLET,  strength:'100mg',   packSize:6,   unit:'tablet',  pricePerPack:2.40,  quantityPacks:50, inStock:true,  expiryYear:2026 },
    { id:'inv-029', branchId:'branch-001', drugId:'drug-046', form:DrugForm.TABLET,   strength:'5mg',             packSize:30,  unit:'tablet',  pricePerPack:1.50,  quantityPacks:100, inStock:true,  expiryYear:2026 },
    { id:'inv-030', branchId:'branch-001', drugId:'drug-047', form:DrugForm.TABLET,   strength:'200mg',           packSize:100, unit:'tablet',  pricePerPack:2.50,  quantityPacks:80,  inStock:true,  expiryYear:2027 },
    { id:'inv-031', branchId:'branch-001', drugId:'drug-026', brandName:'Lipitor',   form:DrugForm.TABLET,  strength:'20mg',    packSize:30,  unit:'tablet',  pricePerPack:12.00, quantityPacks:3,  inStock:true,  expiryYear:2026 },  // low stock
    { id:'inv-032', branchId:'branch-001', drugId:'drug-054', form:DrugForm.TABLET,   strength:'75mg',            packSize:28,  unit:'tablet',  pricePerPack:3.36,  quantityPacks:35,  inStock:true,  expiryYear:2027 },

    // ════════════════════════════════════════════════════
    // BRANCH 003 — Avenue Pharmacy (Avenues medical district — specialist)
    // ════════════════════════════════════════════════════
    { id:'inv-080', branchId:'branch-003', drugId:'drug-001', form:DrugForm.TABLET,   strength:'500mg',           packSize:24,  unit:'tablet',  pricePerPack:1.68,  quantityPacks:80,  inStock:true },
    { id:'inv-081', branchId:'branch-003', drugId:'drug-005', form:DrugForm.CAPSULE,  strength:'500mg',           packSize:21,  unit:'capsule', pricePerPack:5.88,  quantityPacks:30,  inStock:true },
    { id:'inv-082', branchId:'branch-003', drugId:'drug-007', form:DrugForm.TABLET,   strength:'500mg',           packSize:10,  unit:'tablet',  pricePerPack:8.00,  quantityPacks:22,  inStock:true },
    { id:'inv-083', branchId:'branch-003', drugId:'drug-010', form:DrugForm.CAPSULE,  strength:'100mg',           packSize:10,  unit:'capsule', pricePerPack:4.00,  quantityPacks:30,  inStock:true },
    { id:'inv-084', branchId:'branch-003', drugId:'drug-011', form:DrugForm.TABLET,   strength:'500mg',           packSize:3,   unit:'tablet',  pricePerPack:4.50,  quantityPacks:28,  inStock:true },
    { id:'inv-085', branchId:'branch-003', drugId:'drug-013', brandName:'Coartem',   form:DrugForm.TABLET,  strength:'20mg/120mg', packSize:24, unit:'tablet', pricePerPack:13.00, quantityPacks:8, inStock:true },
    { id:'inv-086', branchId:'branch-003', drugId:'drug-026', brandName:'Lipitor',   form:DrugForm.TABLET,  strength:'40mg',    packSize:30,  unit:'tablet',  pricePerPack:18.00, quantityPacks:7, inStock:true },
    { id:'inv-087', branchId:'branch-003', drugId:'drug-031', form:DrugForm.CAPSULE,  strength:'20mg',            packSize:28,  unit:'capsule', pricePerPack:4.50,  quantityPacks:40,  inStock:true },
    { id:'inv-088', branchId:'branch-003', drugId:'drug-028', form:DrugForm.TABLET,   strength:'50mg',            packSize:30,  unit:'tablet',  pricePerPack:25.00, quantityPacks:12,  inStock:true },
    { id:'inv-089', branchId:'branch-003', drugId:'drug-029', form:DrugForm.TABLET,   strength:'300mg/300mg/50mg',packSize:30,  unit:'tablet',  pricePerPack:28.00, quantityPacks:10,  inStock:true },
    { id:'inv-090', branchId:'branch-003', drugId:'drug-042', form:DrugForm.CAPSULE,  strength:'150mg',           packSize:1,   unit:'capsule', pricePerPack:2.80,  quantityPacks:35,  inStock:true },
    { id:'inv-091', branchId:'branch-003', drugId:'drug-034', form:DrugForm.TABLET,   strength:'4mg',             packSize:10,  unit:'tablet',  pricePerPack:5.50,  quantityPacks:20,  inStock:true },
    { id:'inv-092', branchId:'branch-003', drugId:'drug-022', form:DrugForm.TABLET,   strength:'500mg',           packSize:56,  unit:'tablet',  pricePerPack:6.16,  quantityPacks:0,   inStock:false }, // out
    { id:'inv-093', branchId:'branch-003', drugId:'drug-052', form:DrugForm.TABLET,   strength:'25mg',            packSize:25,  unit:'tablet',  pricePerPack:3.50,  quantityPacks:18,  inStock:true },
    { id:'inv-094', branchId:'branch-003', drugId:'drug-055', form:DrugForm.TABLET,   strength:'2mg',             packSize:28,  unit:'tablet',  pricePerPack:4.48,  quantityPacks:12,  inStock:true },

    // ════════════════════════════════════════════════════
    // BRANCH 004 — Borrowdale Village Rx (upmarket, chronic meds)
    // ════════════════════════════════════════════════════
    { id:'inv-110', branchId:'branch-004', drugId:'drug-001', form:DrugForm.TABLET,   strength:'500mg',           packSize:24,  unit:'tablet',  pricePerPack:1.80,  quantityPacks:100, inStock:true },
    { id:'inv-111', branchId:'branch-004', drugId:'drug-016', form:DrugForm.TABLET,   strength:'5mg',             packSize:30,  unit:'tablet',  pricePerPack:6.00,  quantityPacks:30,  inStock:true },
    { id:'inv-112', branchId:'branch-004', drugId:'drug-016', form:DrugForm.TABLET,   strength:'10mg',            packSize:30,  unit:'tablet',  pricePerPack:8.10,  quantityPacks:20,  inStock:true },
    { id:'inv-113', branchId:'branch-004', drugId:'drug-018', form:DrugForm.TABLET,   strength:'50mg',            packSize:28,  unit:'tablet',  pricePerPack:9.24,  quantityPacks:16,  inStock:true },
    { id:'inv-114', branchId:'branch-004', drugId:'drug-020', form:DrugForm.TABLET,   strength:'5mg',             packSize:30,  unit:'tablet',  pricePerPack:9.00,  quantityPacks:14,  inStock:true },
    { id:'inv-115', branchId:'branch-004', drugId:'drug-026', brandName:'Lipitor',   form:DrugForm.TABLET,  strength:'20mg',    packSize:30,  unit:'tablet',  pricePerPack:13.50, quantityPacks:10, inStock:true },
    { id:'inv-116', branchId:'branch-004', drugId:'drug-027', form:DrugForm.TABLET,   strength:'20mg',            packSize:28,  unit:'tablet',  pricePerPack:6.44,  quantityPacks:18,  inStock:true },
    { id:'inv-117', branchId:'branch-004', drugId:'drug-022', form:DrugForm.TABLET,   strength:'500mg',           packSize:56,  unit:'tablet',  pricePerPack:6.72,  quantityPacks:22,  inStock:true },
    { id:'inv-118', branchId:'branch-004', drugId:'drug-023', form:DrugForm.TABLET,   strength:'5mg',             packSize:30,  unit:'tablet',  pricePerPack:3.90,  quantityPacks:16,  inStock:true },
    { id:'inv-119', branchId:'branch-004', drugId:'drug-024', brandName:'Actrapid',  form:DrugForm.INJECTION, strength:'100 IU/ml', packSize:1, unit:'vial',    pricePerPack:19.00, quantityPacks:8, inStock:true },
    { id:'inv-120', branchId:'branch-004', drugId:'drug-037', brandName:'Ventolin',  form:DrugForm.INHALER, strength:'100mcg',  packSize:1, unit:'inhaler', pricePerPack:9.00,  quantityPacks:15, inStock:true },
    { id:'inv-121', branchId:'branch-004', drugId:'drug-038', form:DrugForm.INHALER,  strength:'200mcg',          packSize:1,   unit:'inhaler', pricePerPack:14.00, quantityPacks:8,   inStock:true },
    { id:'inv-122', branchId:'branch-004', drugId:'drug-031', form:DrugForm.CAPSULE,  strength:'20mg',            packSize:28,  unit:'capsule', pricePerPack:4.76,  quantityPacks:35,  inStock:true },
    { id:'inv-123', branchId:'branch-004', drugId:'drug-054', form:DrugForm.TABLET,   strength:'75mg',            packSize:28,  unit:'tablet',  pricePerPack:3.64,  quantityPacks:25,  inStock:true },
    { id:'inv-124', branchId:'branch-004', drugId:'drug-055', form:DrugForm.TABLET,   strength:'2mg',             packSize:28,  unit:'tablet',  pricePerPack:4.76,  quantityPacks:2,   inStock:true },  // critically low

    // ════════════════════════════════════════════════════
    // BRANCH 005 — East Road Medical Pharmacy (Highlands, specialist)
    // ════════════════════════════════════════════════════
    { id:'inv-140', branchId:'branch-005', drugId:'drug-001', form:DrugForm.TABLET,   strength:'500mg',           packSize:24,  unit:'tablet',  pricePerPack:1.68,  quantityPacks:70,  inStock:true },
    { id:'inv-141', branchId:'branch-005', drugId:'drug-003', form:DrugForm.TABLET,   strength:'50mg',            packSize:30,  unit:'tablet',  pricePerPack:4.20,  quantityPacks:35,  inStock:true },
    { id:'inv-142', branchId:'branch-005', drugId:'drug-005', form:DrugForm.CAPSULE,  strength:'500mg',           packSize:21,  unit:'capsule', pricePerPack:5.88,  quantityPacks:28,  inStock:true },
    { id:'inv-143', branchId:'branch-005', drugId:'drug-017', form:DrugForm.TABLET,   strength:'10mg',            packSize:28,  unit:'tablet',  pricePerPack:4.48,  quantityPacks:30,  inStock:true },
    { id:'inv-144', branchId:'branch-005', drugId:'drug-019', form:DrugForm.TABLET,   strength:'25mg',            packSize:30,  unit:'tablet',  pricePerPack:2.70,  quantityPacks:40,  inStock:true },
    { id:'inv-145', branchId:'branch-005', drugId:'drug-021', form:DrugForm.TABLET,   strength:'40mg',            packSize:30,  unit:'tablet',  pricePerPack:3.90,  quantityPacks:25,  inStock:true },
    { id:'inv-146', branchId:'branch-005', drugId:'drug-022', form:DrugForm.TABLET,   strength:'850mg',           packSize:56,  unit:'tablet',  pricePerPack:8.40,  quantityPacks:18,  inStock:true },
    { id:'inv-147', branchId:'branch-005', drugId:'drug-025', brandName:'Insulatard', form:DrugForm.INJECTION, strength:'100 IU/ml', packSize:1, unit:'vial', pricePerPack:18.50, quantityPacks:10, inStock:true },
    { id:'inv-148', branchId:'branch-005', drugId:'drug-031', form:DrugForm.CAPSULE,  strength:'40mg',            packSize:28,  unit:'capsule', pricePerPack:6.72,  quantityPacks:30,  inStock:true },
    { id:'inv-149', branchId:'branch-005', drugId:'drug-051', form:DrugForm.TABLET,   strength:'5mg',             packSize:30,  unit:'tablet',  pricePerPack:3.30,  quantityPacks:22,  inStock:true },
    { id:'inv-150', branchId:'branch-005', drugId:'drug-052', form:DrugForm.TABLET,   strength:'10mg',            packSize:28,  unit:'tablet',  pricePerPack:2.80,  quantityPacks:0,   inStock:false },

    // ════════════════════════════════════════════════════
    // BRANCH 006 — Bulawayo MedCity CBD
    // ════════════════════════════════════════════════════
    { id:'inv-160', branchId:'branch-006', drugId:'drug-001', form:DrugForm.TABLET,   strength:'500mg',           packSize:24,  unit:'tablet',  pricePerPack:1.44,  quantityPacks:200, inStock:true },
    { id:'inv-161', branchId:'branch-006', drugId:'drug-005', form:DrugForm.CAPSULE,  strength:'500mg',           packSize:21,  unit:'capsule', pricePerPack:5.04,  quantityPacks:50,  inStock:true },
    { id:'inv-162', branchId:'branch-006', drugId:'drug-008', form:DrugForm.TABLET,   strength:'400mg',           packSize:14,  unit:'tablet',  pricePerPack:2.66,  quantityPacks:80,  inStock:true },
    { id:'inv-163', branchId:'branch-006', drugId:'drug-009', form:DrugForm.TABLET,   strength:'480mg',           packSize:14,  unit:'tablet',  pricePerPack:3.36,  quantityPacks:60,  inStock:true },
    { id:'inv-164', branchId:'branch-006', drugId:'drug-013', brandName:'Coartem',   form:DrugForm.TABLET,  strength:'20mg/120mg', packSize:24, unit:'tablet', pricePerPack:11.50, quantityPacks:25, inStock:true },
    { id:'inv-165', branchId:'branch-006', drugId:'drug-022', form:DrugForm.TABLET,   strength:'500mg',           packSize:56,  unit:'tablet',  pricePerPack:5.60,  quantityPacks:35,  inStock:true },
    { id:'inv-166', branchId:'branch-006', drugId:'drug-036', form:DrugForm.POWDER,   strength:'WHO formula',     packSize:10,  unit:'sachet',  pricePerPack:1.80,  quantityPacks:300, inStock:true },
    { id:'inv-167', branchId:'branch-006', drugId:'drug-039', brandName:'Piriton',   form:DrugForm.TABLET,  strength:'4mg',     packSize:30,  unit:'tablet',  pricePerPack:2.70,  quantityPacks:80, inStock:true },
    { id:'inv-168', branchId:'branch-006', drugId:'drug-044', brandName:'Vermox',    form:DrugForm.TABLET,  strength:'100mg',   packSize:6,   unit:'tablet',  pricePerPack:2.10,  quantityPacks:55, inStock:true },
    { id:'inv-169', branchId:'branch-006', drugId:'drug-046', form:DrugForm.TABLET,   strength:'5mg',             packSize:30,  unit:'tablet',  pricePerPack:1.50,  quantityPacks:120, inStock:true },
    { id:'inv-170', branchId:'branch-006', drugId:'drug-047', form:DrugForm.TABLET,   strength:'200mg',           packSize:100, unit:'tablet',  pricePerPack:2.20,  quantityPacks:100, inStock:true },
    { id:'inv-171', branchId:'branch-006', drugId:'drug-016', form:DrugForm.TABLET,   strength:'5mg',             packSize:30,  unit:'tablet',  pricePerPack:5.10,  quantityPacks:30,  inStock:true },

    // ════════════════════════════════════════════════════
    // BRANCH 008 — Mutare Central (Eastern Highlands, tropical focus)
    // ════════════════════════════════════════════════════
    { id:'inv-200', branchId:'branch-008', drugId:'drug-001', form:DrugForm.TABLET,   strength:'500mg',           packSize:24,  unit:'tablet',  pricePerPack:1.56,  quantityPacks:120, inStock:true },
    { id:'inv-201', branchId:'branch-008', drugId:'drug-005', form:DrugForm.CAPSULE,  strength:'500mg',           packSize:21,  unit:'capsule', pricePerPack:5.25,  quantityPacks:45,  inStock:true },
    { id:'inv-202', branchId:'branch-008', drugId:'drug-008', form:DrugForm.TABLET,   strength:'400mg',           packSize:14,  unit:'tablet',  pricePerPack:2.80,  quantityPacks:80,  inStock:true },
    { id:'inv-203', branchId:'branch-008', drugId:'drug-009', form:DrugForm.TABLET,   strength:'480mg',           packSize:14,  unit:'tablet',  pricePerPack:3.50,  quantityPacks:75,  inStock:true },
    { id:'inv-204', branchId:'branch-008', drugId:'drug-013', brandName:'Coartem',   form:DrugForm.TABLET,  strength:'20mg/120mg', packSize:24, unit:'tablet', pricePerPack:12.00, quantityPacks:30, inStock:true },
    { id:'inv-205', branchId:'branch-008', drugId:'drug-014', form:DrugForm.TABLET,   strength:'250mg',           packSize:20,  unit:'tablet',  pricePerPack:3.00,  quantityPacks:40,  inStock:true },
    { id:'inv-206', branchId:'branch-008', drugId:'drug-010', form:DrugForm.CAPSULE,  strength:'100mg',           packSize:10,  unit:'capsule', pricePerPack:3.80,  quantityPacks:25,  inStock:true },
    { id:'inv-207', branchId:'branch-008', drugId:'drug-036', form:DrugForm.POWDER,   strength:'WHO formula',     packSize:10,  unit:'sachet',  pricePerPack:1.90,  quantityPacks:250, inStock:true },
    { id:'inv-208', branchId:'branch-008', drugId:'drug-045', brandName:'Zentel',    form:DrugForm.TABLET,  strength:'400mg',   packSize:1,   unit:'tablet',  pricePerPack:1.80,  quantityPacks:60, inStock:true },
    { id:'inv-209', branchId:'branch-008', drugId:'drug-044', brandName:'Vermox',    form:DrugForm.TABLET,  strength:'100mg',   packSize:6,   unit:'tablet',  pricePerPack:2.10,  quantityPacks:40, inStock:true },

    // ════════════════════════════════════════════════════
    // BRANCH 009 — Gweru HealthPlus
    // ════════════════════════════════════════════════════
    { id:'inv-220', branchId:'branch-009', drugId:'drug-001', form:DrugForm.TABLET,   strength:'500mg',           packSize:24,  unit:'tablet',  pricePerPack:1.44,  quantityPacks:90,  inStock:true },
    { id:'inv-221', branchId:'branch-009', drugId:'drug-005', form:DrugForm.CAPSULE,  strength:'500mg',           packSize:21,  unit:'capsule', pricePerPack:5.04,  quantityPacks:30,  inStock:true },
    { id:'inv-222', branchId:'branch-009', drugId:'drug-022', form:DrugForm.TABLET,   strength:'500mg',           packSize:56,  unit:'tablet',  pricePerPack:5.60,  quantityPacks:20,  inStock:true },
    { id:'inv-223', branchId:'branch-009', drugId:'drug-013', brandName:'Coartem',   form:DrugForm.TABLET,  strength:'20mg/120mg', packSize:24, unit:'tablet', pricePerPack:11.50, quantityPacks:12, inStock:true },
    { id:'inv-224', branchId:'branch-009', drugId:'drug-036', form:DrugForm.POWDER,   strength:'WHO formula',     packSize:10,  unit:'sachet',  pricePerPack:1.80,  quantityPacks:100, inStock:true },
    { id:'inv-225', branchId:'branch-009', drugId:'drug-039', brandName:'Piriton',   form:DrugForm.TABLET,  strength:'4mg',     packSize:30,  unit:'tablet',  pricePerPack:2.70,  quantityPacks:50, inStock:true },

  ];

  for (const item of inv) {
    await prisma.inventoryItem.upsert({
      where:  { id: item.id },
      update: {},
      create: {
        id: item.id, branchId: item.branchId, drugId: drugMap[item.drugId],
        brandName: item.brandName, form: item.form, strength: item.strength,
        packSize: item.packSize, unit: item.unit,
        pricePerPack: item.pricePerPack,
        pricePerUnit: parseFloat((item.pricePerPack / item.packSize).toFixed(4)),
        quantityPacks: item.quantityPacks, inStock: item.inStock,
        expiryYear: item.expiryYear, expiryMonth: item.expiryMonth,
      },
    });
  }
  console.log(`✅  Inventory: ${inv.length} items across 7 branches`);

  // ══════════════════════════════════════════════════════
  // SAMPLE RESERVATIONS (one per status for demo)
  // ══════════════════════════════════════════════════════

  const now   = new Date();
  const plus4 = new Date(now.getTime() + 4 * 60 * 60 * 1000);
  const plus2 = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const past  = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const past2 = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const past3 = new Date(now.getTime() - 72 * 60 * 60 * 1000);

  const reservations = [
    { id: 'res-001', userId: pat1.id, branchId: 'branch-001', inventoryItemId: 'inv-005', status: 'PENDING',   quantityPacks: 1, priceSnapshot: 5.25, notes: 'I have a prescription from Dr Mwangi.',  expiresAt: plus4 },
    { id: 'res-002', userId: pat2.id, branchId: 'branch-001', inventoryItemId: 'inv-018', status: 'PENDING',   quantityPacks: 2, priceSnapshot: 6.00, notes: 'Monthly refill for diabetes.',             expiresAt: plus4 },
    { id: 'res-003', userId: pat3.id, branchId: 'branch-003', inventoryItemId: 'inv-085', status: 'CONFIRMED', quantityPacks: 1, priceSnapshot: 13.00, notes: null,                                      expiresAt: plus4 },
    { id: 'res-004', userId: pat4.id, branchId: 'branch-004', inventoryItemId: 'inv-120', status: 'READY',     quantityPacks: 1, priceSnapshot: 9.00,  notes: 'Please put a bag on it.',                  expiresAt: plus2 },
    { id: 'res-005', userId: pat1.id, branchId: 'branch-001', inventoryItemId: 'inv-025', status: 'COLLECTED', quantityPacks: 1, priceSnapshot: 3.00,  notes: null,                                      expiresAt: past },
    { id: 'res-006', userId: pat2.id, branchId: 'branch-005', inventoryItemId: 'inv-141', status: 'DECLINED',  quantityPacks: 1, priceSnapshot: 4.20,  notes: 'Need for pain.',                           expiresAt: past2 },
    { id: 'res-007', userId: pat3.id, branchId: 'branch-001', inventoryItemId: 'inv-013', status: 'EXPIRED',   quantityPacks: 1, priceSnapshot: 12.00, notes: null,                                      expiresAt: past3 },
    { id: 'res-008', userId: pat4.id, branchId: 'branch-001', inventoryItemId: 'inv-003', status: 'PENDING',   quantityPacks: 2, priceSnapshot: 2.40,  notes: 'Urgent — for my child with fever.',       expiresAt: plus4 },
  ] as const;

  for (const r of reservations) {
    await prisma.reservation.upsert({
      where:  { id: r.id },
      update: {},
      create: {
        id: r.id, userId: r.userId, branchId: r.branchId,
        inventoryItemId: r.inventoryItemId,
        status: r.status as any,
        quantityPacks: r.quantityPacks,
        priceSnapshot: r.priceSnapshot,
        notes: r.notes,
        expiresAt: r.expiresAt,
      },
    });
  }

  // Add responses for confirmed/declined/ready
  await prisma.pharmacyResponse.upsert({
    where:  { id: 'resp-001' },
    update: {},
    create: { id: 'resp-001', reservationId: 'res-003', respondedById: ph2.id, action: 'CONFIRMED', message: 'We have Coartem in stock. Please collect by 5 PM today.' },
  });
  await prisma.pharmacyResponse.upsert({
    where:  { id: 'resp-002' },
    update: {},
    create: { id: 'resp-002', reservationId: 'res-006', respondedById: ph2.id, action: 'DECLINED', message: 'Diclofenac currently out of stock at this branch. Please try our CBD location.' },
  });

  console.log('✅  Reservations: 8 sample reservations (PENDING, CONFIRMED, READY, COLLECTED, DECLINED, EXPIRED)');

  // ── Favourites ───────────────────────────────────────
  const favs = [
    { userId: pat1.id, branchId: 'branch-001', notes: 'Near my office in CBD' },
    { userId: pat2.id, branchId: 'branch-004', notes: 'Close to home in Borrowdale' },
    { userId: pat3.id, branchId: 'branch-003', notes: 'Near Parirenyatwa, good for scripts' },
  ];
  for (const f of favs) {
    await prisma.favoritePharmacy.upsert({
      where:  { userId_branchId: { userId: f.userId, branchId: f.branchId } },
      update: {},
      create: f,
    });
  }

  console.log('\n🎉  Seed complete!\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('DEMO LOGIN CREDENTIALS');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('Admin (all pharmacies):');
  console.log('  admin@medfinderzw.com          Admin123!');
  console.log('\nHalstead Healthcare:');
  console.log('  tendai.moyo@halstead.co.zw     Pharm123!  (owner)');
  console.log('  chiedza.mhuru@halstead.co.zw   Pharm123!  (staff)');
  console.log('\nAvenue Pharmacy:');
  console.log('  rutendo.chieza@avenuepharm.co.zw  Pharm123!');
  console.log('\nBorrowdale Village Rx:');
  console.log('  farai.zimba@borrowdalevillage.co.zw  Pharm123!');
  console.log('\nBulawayo MedCity:');
  console.log('  blessing.ndlovu@bulawayo.co.zw  Pharm123!');
  console.log('\nMutare Central / Gweru:');
  console.log('  nyasha.dube@mutaremeds.co.zw    Pharm123!');
  console.log('\nPatients (mobile app):');
  console.log('  chidi.banda@gmail.com           Patient123!');
  console.log('  sisi.ncube@gmail.com            Patient123!');
  console.log('  tinashe.marimba@yahoo.com       Patient123!');
  console.log('  rudo.gwenzi@gmail.com           Patient123!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
