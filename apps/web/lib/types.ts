export type Role = 'ADMIN' | 'EXECUTIVE';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface UserOption {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isActive?: boolean;
  createdAt?: string;
  _count?: { assignedBrands: number; activities: number };
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  industry: 'APPAREL' | 'FOOTWEAR' | 'BOTH';
  segment?: string | null;
  country?: string | null;
  vnPresenceType:
    | 'DIRECT_FACTORY'
    | 'OEM_ODM_OUTSOURCING'
    | 'SOURCING_OFFICE'
    | 'UNVERIFIED';
  supplierPortalUrl?: string | null;
  firstSeenMonth: string;
  lastVerifiedMonth?: string | null;
  sourceUrl?: string | null;
  priorityTrack: 'DIRECT_VENDOR_PORTAL' | 'FACTORY_FIRST_PITCH' | 'WATCHLIST';
  priorityApproved: boolean;
  priorityApprovedAt?: string | null;
  status: 'NEW' | 'MAPPED' | 'CONTACTED' | 'REPLIED' | 'RFQ' | 'WON' | 'PAUSED';
  assignedToId?: string | null;
  assignedTo?: { id: string; fullName: string; email: string } | null;
  notes?: string | null;
  isNewThisMonth: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { factories: number; contacts: number };
  factories?: {
    id: string;
    role: string;
    labelOpportunity?: string;
    relationshipSourceUrl?: string | null;
    verifiedAt?: string | null;
    factory: Factory;
  }[];
  contacts?: Contact[];
  portal?: PartnerPortal | null;
  activities?: Activity[];
}

export interface Factory {
  id: string;
  slug: string;
  taxCode?: string | null;
  name: string;
  province: string;
  industrialPark?: string | null;
  certifications: string[];
  labelTypesFit: string[];
  status: 'ACTIVE' | 'VERIFYING' | 'PAUSED';
  sourceUrl?: string | null;
  notes?: string | null;
  createdAt: string;
  brands?: {
    id: string;
    role: string;
    labelOpportunity?: string;
    relationshipSourceUrl?: string | null;
    verifiedAt?: string | null;
    brand: Brand;
  }[];
  _count?: { contacts: number };
  contacts?: Contact[];
  activities?: Activity[];
}

export interface Contact {
  id: string;
  brandId?: string | null;
  factoryId?: string | null;
  fullName: string;
  role?: string | null;
  email?: string | null;
  phone?: string | null;
  linkedinUrl?: string | null;
  sourceUrl?: string | null;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  isVerified: boolean;
  track: string;
  verifiedDate?: string | null;
  createdAt: string;
  brand?: { id: string; name: string; slug: string } | null;
  factory?: { id: string; name: string; province: string } | null;
}

export interface Activity {
  id: string;
  targetType: 'BRAND' | 'FACTORY' | 'CONTACT';
  targetId: string;
  userId: string;
  channel: 'EMAIL' | 'LINKEDIN' | 'PORTAL' | 'CALL';
  stage: string;
  note?: string | null;
  nextFollowUpDate?: string | null;
  createdAt: string;
  user?: { id: string; fullName: string };
  targetName?: string;
}

export interface PartnerPortal {
  id: string;
  brandId: string;
  portalUrl?: string | null;
  sourcingType?: string | null;
  checklist: { id: string; label: string; done: boolean; note?: string }[];
  deadline?: string | null;
  status:
    | 'NOT_STARTED'
    | 'PREPARING'
    | 'SUBMITTED'
    | 'UNDER_REVIEW'
    | 'APPROVED'
    | 'REJECTED';
  notes?: string | null;
}

export interface PartnerItem {
  brandId: string;
  brandName: string;
  brandSlug: string;
  brandStatus: string;
  priorityTrack: string;
  assignedTo?: { id: string; fullName: string; email: string } | null;
  portal: PartnerPortal;
  progress: { done: number; total: number; percent: number };
}

export interface MonthlyPoint {
  month: string;
  totalBrands: number;
  newBrandsCount: number;
  totalFactories: number;
  totalContacts: number;
  outreachSent: number;
  replies: number;
  rfqCount: number;
}

export interface DashboardStats {
  totalBrands: number;
  newBrandsMonth: number;
  mappedFactories: number;
  mappedBrands: number;
  totalFactories: number;
  totalContacts: number;
  validContacts: number;
  validContactBrands: number;
  validContactRate: number;
  outreachBrands: number;
  outreachSent: number;
  replies: number;
  rfqCount: number;
  wonCount: number;
  overdueFollowUps: number;
  pendingPriorityApprovals: number;
  activeExecutives: number;
}

export interface TeamMember {
  id: string;
  fullName: string;
  email: string;
  assignedBrands: number;
  newBrands: number;
  mappedBrands: number;
  outreachSent: number;
  totalActivities: number;
  replies: number;
  rfqCount: number;
  lastActivityAt?: string | null;
}

export interface DashboardData {
  month: string;
  isAdmin: boolean;
  stats: DashboardStats;
  funnel: { key: string; label: string; value: number }[];
  months: MonthlyPoint[];
  team: TeamMember[];
  overdue: {
    id: string;
    targetType: string;
    targetId: string;
    targetName: string;
    stage: string;
    channel: string;
    note?: string;
    nextFollowUpDate: string;
    user: { id: string; fullName: string };
  }[];
  recent: {
    id: string;
    targetType: string;
    targetId: string;
    targetName: string;
    channel: string;
    stage: string;
    note?: string;
    createdAt: string;
    user: { id: string; fullName: string };
    nextFollowUpDate?: string | null;
  }[];
  pendingApprovals: {
    id: string;
    name: string;
    slug: string;
    priorityTrack: string;
    firstSeenMonth: string;
    assignedTo?: { id: string; fullName: string } | null;
  }[];
  stageCounts: { status: string; count: number }[];
}
