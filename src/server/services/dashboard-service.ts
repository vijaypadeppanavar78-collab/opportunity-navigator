import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";
import { logger } from "@/lib/logging/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  listFollowedInterests,
  type ExploreSupabaseLike,
} from "@/server/services/explore-service";
import {
  getStudentContinueLearning,
  type PathwaySupabaseLike,
} from "@/server/services/pathway-service";
import {
  listSavedOpportunities,
  type OpportunitySupabaseLike,
} from "@/server/services/opportunity-service";
import type {
  DashboardNotification,
  ExploreCategoryTeaser,
  FollowedInterestItem,
  SavedOpportunityItem,
  SessionUser,
  StarterStep,
  StudentDashboardData,
} from "@/types/domain";

export type DashboardSupabaseLike = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (col: string, val: string) => {
        order?: (
          col: string,
          opts: { ascending: boolean }
        ) => {
          limit: (n: number) => Promise<{
            data: unknown[] | null;
            error: { message: string } | null;
          }>;
        };
        maybeSingle?: <T>() => Promise<{
          data: T | null;
          error: { message: string } | null;
        }>;
      };
    };
  };
};

type NotificationRow = {
  id: string;
  type: DashboardNotification["type"];
  title: string;
  message: string;
  action_href: string | null;
  read_at: string | null;
  created_at: string;
};

const EXPLORE_CATEGORY_TEASERS: ExploreCategoryTeaser[] = [
  {
    slug: "sports",
    name: "Sports & Athletics",
    summary: "Football, cricket, athletics, fitness routines, and verified training paths.",
  },
  {
    slug: "music-performing-arts",
    name: "Music & Performing Arts",
    summary: "Singing, instruments, dance, theatre, and safe beginner practice.",
  },
  {
    slug: "creative-arts",
    name: "Drawing, Design & Media",
    summary: "Drawing, illustration, photography, and visual storytelling.",
  },
  {
    slug: "technology",
    name: "Coding & Technology",
    summary: "Programming, robotics, engineering foundations, and beginner projects.",
  },
  {
    slug: "gaming-industry",
    name: "Gaming Industry",
    summary: "Game design, development, animation, audio, testing, and responsible esports.",
  },
  {
    slug: "entrepreneurship-academics",
    name: "Entrepreneurship & Academics",
    summary: "Small ventures, commerce, sciences, trades, and balanced pathways.",
  },
];

const CURATED_STARTER_STEPS: StarterStep[] = [
  {
    id: "review-privacy",
    title: "Review your account & privacy controls",
    description:
      "Confirm how student privacy works and manage your account details anytime.",
    href: "/profile",
    ctaLabel: "Open Account & Privacy",
  },
  {
    id: "read-safety",
    title: "Read our child safety commitment",
    description:
      "Understand how guardian involvement and verified opportunities protect students.",
    href: "/safety",
    ctaLabel: "Read safety guide",
  },
  {
    id: "preview-explore",
    title: "See what fields you will be able to explore",
    description:
      "Preview upcoming interest areas across sports, arts, music, technology, and gaming.",
    href: "/explore",
    ctaLabel: "Preview Explore",
  },
];

