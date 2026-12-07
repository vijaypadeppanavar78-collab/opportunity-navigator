export const USER_ROLES = [
  "student",
  "guardian",
  "mentor",
  "provider",
  "admin",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const SELF_SIGNUP_ROLES = [
  "student",
  "guardian",
  "mentor",
  "provider",
] as const;

export type SelfSignupRole = (typeof SELF_SIGNUP_ROLES)[number];

export const ACCOUNT_STATUSES = [
  "active",
  "suspended",
  "deletion_requested",
] as const;

export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export type AccountRecord = {
  id: string;
  role: UserRole;
  displayName: string;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
};

export type SessionUser = {
  id: string;
  email: string;
  emailVerified: boolean;
  account: AccountRecord;
};

export type DashboardNotification = {
  id: string;
  type: "system" | "opportunity_match" | "guardian_alert" | "account";
  title: string;
  message: string;
  actionHref: string | null;
  readAt: string | null;
  createdAt: string;
};

export type ProfileCompletionItem = {
  key: string;
  label: string;
  completed: boolean;
  href?: string;
};

export type StarterStep = {
  id: string;
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
};

export type ExploreCategoryTeaser = {
  slug: string;
  name: string;
  summary: string;
};

export type PathwayMode = "recreational" | "learning" | "professional";
export type ExplorationGoal = "exploring" | PathwayMode;

export type InterestCategoryRecord = {
  id: string;
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
};

export type InterestSummary = {
  id: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  slug: string;
  name: string;
  shortSummary: string;
  pathwayModes: PathwayMode[];
  editorName: string;
  sourceReference: string;
  reviewedAt: string;
  isFollowed: boolean;
};

export type RelatedInterestItem = {
  id: string;
  slug: string;
  name: string;
  shortSummary: string;
  relationshipReason: string;
};

export type InterestDetail = InterestSummary & {
  overview: string;
  whatPractitionersDo: string[];
  skillsToDevelop: string[];
  challengesAndRealities: string[];
  recreationalPath: string;
  learningPath: string;
  professionalPath: string;
  relatedInterests: RelatedInterestItem[];
  followedRecord: FollowedInterestItem | null;
};

export type FollowedInterestItem = {
  id: string;
  interestId: string;
  slug: string;
  name: string;
  categoryName: string;
  shortSummary: string;
  explorationGoal: ExplorationGoal;
  alertsEnabled: boolean;
  updatedAt: string;
};

export type GradeBand = "early_primary" | "middle_school" | "high_school";
export type ActivityStatus = "not_started" | "in_progress" | "completed";
export type ReflectionVisibility = "private_to_student" | "shared_with_guardian";

export type RoadmapStepItem = {
  id: string;
  stepOrder: number;
  title: string;
  learningGoal: string;
  activityDescription: string;
  milestoneLabel: string;
  estimatedTime: string;
  progressStatus: ActivityStatus;
  reflectionNote: string;
  reflectionVisibility: ReflectionVisibility;
};

export type RoadmapRevisionItem = {
  id: string;
  version: number;
  changeSummary: string;
  editorName: string;
  reviewedAt: string;
};

export type PathwaySummary = {
  id: string;
  interestId: string;
  interestSlug: string;
  interestName: string;
  categoryName: string;
  gradeBand: GradeBand;
  stage: "beginner" | "intermediate";
  version: number;
  title: string;
  whatThisPathInvolves: string;
  equipmentAndCost: string;
  totalSteps: number;
  completedSteps: number;
  inProgressSteps: number;
};

export type PathwayDetail = PathwaySummary & {
  practiceRoutine: string;
  safetyNote: string;
  guardianDiscussionPrompts: string[];
  editorName: string;
  sourceReference: string;
  reviewedAt: string;
  steps: RoadmapStepItem[];
  revisions: RoadmapRevisionItem[];
  relatedInterests: RelatedInterestItem[];
};

export type VerificationStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "verified"
  | "needs_update"
  | "expired"
  | "rejected";

export type OpportunityMode = "online" | "in_person" | "hybrid";
export type OpportunityCostType = "free" | "paid" | "scholarship_available" | "unknown";
export type SavedApplicationStatus =
  | "saved"
  | "planning"
  | "applied"
  | "completed"
  | "archived";

export type OpportunitySummary = {
  id: string;
  interestId: string | null;
  interestSlug: string | null;
  interestName: string | null;
  title: string;
  organizerName: string;
  description: string;
  mode: OpportunityMode;
  cityRegion: string;
  ageMin: number | null;
  ageMax: number | null;
  gradeBands: GradeBand[];
  costType: OpportunityCostType;
  costSummary: string;
  eligibilitySummary: string;
  applicationUrl: string | null;
  sourceUrl: string;
  sourceLabel: string;
  isGovernmentProgramme: boolean;
  isSampleDemo: boolean;
  isSponsored: boolean;
  deadlineAt: string | null;
  verificationStatus: VerificationStatus;
  effectiveExpired: boolean;
  lastCheckedAt: string | null;
  nextReviewAt: string | null;
  isSaved: boolean;
  savedStatus: SavedApplicationStatus | null;
};

export type SavedOpportunityItem = {
  id: string;
  opportunityId: string;
  applicationStatus: SavedApplicationStatus;
  notes: string;
  updatedAt: string;
  opportunity: OpportunitySummary;
};

export type MentorVerificationStatus =
  | "draft"
  | "pending_review"
  | "needs_info"
  | "verified"
  | "rejected";

export type MentorModerationStatus = "active" | "suspended";
export type MentorPricingType = "free" | "paid" | "sliding_scale";

export type MentorRequestStatus =
  | "pending_guardian_approval"
  | "needs_student_info"
  | "guardian_declined"
  | "guardian_approved"
  | "mentor_responded"
  | "mentor_declined"
  | "closed";

export type MentorPublicProfile = {
  id: string;
  accountId: string;
  displayName: string;
  headline: string;
  bio: string;
  skills: string[];
  experienceSummary: string;
  serviceFormat: OpportunityMode;
  cityRegion: string;
  pricingType: MentorPricingType;
  pricingSummary: string;
  availabilitySummary: string;
  responseExpectation: string;
  isSponsored: boolean;
  verificationStatus: MentorVerificationStatus;
  verificationScope: string;
  verifiedAt: string | null;
  moderationStatus: MentorModerationStatus;
};

export type MentorRequestRecord = {
  id: string;
  studentAccountId: string;
  studentDisplayName?: string;
  guardianAccountId: string;
  mentorProfileId: string;
  mentorDisplayName?: string;
  topic: string;
  studentMessage: string;
  guardianNote: string | null;
  mentorResponseNote: string | null;
  status: MentorRequestStatus;
  createdAt: string;
  updatedAt: string;
};

export type LinkedChildSummary = {
  linkId: string;
  studentAccountId: string;
  studentDisplayName: string;
  linkStatus: "pending" | "active" | "revoked";
  consentGranted: boolean;
  consentVersion: string | null;
};

export type StudentDashboardData = {
  student: {
    id: string;
    displayName: string;
    role: UserRole;
    emailVerified: boolean;
  };
  profileCompletion: {
    completedCount: number;
    totalCount: number;
    items: ProfileCompletionItem[];
  };
  exploreCategories: ExploreCategoryTeaser[];
  followedInterests: FollowedInterestItem[];
  interestsStatus: "ok" | "unavailable";
  continueLearning: Array<{
    roadmapId: string;
    interestSlug: string;
    interestName: string;
    title: string;
    gradeBand: GradeBand;
    completedSteps: number;
    totalSteps: number;
  }>;
  pathwaysStatus: "ok" | "unavailable";
  journeySummary: {
    followedInterestsCount: number;
    completedActivitiesCount: number;
    savedOpportunitiesCount: number;
  };
  savedOpportunities: SavedOpportunityItem[];
  opportunitiesStatus: "ok" | "unavailable";
  recommendedNextSteps: StarterStep[];
  notifications: DashboardNotification[];
  notificationsStatus: "ok" | "unavailable";
};
