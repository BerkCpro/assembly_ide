const STORAGE_KEY = 'cen3005_8086_progress_v1';

export type AppTab = 'curriculum' | 'exam' | 'drills' | 'sandbox';
export type CurriculumMode = 'lesson' | 'concepts' | 'examples' | 'missions';
export type DrillMode = 'coding' | 'predict' | 'bughunt';

export interface SavedSnippet {
  id: string;
  name: string;
  code: string;
  updatedAt: string;
}

export interface SessionState {
  activeTab: AppTab;
  curriculumModuleIdx: number;
  curriculumMode: CurriculumMode;
  curriculumExampleId?: string;
  curriculumMissionId?: string;
  examExerciseIdx: number;
  drillMode: DrillMode;
  drillTopic?: string;
  drillDifficulty: string;
  sandboxCode?: string;
}

export interface UserProgress {
  completedMissions: string[];
  viewedExamples: string[];
  savedCode: Record<string, string>;
  savedSnippets: SavedSnippet[];
  sessionState: SessionState;
  drillStats: {
    predictCorrect: number;
    predictTotal: number;
    bugHuntSolved: number;
    sprintSolved: number;
    streak: number;
  };
}

const DEFAULT_SESSION: SessionState = {
  activeTab: 'curriculum',
  curriculumModuleIdx: 0,
  curriculumMode: 'lesson',
  examExerciseIdx: 0,
  drillMode: 'coding',
  drillDifficulty: 'Tümü',
};

const DEFAULT_PROGRESS: UserProgress = {
  completedMissions: [],
  viewedExamples: [],
  savedCode: {},
  savedSnippets: [],
  sessionState: { ...DEFAULT_SESSION },
  drillStats: {
    predictCorrect: 0,
    predictTotal: 0,
    bugHuntSolved: 0,
    sprintSolved: 0,
    streak: 0,
  },
};

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_PROGRESS,
        sessionState: { ...DEFAULT_SESSION },
        drillStats: { ...DEFAULT_PROGRESS.drillStats },
      };
    }
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : [],
      viewedExamples: Array.isArray(parsed.viewedExamples) ? parsed.viewedExamples : [],
      savedCode: parsed.savedCode && typeof parsed.savedCode === 'object' ? parsed.savedCode : {},
      savedSnippets: Array.isArray(parsed.savedSnippets) ? parsed.savedSnippets : [],
      sessionState: {
        ...DEFAULT_SESSION,
        ...(parsed.sessionState ?? {}),
      },
      drillStats: {
        ...DEFAULT_PROGRESS.drillStats,
        ...(parsed.drillStats ?? {}),
      },
    };
  } catch {
    return {
      ...DEFAULT_PROGRESS,
      sessionState: { ...DEFAULT_SESSION },
      drillStats: { ...DEFAULT_PROGRESS.drillStats },
    };
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetProgress(): UserProgress {
  const fresh: UserProgress = {
    completedMissions: [],
    viewedExamples: [],
    savedCode: {},
    savedSnippets: [],
    sessionState: { ...DEFAULT_SESSION },
    drillStats: {
      predictCorrect: 0,
      predictTotal: 0,
      bugHuntSolved: 0,
      sprintSolved: 0,
      streak: 0,
    },
  };
  saveProgress(fresh);
  return fresh;
}
