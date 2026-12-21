import { useEffect, useState } from 'react';
import {
  Activity,
  BookMarked,
  BookOpen,
  BookOpenText,
  BrainCircuit,
  Clapperboard,
  Cpu,
  Download,
  Film,
  FolderOpen,
  GitBranch,
  Globe,
  Globe2,
  GraduationCap,
  HardDrive,
  Headphones,
  HelpCircle,
  Layers,
  Library,
  ListChecks,
  Menu,
  PlusCircle,
  Rocket,
  ScanFace,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  Wand2,
  Workflow,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { AutosaveStatus, FormatId, NavSection, NexoProject, StorySeedInput } from './types';
import {
  loadActiveProjectId,
  loadProjects,
  saveActiveProjectId,
  saveProjects,
} from './lib/storage';
import { saveProjectsToIndexedDB } from './lib/indexedDbStore';
import { generateUniverseFromSeed, uid } from './lib/storyGenerator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { InstallGuideModal } from './components/InstallGuideModal';
import { OfflineIndicator } from './components/OfflineIndicator';

import { HomeUniversesView } from './views/HomeUniversesView';
import { CreateStoryView } from './views/CreateStoryView';
import { UniverseView } from './views/UniverseView';
import { WorldEngineView } from './views/WorldEngineView';
import { StoryCompilerView } from './views/StoryCompilerView';
import { MemoryView } from './views/MemoryView';
import { CharactersView } from './views/CharactersView';
import { CharacterConsistencyView } from './views/CharacterConsistencyView';
import { StoryChaptersView } from './views/StoryChaptersView';
import { FormatsStudioView } from './views/FormatsStudioView';
import { InfiniteCanvasView } from './views/InfiniteCanvasView';
import { EffectsLibraryView } from './views/EffectsLibraryView';
import { ActionDirectorView } from './views/ActionDirectorView';
import { SceneConnectorView } from './views/SceneConnectorView';
import { DirectorView } from './views/DirectorView';
import { LearningView } from './views/LearningView';
import { TeachNexoView } from './views/TeachNexoView';
import { UpdatesView } from './views/UpdatesView';
import { QualityLabView } from './views/QualityLabView';
import { RecoverySystemView } from './views/RecoverySystemView';
import { ProductionBibleView } from './views/ProductionBibleView';
import { NexoFlowView } from './views/NexoFlowView';
import { NexoCinemaView } from './views/NexoCinemaView';
import { VirtualScreeningLabView } from './views/VirtualScreeningLabView';
import { NexoAudioView } from './views/NexoAudioView';
import { ModelBridgeView } from './views/ModelBridgeView';
import { ResourcesCenterView } from './views/ResourcesCenterView';
import { NexoRepairView } from './views/NexoRepairView';
import { OpenStudioView } from './views/OpenStudioView';
import { ProductionView } from './views/ProductionView';
import { PublishView } from './views/PublishView';
import { ExportView } from './views/ExportView';
import { HelpView } from './views/HelpView';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof FolderOpen; group: string }[] = [
  { id: 'inicio', label: 'NexoVerse Universe', icon: FolderOpen, group: 'Proyecto' },
  { id: 'crear', label: 'Crear historia', icon: PlusCircle, group: 'Proyecto' },
  { id: 'open_studio', label: 'OPEN STUDIO', icon: Activity, group: 'Proyecto' },
  { id: 'universo', label: 'Universo', icon: Globe, group: 'Creación' },
  { id: 'world', label: 'WORLD ENGINE', icon: Globe2, group: 'Creación' },
  { id: 'compiler', label: 'STORY COMPILER', icon: Wand2, group: 'Creación' },
  { id: 'memoria', label: 'Memoria del Universo', icon: BrainCircuit, group: 'Creación' },
  { id: 'personajes', label: 'Personajes · Lock', icon: Users, group: 'Creación' },
  { id: 'consistencia', label: 'NEXO CONSISTENCY', icon: ScanFace, group: 'Creación' },
  { id: 'historia', label: 'Capítulos', icon: BookOpen, group: 'Creación' },
  { id: 'biblia', label: 'PRODUCTION BIBLE', icon: BookOpenText, group: 'Creación' },
  { id: 'formatos', label: 'Formatos', icon: Layers, group: 'Estudio' },
  { id: 'lienzo', label: 'NEXO INFINITY', icon: Film, group: 'Estudio' },
  { id: 'cinema', label: 'NEXO CINEMA', icon: Clapperboard, group: 'Estudio' },
  { id: 'screening', label: 'SCREENING LAB', icon: Sparkles, group: 'Estudio' },
  { id: 'audio', label: 'NEXO AUDIO DIRECTOR', icon: Headphones, group: 'Estudio' },
  { id: 'efectos', label: 'Biblioteca de Efectos', icon: Sparkles, group: 'Estudio' },
  { id: 'accion', label: 'ACTION DIRECTOR', icon: Zap, group: 'Estudio' },
  { id: 'conexiones', label: 'SCENE CONNECTOR', icon: GitBranch, group: 'Estudio' },
  { id: 'mind', label: 'NEXO MIND', icon: Wand2, group: 'Estudio' },
  { id: 'flow', label: 'NEXO FLOW', icon: Workflow, group: 'Estudio' },
  { id: 'aprendizaje', label: 'Aprendizaje NEXO', icon: GraduationCap, group: 'Inteligencia' },
  { id: 'ensenar', label: 'Enséñale a NEXO', icon: BookMarked, group: 'Inteligencia' },
  { id: 'actualizaciones', label: 'Actualizaciones', icon: Rocket, group: 'Inteligencia' },
  { id: 'calidad', label: 'NEXO QUALITY LAB', icon: ShieldCheck, group: 'Inteligencia' },
  { id: 'recovery', label: 'RECOVERY SYSTEM', icon: HardDrive, group: 'Inteligencia' },
  { id: 'reparacion', label: 'NEXO REPAIR', icon: Wrench, group: 'Inteligencia' },
  { id: 'modelos', label: 'MODEL BRIDGE', icon: Cpu, group: 'Inteligencia' },
  { id: 'produccion', label: 'PRODUCTION MANAGER', icon: ListChecks, group: 'Salida' },
  { id: 'recursos', label: 'Recursos y Versiones', icon: Library, group: 'Salida' },
  { id: 'publicar', label: 'Publicar', icon: Share2, group: 'Salida' },
  { id: 'exportar', label: 'EXPORT MASTER', icon: Download, group: 'Salida' },
  { id: 'ayuda', label: 'Ayuda', icon: HelpCircle, group: 'Salida' },
];