export async function getStudentDashboardData(
  sessionUser: SessionUser,
  deps?: {
    supabase?: DashboardSupabaseLike;
    exploreSupabase?: ExploreSupabaseLike;
    pathwaySupabase?: PathwaySupabaseLike;
    opportunitySupabase?: OpportunitySupabaseLike;
  }
): Promise<StudentDashboardData> {
  if (sessionUser.account.status !== "active") {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Your account is not active.",
    });
  }

  let notifications: DashboardNotification[] = [];
  let notificationsStatus: "ok" | "unavailable" = "ok";
  let followedInterests: FollowedInterestItem[] = [];
  let interestsStatus: "ok" | "unavailable" = "ok";
  let continueLearning: StudentDashboardData["continueLearning"] = [];
  let completedActivitiesCount = 0;
  let pathwaysStatus: "ok" | "unavailable" = "ok";
  let savedOpportunities: SavedOpportunityItem[] = [];
  let opportunitiesStatus: "ok" | "unavailable" = "ok";

  const shouldQuerySupabase = Boolean(deps?.supabase) || isSupabaseConfigured();
  if (shouldQuerySupabase) {
    try {
      const supabase =
        deps?.supabase ??
        ((await createSupabaseServerClient()) as unknown as DashboardSupabaseLike);

      const query = supabase
        .from("notifications")
        .select("id, type, title, message, action_href, read_at, created_at")
        .eq("recipient_account_id", sessionUser.id);

      if (query.order) {
        const { data, error } = await query
          .order("created_at", { ascending: false })
          .limit(5);

        if (error) {
          notificationsStatus = "unavailable";
          logger.warn("dashboard.notifications_unavailable", {
            accountId: sessionUser.id,
            reason: error.message,
          });
        } else if (Array.isArray(data)) {
          notifications = (data as NotificationRow[]).map((row) => ({
            id: row.id,
            type: row.type,
            title: row.title,
            message: row.message,
            actionHref: row.action_href,
            readAt: row.read_at,
            createdAt: row.created_at,
          }));
        }
      }
    } catch (err) {
      notificationsStatus = "unavailable";
      logger.warn("dashboard.notifications_exception", {
        accountId: sessionUser.id,
        reason: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  if (deps?.exploreSupabase || isSupabaseConfigured()) {
    try {
      followedInterests = await listFollowedInterests(sessionUser, {
        supabase: deps?.exploreSupabase,
      });
    } catch (err) {
      interestsStatus = "unavailable";
      logger.warn("dashboard.interests_unavailable", {
        accountId: sessionUser.id,
        reason: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  if (deps?.pathwaySupabase || isSupabaseConfigured()) {
    try {
      const progress = await getStudentContinueLearning(sessionUser, {
        supabase: deps?.pathwaySupabase,
      });
      continueLearning = progress.continueLearning;
      completedActivitiesCount = progress.completedActivitiesCount;
    } catch (err) {
      pathwaysStatus = "unavailable";
      logger.warn("dashboard.pathways_unavailable", {
        accountId: sessionUser.id,
        reason: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  if (deps?.opportunitySupabase || isSupabaseConfigured()) {
    try {
      savedOpportunities = await listSavedOpportunities(sessionUser, {
        supabase: deps?.opportunitySupabase,
      });
    } catch (err) {
      opportunitiesStatus = "unavailable";
      logger.warn("dashboard.opportunities_unavailable", {
        accountId: sessionUser.id,
        reason: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  const profileItems = [
    {
      key: "display_name",
      label: "Display name added",
      completed: sessionUser.account.displayName.trim().length >= 2,
      href: "/profile",
    },
    {
      key: "email_verified",
      label: "Account active",
      completed: true,
      href: "/profile",
    },
    {
      key: "privacy_reviewed",
      label: "Privacy notice acknowledged",
      completed: true,
      href: "/safety",
    },
  ];

  const completedCount = profileItems.filter((item) => item.completed).length;

  return {
    student: {
      id: sessionUser.id,
      displayName: sessionUser.account.displayName,
      role: sessionUser.account.role,
      emailVerified: sessionUser.emailVerified,
    },
    profileCompletion: {
      completedCount,
      totalCount: profileItems.length,
      items: profileItems,
    },
    exploreCategories: EXPLORE_CATEGORY_TEASERS,
    followedInterests,
    interestsStatus,
    continueLearning,
    pathwaysStatus,
    journeySummary: {
      followedInterestsCount: followedInterests.length,
      completedActivitiesCount,
      savedOpportunitiesCount: savedOpportunities.length,
    },
    savedOpportunities,
    opportunitiesStatus,
    recommendedNextSteps: CURATED_STARTER_STEPS,
    notifications,
    notificationsStatus,
  };
}
