import { MODULES_0_TO_3 } from './modules0to3';
import { MODULES_4_TO_6 } from './modules4to6';
import { MODULES_7_TO_9 } from './modules7to9';
import { MODULES_10_TO_12 } from './modules10to12';
import {
  EXAM_BRIDGE_SECTIONS,
  EXAM_EXERCISES,
  MODULE_13_EXAM_ARENA,
} from './module13ExamArena';
import type { CodingMission, ConceptQuestion, CurriculumModule, MiniExample } from './types';

export * from './types';
export { EXAM_BRIDGE_SECTIONS, EXAM_EXERCISES, MODULE_13_EXAM_ARENA };

export const LEARNING_MODULES: CurriculumModule[] = [
  ...MODULES_0_TO_3,
  ...MODULES_4_TO_6,
  ...MODULES_7_TO_9,
  ...MODULES_10_TO_12,
];

export const ALL_MODULES: CurriculumModule[] = [
  ...LEARNING_MODULES,
  MODULE_13_EXAM_ARENA,
];

export function getAllExamples(): MiniExample[] {
  return ALL_MODULES.flatMap((m) => m.examples);
}

export function getAllMissions(): CodingMission[] {
  return ALL_MODULES.flatMap((m) => m.missions);
}

export function getAllConceptTasks(): ConceptQuestion[] {
  return ALL_MODULES.flatMap((m) => m.conceptTasks ?? []);
}
