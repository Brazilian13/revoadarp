export type UserProfile = {
  id: string;
  username: string;
  displayName: string;
  isAdmin: boolean;
  isStaff: boolean;
  avatarUrl?: string | null;
  discordId?: string | null;
  discordUsername?: string | null;
  lastCharacterName?: string | null;
};

export type SiteSettings = {
  siteName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  heroTitle: string;
  heroSubtitle: string;
  announcementText?: string | null;
  logoUrl?: string | null;
  faviconUrl?: string | null;
};

export type PaymentSettings = {
  paypalEnabled: boolean;
  paypalClientId?: string | null;
  paypalClientSecret?: string | null;
  mercadoPagoEnabled: boolean;
  mercadoPagoPublicKey?: string | null;
  mercadoPagoAccessToken?: string | null;
  manualPaymentEnabled: boolean;
};

export type DiscordPublicInfo = {
  guildId: string | null;
  inviteUrl: string | null;
};

export type VipPlan = {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  currency: string;
  durationDays: number;
  benefits: string[];
  isActive: boolean;
};

export type VipPurchase = {
  id: string;
  vipPlan: VipPlan;
  status: string;
  paymentProvider: string;
  amountCents: number;
  currency: string;
  createdAt: string;
  deliveredAt?: string | null;
  deliveryStatus: string;
  notes?: string | null;
  expiresAt?: string | null;
  characterName?: string | null;
};

export type WhitelistApplication = {
  id: string;
  mode: 'OBJECTIVE' | 'SUBJECTIVE';
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'AUTO_APPROVED';
  score?: number | null;
  reviewerNotes?: string | null;
  createdAt: string;
};

export type Ticket = {
  id: string;
  subject: string;
  category: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  messages: TicketMessage[];
};

export type TicketMessage = {
  id: string;
  authorId: string;
  content: string;
  createdAt: string;
};

export type Character = {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
};

export type WhitelistForm = {
  objectiveQuestions: ObjectiveQuestion[];
  subjectiveQuestions: SubjectiveQuestion[];
  autoApprovalScore: number;
};

export type ObjectiveQuestion = {
  id: string;
  question: string;
  options: { id: string; label: string }[];
  correctOptionIds: string[];
  weight?: number;
};

export type SubjectiveQuestion = {
  id: string;
  question: string;
  placeholder?: string;
};

export type NewsPost = {
  id: string;
  title: string;
  content: string;
  visibility: 'PUBLIC' | 'MEMBERS' | 'ADMINS';
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
};

export type PaymentInstructions = {
  type: string;
  message: string;
  configured: boolean;
};

export type SiteResponse = {
  site: SiteSettings;
  payments: PaymentSettings;
  discord: DiscordPublicInfo;
};
