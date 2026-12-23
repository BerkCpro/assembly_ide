import type { ExerciseValidationSpec } from '../engine/validator';

export interface MiniExample {
  id: string;
  title: string;
  description: string;
  focusPoint: string;
  code: string;
  runWrapper?: { prefix: string; suffix: string };
}

export interface SlideStepExample {
  title: string;
  /** Visual step-by-step lines: arrows, bit math, memory boxes, or LOOP expansion */
  lines: string[];
  /** Optional caption explaining what to notice */
  note?: string;
  /** Optional runnable 8086 snippet (template-free when module doesn't teach templates!) */
  runnableCode?: string;
  /** Optional invisible wrapper for running isolated fragments inside the debugger */
  runWrapper?: { prefix: string; suffix: string };
}

export interface BeforeAfterRow {
  item: string;
  before: string;
  after: string;
  note: string;
}

export interface LessonSection {
  heading: string;
  /** 1. Ne işe yarar? (Neden var?) — günlük dil / C-Python benzetmesi */
  why: string;
  /** 2. Nasıl yazılır? (Sözdizimi) */
  syntax: {
    pattern: string;
    breakdown: string[];
  };
  /** 3. Slayt Tarzı Adım Adım Örnek (1–3 adet) */
  slideExamples: SlideStepExample[];
  /** 4. Öncesi / Sonrası Tablosu */
  beforeAfter: BeforeAfterRow[];
  /** 5. Sınav Tuzağı / Sık Hata */
  examTrap: string;
}

export interface ConceptQuestion {
  id: string;
  title: string;
  taskGoal: string;
  givenData: string;
  stepChecklist: string[];
  expectedSummary: string;
  inputType: 'choice' | 'text';
  choices?: string[];
  acceptedAnswers: string[];
  explanation: string;
  hint: string;
}

export interface CodingMission {
  id: string;
  title: string;
  difficulty: 'Kolay' | 'Orta' | 'Sınav Seviyesi';
  usesBadge: string;
  /** 4-part crystal-clear prompt (understandable without hints!) */
  taskGoal: string;
  givenData: string;
  stepChecklist: string[];
  expectedSummary: string;
  starterCode: string;
  hints: [string, string, string];
  solutionCode: string;
  validation: ExerciseValidationSpec;
  pdfNumber?: number;
  prereqModules?: string;
}

export interface CurriculumModule {
  id: string;
  number: number;
  tag: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  sections: LessonSection[];
  conceptTasks?: ConceptQuestion[];
  examples: MiniExample[];
  missions: CodingMission[];
}
