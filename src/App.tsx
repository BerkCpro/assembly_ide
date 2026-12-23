import { useEffect, useMemo, useState } from 'react';
import { Award, BookMarked, Cpu, Menu, Terminal, Zap } from 'lucide-react';
import { getAllConceptTasks, getAllMissions } from './curriculum';
import {
  loadProgress,
  saveProgress,
  type AppTab,
  type SavedSnippet,
  type SessionState,
  type UserProgress,
} from './store/progressStore';
import { CheatSheetDrawer } from './components/layout/CheatSheetDrawer';
import { CurriculumView } from './components/views/CurriculumView';
import { ExamArenaView } from './components/views/ExamArenaView';
import { DrillView } from './components/views/DrillView';
import { SandboxView } from './components/views/SandboxView';

export function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [activeTab, setActiveTabState] = useState<AppTab>(
    () => loadProgress().sessionState.activeTab,
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);

  const handleUpdateSession = (patch: Partial<SessionState>) => {
    setProgress((prev) => ({
      ...prev,
      sessionState: {
        ...prev.sessionState,
        ...patch,
      },
    }));
  };

  const setActiveTab = (tab: AppTab) => {
    setActiveTabState(tab);
    handleUpdateSession({ activeTab: tab });
  };

  const handleSaveSnippet = (name: string, code: string, existingId?: string): string => {
    const trimmed = name.trim() || `Kayıt ${progress.savedSnippets.length + 1}`;
    const id = existingId ?? `snip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const updatedAt = new Date().toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    setProgress((prev) => {
      const idx = prev.savedSnippets.findIndex((s) => s.id === id);
      const nextSnippet: SavedSnippet = { id, name: trimmed, code, updatedAt };
      const savedSnippets =
        idx >= 0
          ? prev.savedSnippets.map((s) => (s.id === id ? nextSnippet : s))
          : [nextSnippet, ...prev.savedSnippets];
      return { ...prev, savedSnippets };
    });
    return id;
  };

  const handleDeleteSnippet = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      savedSnippets: prev.savedSnippets.filter((s) => s.id !== id),
    }));
  };

  const totalMissions = useMemo(
    () => getAllMissions().length + getAllConceptTasks().length,
    [],
  );
  const completedCount = progress.completedMissions.length;

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCheatSheetOpen((v) => !v);
      }
      if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const handleCompleteMission = (missionId: string) => {
    setProgress((prev) => {
      if (prev.completedMissions.includes(missionId)) return prev;
      return {
        ...prev,
        completedMissions: [...prev.completedMissions, missionId],
      };
    });
  };

  const handleViewExample = (exampleId: string) => {
    setProgress((prev) => {
      if (prev.viewedExamples.includes(exampleId)) return prev;
      return {
        ...prev,
        viewedExamples: [...prev.viewedExamples, exampleId],
      };
    });
  };

  const handleSaveCode = (key: string, code: string) => {
    setProgress((prev) => ({
      ...prev,
      savedCode: {
        ...prev.savedCode,
        [key]: code,
      },
    }));
  };

  const handleRecordPredict = (correct: boolean) => {
    setProgress((prev) => ({
      ...prev,
      drillStats: {
        ...prev.drillStats,
        predictTotal: prev.drillStats.predictTotal + 1,
        predictCorrect: prev.drillStats.predictCorrect + (correct ? 1 : 0),
        streak: correct ? prev.drillStats.streak + 1 : 0,
      },
    }));
  };

  const handleRecordBugSolved = () => {
    setProgress((prev) => ({
      ...prev,
      drillStats: {
        ...prev.drillStats,
        bugHuntSolved: prev.drillStats.bugHuntSolved + 1,
        streak: prev.drillStats.streak + 1,
      },
    }));
  };

  const handleRecordSprintSolved = () => {
    setProgress((prev) => ({
      ...prev,
      drillStats: {
        ...prev.drillStats,
        sprintSolved: prev.drillStats.sprintSolved + 1,
        streak: prev.drillStats.streak + 1,
      },
    }));
  };

  return (
    <div className="min-h-screen bg-[#0b101b] text-slate-100">
      {/* Slim minimalist top bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0a0f1c]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1680px] items-center justify-between gap-3 px-4 py-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (activeTab !== 'curriculum') {
                  setActiveTab('curriculum');
                  setDrawerOpen(true);
                } else {
                  setDrawerOpen((v) => !v);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-800/90 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <Menu className="h-3.5 w-3.5 text-cyan-400" />
              Müfredat
            </button>

            <div className="hidden items-center gap-1.5 sm:flex">
              <Cpu className="h-4 w-4 text-cyan-400" />
              <span className="text-sm font-semibold tracking-tight text-white">8086 Studio</span>
            </div>
          </div>

          <nav className="flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('curriculum')}
              className={`rounded-md px-3 py-1.5 font-medium transition ${
                activeTab === 'curriculum'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Modüller
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('exam')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                activeTab === 'exam'
                  ? 'bg-amber-600/90 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              Sınav (1–10)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('drills')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                activeTab === 'drills'
                  ? 'bg-emerald-600/90 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              Sonsuz Pratik
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sandbox')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                activeTab === 'sandbox'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Terminal className="h-3.5 w-3.5" />
              IDE
            </button>
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-xs text-slate-400 md:inline">
              {completedCount}/{totalMissions}
            </span>
            <button
              type="button"
              onClick={() => setCheatSheetOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-800/90 px-2.5 py-1.5 text-xs font-medium text-amber-300 transition hover:bg-slate-700"
            >
              <BookMarked className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Kopya Kağıdı</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1680px] px-4 py-3">
        {activeTab === 'curriculum' && (
          <CurriculumView
            progress={progress}
            drawerOpen={drawerOpen}
            onCloseDrawer={() => setDrawerOpen(false)}
            onCompleteMission={handleCompleteMission}
            onViewExample={handleViewExample}
            onSaveCode={handleSaveCode}
            onUpdateSession={handleUpdateSession}
            onGoToExam={() => setActiveTab('exam')}
          />
        )}
        {activeTab === 'exam' && (
          <ExamArenaView
            progress={progress}
            onCompleteMission={handleCompleteMission}
            onSaveCode={handleSaveCode}
            onUpdateSession={handleUpdateSession}
          />
        )}
        {activeTab === 'drills' && (
          <DrillView
            progress={progress}
            onRecordPredict={handleRecordPredict}
            onRecordBugSolved={handleRecordBugSolved}
            onRecordSprintSolved={handleRecordSprintSolved}
            onUpdateSession={handleUpdateSession}
          />
        )}
        {activeTab === 'sandbox' && (
          <SandboxView
            progress={progress}
            onUpdateSession={handleUpdateSession}
            onSaveSnippet={handleSaveSnippet}
            onDeleteSnippet={handleDeleteSnippet}
          />
        )}
      </main>

      <CheatSheetDrawer open={cheatSheetOpen} onClose={() => setCheatSheetOpen(false)} />
    </div>
  );
}

export default App;