const NAV_GROUPS = ['Proyecto', 'Creación', 'Estudio', 'Inteligencia', 'Salida'];

export default function App() {
  const [projects, setProjects] = useState<NexoProject[]>(() => loadProjects());
  const [activeId, setActiveId] = useState<string>(() => loadActiveProjectId(projects));
  const [section, setSection] = useState<NavSection>('inicio');
  const [activeFormat, setActiveFormat] = useState<FormatId>('novela');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [triggerVideoPlayer, setTriggerVideoPlayer] = useState(false);
  const [preselectedEffectFrameId, setPreselectedEffectFrameId] = useState<string | null>(null);
  const [autosaveStatus, setAutosaveStatus] = useState<AutosaveStatus>('guardado');
  const [lastAutosaveAt, setLastAutosaveAt] = useState<string | null>(() => new Date().toISOString());

  const activeProject = projects.find((p) => p.id === activeId) || projects[0];

  useEffect(() => {
    setAutosaveStatus('guardando');
    const ok = saveProjects(projects);
    let cancelled = false;
    void saveProjectsToIndexedDB(projects).then((res) => {
      if (cancelled) return;
      if (ok) {
        setAutosaveStatus('guardado');
        setLastAutosaveAt(res.syncedAt || new Date().toISOString());
      } else {
        setAutosaveStatus('error');
      }
    }).catch(() => {
      if (cancelled) return;
      setAutosaveStatus(ok ? 'guardado' : 'error');
      if (ok) setLastAutosaveAt(new Date().toISOString());
    });
    return () => {
      cancelled = true;
    };
  }, [projects]);

  useEffect(() => {
    if (activeProject) saveActiveProjectId(activeProject.id);
  }, [activeProject]);

  const navigate = (next: NavSection, fmt?: FormatId) => {
    setSection(next);
    if (fmt) setActiveFormat(fmt);
    if (next !== 'efectos') setPreselectedEffectFrameId(null);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openVideoFromFlow = () => {
    setSection('lienzo');
    setTriggerVideoPlayer(true);
    setMobileMenuOpen(false);
  };

  const openEffectsLibrary = (frameId?: string) => {
    setPreselectedEffectFrameId(frameId || null);
    setSection('efectos');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateActiveProject = (updater: (p: NexoProject) => NexoProject) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === activeProject.id ? updater(p) : p))
    );
  };

  const replaceActiveProject = (updated: NexoProject) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleCreateUniverse = (seed: StorySeedInput) => {
    const newProj = generateUniverseFromSeed(seed);
    setProjects((prev) => [newProj, ...prev]);
    setActiveId(newProj.id);
    navigate('lienzo');
  };

  const handleCreateProjectFromPlan = (newProj: NexoProject) => {
    setProjects((prev) => [newProj, ...prev]);
    setActiveId(newProj.id);
    navigate('produccion');
  };

  const handleOpenProject = (id: string) => {
    setActiveId(id);
    navigate('lienzo');
  };

  const handleDuplicateProject = (id: string) => {
    const src = projects.find((p) => p.id === id);
    if (!src) return;
    const now = new Date().toISOString();
    const copy: NexoProject = {
      ...JSON.parse(JSON.stringify(src)),
      id: uid('proj'),
      title: `${src.title} (copia)`,
      createdAt: now,
      updatedAt: now,
    };
    setProjects((prev) => [copy, ...prev]);
    setActiveId(copy.id);
  };

  const handleDeleteProject = (id: string) => {
    if (projects.length <= 1) return;
    const remaining = projects.filter((p) => p.id !== id);
    setProjects(remaining);
    if (activeId === id) {
      setActiveId(remaining[0].id);
    }
  };

  const handleImportProject = (imported: NexoProject) => {
    setProjects((prev) => [imported, ...prev]);
    setActiveId(imported.id);
  };

  return (
    <div className="nexoverse-backdrop relative min-h-screen text-[#ECEFF6]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] flex-col border-r border-violet-300/[0.12] bg-[#080A18]/85 backdrop-blur-xl lg:flex">
        <div className="flex h-16 items-center border-b border-violet-300/[0.1] px-5">
          <button
            type="button"
            onClick={() => navigate('inicio')}
            className="group flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left"
          >
            <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500/25 to-blue-600/20 p-0.5 ring-1 ring-[#EAB44A]/40 shadow-[0_0_18px_-4px_rgba(234,180,74,0.45)] transition-transform group-hover:scale-105">
              <img src="/icon.svg" alt="" className="h-full w-full rounded-md" />
            </div>
            <span className="font-display text-lg font-semibold tracking-tight text-[#F7F4EC]">
              NexoVerse Studio
            </span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Navegación del estudio">
          {NAV_GROUPS.map((grp) => (
            <div key={grp} className="space-y-1">
              <p className="px-3 pb-1 text-[11px] font-medium text-[#7E88AD]">{grp}</p>
              {NAV_ITEMS.filter((i) => i.group === grp).map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium whitespace-nowrap transition-all duration-200 active:scale-[0.985] ${
                      active
                        ? 'bg-gradient-to-r from-[#EAB44A]/20 via-violet-500/20 to-blue-500/10 text-[#FBE1A0] ring-1 ring-[#EAB44A]/35 shadow-[0_0_24px_-10px_rgba(234,180,74,0.55)]'
                        : 'text-[#AEB7D1] hover:bg-violet-400/[0.08] hover:text-white'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#EAB44A]' : 'text-[#848FB5]'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-violet-300/[0.1] p-4 space-y-2.5 bg-gradient-to-t from-[#060712] to-transparent">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#7BE0B2]">Modo gratuito · Sin claves</p>
            <button
              type="button"
              onClick={() => navigate('recovery')}
              className="mt-1 flex w-full items-center justify-between gap-2 text-left text-[11px] text-[#AEB7D1] hover:text-white"
            >
              <span className="truncate">
                {autosaveStatus === 'guardando'
                  ? 'Autoguardando…'
                  : autosaveStatus === 'error'
                    ? 'Error al guardar'
                    : 'Guardado local'}
              </span>
              <span className="font-mono-num shrink-0 text-[10px] text-[#7BE0B2]">
                {lastAutosaveAt
                  ? new Date(lastAutosaveAt).toLocaleTimeString('es-ES', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : ''}
              </span>
            </button>
            <p className="mt-1.5 text-[11px] text-[#7E88AD]">Historia abierta</p>
            <p className="truncate text-xs font-semibold text-[#F7F4EC]">{activeProject.title}</p>
          </div>
          <PWAInstallButton fullWidth onOpenGuide={() => setInstallModalOpen(true)} />
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="lg:pl-[260px]">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-violet-300/[0.1] bg-[#070914]/80 px-4 backdrop-blur-xl sm:px-6 lg:h-16">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('inicio')}
              className="flex items-center gap-2 lg:hidden whitespace-nowrap shrink-0"
            >
              <img src="/icon.svg" alt="" className="h-7 w-7 rounded-md ring-1 ring-[#EAB44A]/40" />
              <span className="font-display text-base font-semibold text-[#F7F4EC]">
                NexoVerse Studio
              </span>
            </button>

            <div className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
              <span className="text-[#9EA7C2] truncate max-w-[260px]">{activeProject.title}</span>
              <span className="text-violet-400/50" aria-hidden="true">/</span>
              <span className="font-medium text-[#FBE1A0] whitespace-nowrap">
                {NAV_ITEMS.find((n) => n.id === section)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block lg:hidden">
              <PWAInstallButton compact onOpenGuide={() => setInstallModalOpen(true)} />
            </div>
            <button
              type="button"
              onClick={() => navigate('crear')}
              className="btn-gold flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-4 text-xs font-semibold sm:text-sm"
            >
              <Clapperboard className="h-4 w-4 shrink-0" />
              <span>Crear universo</span>
            </button>
          </div>
        </header>

        {/* Active View with Smooth Transition */}
        <main
          key={section}
          className="animate-view-enter mx-auto w-full max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8"
        >
          {section === 'inicio' && (
            <HomeUniversesView
              projects={projects}
              activeProjectId={activeProject.id}
              onOpenProject={handleOpenProject}
              onDuplicateProject={handleDuplicateProject}
              onDeleteProject={handleDeleteProject}
              onNavigate={navigate}
              onCreateProjectFromPlan={handleCreateProjectFromPlan}
            />
          )}
          {section === 'crear' && (
            <CreateStoryView onCreateUniverse={handleCreateUniverse} />
          )}
          {section === 'universo' && (
            <UniverseView project={activeProject} onUpdateProject={updateActiveProject} />
          )}
          {section === 'world' && (
            <WorldEngineView
              project={activeProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'compiler' && (
            <StoryCompilerView
              activeProject={activeProject}
              onCreateCompiledProject={(newProj) => {
                setProjects((prev) => [newProj, ...prev]);
                setActiveId(newProj.id);
                navigate('lienzo');
              }}
              onNavigate={navigate}
            />
          )}
          {section === 'memoria' && (
            <MemoryView
              project={activeProject}
              onUpdateProject={updateActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'personajes' && (
            <CharactersView
              project={activeProject}
              onUpdateProject={updateActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'consistencia' && (
            <CharacterConsistencyView
              project={activeProject}
              onUpdateProject={updateActiveProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'historia' && (
            <StoryChaptersView project={activeProject} onUpdateProject={updateActiveProject} />
          )}
          {section === 'formatos' && (
            <FormatsStudioView
              project={activeProject}
              activeFormat={activeFormat}
              onSelectFormat={setActiveFormat}
              onUpdateProject={updateActiveProject}
            />
          )}
          {section === 'lienzo' && (
            <InfiniteCanvasView
              project={activeProject}
              onUpdateProject={updateActiveProject}
              externalVideoOpen={triggerVideoPlayer}
              onCloseExternalVideo={() => setTriggerVideoPlayer(false)}
              onOpenEffectsLibrary={openEffectsLibrary}
              onNavigate={navigate}
            />
          )}
          {section === 'efectos' && (
            <EffectsLibraryView
              project={activeProject}
              preselectedFrameId={preselectedEffectFrameId}
              onClearPreselectedFrame={() => setPreselectedEffectFrameId(null)}
              onUpdateProject={updateActiveProject}
              onNavigate={navigate}
              onOpenVideoPlayer={openVideoFromFlow}
            />
          )}
          {section === 'accion' && (
            <ActionDirectorView
              project={activeProject}
              onUpdateProject={updateActiveProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'conexiones' && (
            <SceneConnectorView
              project={activeProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'mind' && (
            <DirectorView
              project={activeProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'aprendizaje' && (
            <LearningView
              project={activeProject}
              onUpdateProject={updateActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'ensenar' && (
            <TeachNexoView
              project={activeProject}
              onUpdateProject={updateActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'actualizaciones' && (
            <UpdatesView
              project={activeProject}
              onApplyProject={replaceActiveProject}
            />
          )}
          {section === 'calidad' && (
            <QualityLabView
              project={activeProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'recovery' && (
            <RecoverySystemView
              project={activeProject}
              autosaveStatus={autosaveStatus}
              lastAutosaveAt={lastAutosaveAt}
              onApplyProject={replaceActiveProject}
              onImportProject={handleImportProject}
              onNavigate={navigate}
            />
          )}
          {section === 'biblia' && (
            <ProductionBibleView
              project={activeProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'flow' && (
            <NexoFlowView
              project={activeProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
              onOpenVideoPlayer={openVideoFromFlow}
            />
          )}
          {section === 'cinema' && (
            <NexoCinemaView
              project={activeProject}
              onUpdateProject={updateActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'screening' && (
            <VirtualScreeningLabView
              project={activeProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'audio' && (
            <NexoAudioView
              project={activeProject}
              onUpdateProject={updateActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'modelos' && (
            <ModelBridgeView
              project={activeProject}
              onUpdateProject={updateActiveProject}
            />
          )}
          {section === 'reparacion' && (
            <NexoRepairView
              project={activeProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'open_studio' && (
            <OpenStudioView project={activeProject} onNavigate={navigate} />
          )}
          {section === 'recursos' && (
            <ResourcesCenterView
              project={activeProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'produccion' && (
            <ProductionView
              project={activeProject}
              onUpdateProject={updateActiveProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'publicar' && (
            <PublishView
              project={activeProject}
              onUpdateProject={updateActiveProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'exportar' && (
            <ExportView
              project={activeProject}
              onImportProject={handleImportProject}
              onApplyProject={replaceActiveProject}
              onNavigate={navigate}
            />
          )}
          {section === 'ayuda' && (
            <HelpView onOpenInstallGuide={() => setInstallModalOpen(true)} />
          )}
        </main>
      </div>

      {/* Mobile Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Navegación principal móvil"
        className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-5 items-center border-t border-violet-300/[0.14] bg-[#070914]/92 backdrop-blur-xl lg:hidden"
      >
        {(
          [
            { id: 'inicio', label: 'Universe', icon: FolderOpen },
            { id: 'lienzo', label: 'INFINITY', icon: Film },
            { id: 'mind', label: 'MIND', icon: Wand2 },
            { id: 'flow', label: 'FLOW', icon: Workflow },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.id)}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors active:scale-95 ${
                active ? 'text-[#EAB44A]' : 'text-[#9EA7C2]'
              }`}
            >
              {active && (
                <span className="absolute top-0 h-[2px] w-8 rounded-full bg-gradient-to-r from-violet-400 via-[#EAB44A] to-blue-400" />
              )}
              <Icon className="h-5 w-5" />
              <span className="text-[11px] font-medium leading-none">{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors active:scale-95 ${
            mobileMenuOpen ? 'text-[#EAB44A]' : 'text-[#9EA7C2]'
          }`}
        >
          <Menu className="h-5 w-5" />
          <span className="text-[11px] font-medium leading-none">Menú</span>
        </button>
      </nav>

      {/* Mobile Full Studio Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="max-h-[85vh] w-full overflow-y-auto rounded-t-3xl border-t border-violet-300/[0.2] bg-gradient-to-b from-[#131730] to-[#0A0C1A] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-violet-200/25" />
            <div className="flex items-center justify-between border-b border-violet-300/[0.12] pb-3">
              <div>
                <p className="font-display text-lg font-semibold text-[#F7F4EC]">NexoVerse Studio</p>
                <p className="truncate text-xs text-[#9EA7C2] max-w-[240px]">{activeProject.title}</p>
              </div>
              <button
                type="button"
                aria-label="Cerrar menú"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/[0.08] text-[#F7F4EC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`flex min-h-[48px] items-center gap-2 rounded-xl border px-3 text-left text-xs font-medium transition-all active:scale-[0.98] ${
                      active
                        ? 'border-[#EAB44A]/50 bg-gradient-to-r from-[#EAB44A]/20 to-violet-500/20 text-[#FBE1A0]'
                        : 'border-violet-300/[0.1] bg-[#0B0E1E]/80 text-[#E6E8EE]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#EAB44A]" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5">
              <PWAInstallButton
                fullWidth
                onOpenGuide={() => {
                  setMobileMenuOpen(false);
                  setInstallModalOpen(true);
                }}
              />
            </div>
          </div>
        </div>
      )}

      <InstallGuideModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
      />
      <OfflineIndicator />
    </div>
  );
}
