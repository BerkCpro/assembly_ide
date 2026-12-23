import { describe, expect, it } from 'vitest';
import { ALL_MODULES, getAllExamples, getAllMissions } from '../index';
import { assemble, Emulator8086, validateExercise } from '../../engine';
import { generatePredictQuestion, PREDICT_CATEGORIES } from '../../drills/predictGenerator';
import { generateBugHuntChallenge, BUG_HUNT_TEMPLATE_COUNT } from '../../drills/bugHuntGenerator';
import {
  checkConceptAnswer,
  CONCEPT_TEMPLATE_COUNT,
  generateConceptDrill,
} from '../../drills/conceptGenerator';
import {
  generateSprintChallenge,
  SPRINT_TEMPLATE_COUNT,
  SPRINT_TOPIC_METAS,
} from '../../drills/sprintGenerator';

describe('14-Module Pedagogical Curriculum & Drill Generators Integrity', () => {
  it('has exactly 14 ordered modules (0..13) with zero duplicate module numbers', () => {
    expect(ALL_MODULES).toHaveLength(14);
    const nums = ALL_MODULES.map((m) => m.number);
    expect(nums).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  });

  it('enforces strict pedagogical purity: conceptTasks in Modules 0–1, no untaught boilerplate in Modules 2, 5, 6', () => {
    for (const idx of [0, 1]) {
      const mod = ALL_MODULES[idx];
      expect(mod.examples, `Module ${idx} should not have code examples`).toHaveLength(0);
      expect(mod.missions, `Module ${idx} should not have coding missions`).toHaveLength(0);
      expect(
        mod.conceptTasks?.length ?? 0,
        `Module ${idx} should have at least 4 conceptTasks`,
      ).toBeGreaterThanOrEqual(4);
    }

    const forbiddenEarly = [
      '.model',
      '.stack',
      '.data',
      '.code',
      '@data',
      'proc',
      'endp',
      'macro',
      'endm',
      'int 21h',
    ];

    for (const modIdx of [2, 5, 6]) {
      const mod = ALL_MODULES[modIdx];
      const allCodeBlocks = [
        ...mod.examples.map((e) => ({ label: e.id, code: e.code })),
        ...mod.missions.map((m) => ({ label: m.id, code: m.solutionCode })),
      ];
      for (const blk of allCodeBlocks) {
        const lower = blk.code.toLowerCase();
        for (const token of forbiddenEarly) {
          expect(
            lower.includes(token),
            `Pedagogical violation in ${blk.label}: contains untaught '${token}'`,
          ).toBe(false);
        }
      }
    }
  });

  it('every LessonSection across all 14 modules has all 5 required pedagogical parts', () => {
    for (const mod of ALL_MODULES) {
      expect(mod.sections.length, `Module ${mod.number} has no lesson sections`).toBeGreaterThan(0);
      for (const sec of mod.sections) {
        expect(sec.why.trim().length, `${mod.id}/${sec.heading} missing why`).toBeGreaterThan(0);
        expect(
          sec.syntax.pattern.trim().length,
          `${mod.id}/${sec.heading} missing syntax.pattern`,
        ).toBeGreaterThan(0);
        expect(
          sec.syntax.breakdown.length,
          `${mod.id}/${sec.heading} missing syntax.breakdown`,
        ).toBeGreaterThan(0);
        expect(
          sec.slideExamples.length,
          `${mod.id}/${sec.heading} missing slideExamples`,
        ).toBeGreaterThan(0);
        expect(
          sec.beforeAfter.length,
          `${mod.id}/${sec.heading} missing beforeAfter`,
        ).toBeGreaterThan(0);
        expect(
          sec.examTrap.trim().length,
          `${mod.id}/${sec.heading} missing examTrap`,
        ).toBeGreaterThan(0);
      }
    }
  });

  it('assembles and runs every mini-example and runnable slide example across all 14 modules cleanly', () => {
    const examples = getAllExamples();
    expect(examples.length).toBeGreaterThanOrEqual(15);

    const wrap = (code: string, wrapper?: { prefix: string; suffix: string }) =>
      wrapper ? `${wrapper.prefix}\n${code}\n${wrapper.suffix}` : code;

    for (const ex of examples) {
      const compiled = assemble(wrap(ex.code, ex.runWrapper));
      expect(
        compiled.ok,
        `Example ${ex.id} failed to compile: ${JSON.stringify(compiled.diagnostics)}`,
      ).toBe(true);
      const cpu = new Emulator8086(compiled);
      const state = cpu.run();
      expect(state.error, `Example ${ex.id} runtime error: ${state.error?.message}`).toBeNull();
    }

    let runnableSlideCount = 0;
    for (const mod of ALL_MODULES) {
      for (const sec of mod.sections) {
        for (const slideEx of sec.slideExamples) {
          if (!slideEx.runnableCode) continue;
          runnableSlideCount++;
          const compiled = assemble(wrap(slideEx.runnableCode, slideEx.runWrapper));
          expect(
            compiled.ok,
            `Slide example "${slideEx.title}" (${mod.id}) failed to compile: ${JSON.stringify(compiled.diagnostics)}`,
          ).toBe(true);
          const cpu = new Emulator8086(compiled);
          const state = cpu.run();
          expect(
            state.error,
            `Slide example "${slideEx.title}" (${mod.id}) runtime error: ${state.error?.message}`,
          ).toBeNull();
        }
      }
    }
    expect(runnableSlideCount).toBeGreaterThan(0);
  });

  it('validates every single module & PDF exam mission reference solution (including isolated fragments)', () => {
    const missions = getAllMissions();
    expect(missions.length).toBeGreaterThanOrEqual(28);

    for (const mission of missions) {
      const report = validateExercise(mission.solutionCode, mission.validation);
      expect(
        report.passed,
        `Mission ${mission.id} failed: ${JSON.stringify(report.checks, null, 2)}`,
      ).toBe(true);
    }
  });

  it('aligns Infinite Practice topics 1-to-1 with all 14 modules (0..13) plus Mixed', () => {
    expect(SPRINT_TOPIC_METAS).toHaveLength(15);
    const modNums = SPRINT_TOPIC_METAS.map((m) => m.moduleNumber);
    expect(modNums).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, null]);
    expect(SPRINT_TOPIC_METAS[0].kind).toBe('concept');
    expect(SPRINT_TOPIC_METAS[1].kind).toBe('concept');
    for (let i = 2; i <= 13; i++) {
      expect(SPRINT_TOPIC_METAS[i].kind).toBe('code');
    }
  });

  it('generates valid 4-part Concept drills for Modules 0 and 1', () => {
    expect(CONCEPT_TEMPLATE_COUNT).toBe(8);
    for (const modNum of [0, 1] as const) {
      for (let i = 0; i < 4; i++) {
        const q = generateConceptDrill(modNum, i);
        expect(q.taskGoal.length).toBeGreaterThan(5);
        expect(q.givenData.length).toBeGreaterThan(3);
        expect(q.stepChecklist.length).toBeGreaterThan(0);
        expect(q.expectedSummary.length).toBeGreaterThan(3);
        expect(
          checkConceptAnswer(q, q.acceptedAnswers[0]),
          `Concept drill mod ${modNum} #${i} (${q.title}) failed self-check`,
        ).toBe(true);
      }
    }
  });

  it('generates valid Predict questions across all 10 categories with module labels', () => {
    expect(PREDICT_CATEGORIES).toHaveLength(11); // 10 + 'Tümü (Karışık)'
    for (const cat of PREDICT_CATEGORIES) {
      const q = generatePredictQuestion(cat);
      expect(q.code.length).toBeGreaterThan(5);
      expect(q.askTargets.length).toBeGreaterThan(0);
      expect(q.moduleLabel.length).toBeGreaterThan(0);
    }
  });

  it('verifies all 11 Bug Hunt templates fail buggyCode and pass fixedCode', () => {
    expect(BUG_HUNT_TEMPLATE_COUNT).toBe(11);
    for (let i = 0; i < BUG_HUNT_TEMPLATE_COUNT; i++) {
      const bug = generateBugHuntChallenge(i);
      expect(bug.moduleLabel.length).toBeGreaterThan(0);
      const badReport = validateExercise(bug.buggyCode, bug.validation);
      expect(badReport.passed, `BugHunt #${i} (${bug.trapType}) buggyCode unexpectedly passed!`).toBe(
        false,
      );
      const goodReport = validateExercise(bug.fixedCode, bug.validation);
      expect(
        goodReport.passed,
        `BugHunt #${i} (${bug.trapType}) fixedCode failed: ${JSON.stringify(goodReport.checks)}`,
      ).toBe(true);
    }
  });

  it('verifies all 4-part Sprint coding templates respect purity and pass with generated solutions', () => {
    expect(SPRINT_TEMPLATE_COUNT).toBeGreaterThanOrEqual(30);
    const forbiddenPure = [
      '.model',
      '.stack',
      '.data',
      '.code',
      '@data',
      'proc',
      'endp',
      'macro',
      'endm',
      'int 21h',
    ];
    for (let i = 0; i < SPRINT_TEMPLATE_COUNT; i++) {
      const sp = generateSprintChallenge(i);
      expect(sp.taskGoal.length, `Sprint #${i} missing taskGoal`).toBeGreaterThan(5);
      expect(sp.givenData.length, `Sprint #${i} missing givenData`).toBeGreaterThan(3);
      expect(sp.stepChecklist.length, `Sprint #${i} missing stepChecklist`).toBeGreaterThan(0);
      expect(sp.expectedSummary.length, `Sprint #${i} missing expectedSummary`).toBeGreaterThan(3);

      if ([2, 5, 6, 10, 12].includes(sp.moduleNumber)) {
        const lower = sp.solutionCode.toLowerCase();
        for (const tok of forbiddenPure) {
          expect(
            lower.includes(tok),
            `Sprint purity violation in #${i} (${sp.topic}): found '${tok}'`,
          ).toBe(false);
        }
      }

      const report = validateExercise(sp.solutionCode, sp.validation);
      expect(
        report.passed,
        `Sprint #${i} (${sp.topic} — ${sp.title}) failed: ${JSON.stringify(report.checks)}`,
      ).toBe(true);
    }
  });
});
