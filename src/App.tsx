import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  Columns2,
  Compass,
  EyeOff,
  Flame,
  Lock,
  PanelLeft,
  PanelLeftClose,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { ArchivePinModal, type ArchivePinMode } from './components/ArchivePinModal';
import { CommandPalette, type CommandAction } from './components/CommandPalette';
import { Composer } from './components/Composer';
import { DistillAndBurnModal } from './components/DistillAndBurnModal';
import { ExportMenu } from './components/ExportMenu';
import { InsightsModal } from './components/InsightsModal';
import { MessageBubble } from './components/MessageBubble';
import { MobileHeaderMenu } from './components/MobileHeaderMenu';
import { PersonaCustomizer } from './components/PersonaCustomizer';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { SessionDetailsPopover } from './components/SessionDetailsPopover';
import { ShortcutsModal } from './components/ShortcutsModal';
import { Sidebar } from './components/Sidebar';
import { SimilarReflectionsModal } from './components/SimilarReflectionsModal';
import { SplitReplayView } from './components/SplitReplayView';
import { ToastStack } from './components/ToastStack';
import { SHORTCUT_REGISTRY } from './constants/shortcuts';
import { useArchiveLock } from './hooks/useArchiveLock';
import { useGlobalShortcuts, type ActiveModal } from './hooks/useGlobalShortcuts';
import { useIdleLock } from './hooks/useIdleLock';
import { useMonologueStore } from './hooks/useMonologueStore';
import { useNotifications } from './hooks/useNotifications';
import { usePastMeEcho } from './hooks/usePastMeEcho';
import { useTheme } from './hooks/useTheme';
import { detectRuminationLoop } from './nlp/loopDetector';
import type { MessageRole } from './types/monologue';
import { formatRelativeUpdated, getTimeGapLabel } from './utils/time';

export function App() {
  const { toast, undoPayload, showNotice, showUndo, triggerUndo } =
    useNotifications();

  const {
    isHydrated,
    sessions,
    activeSession,
    selectSession,
    createNewSession,
    createEphemeralSession,
    renameSession,
    deleteSession,
    sendMessage,
    flipMessageRole,
    editMessage,
    deleteMessage,
    updatePersonas,
    updateSessionDetails,
    distillAndBurnSession,
    archiveSession,
    unarchiveSession,
    importJson,
    exportJson,
    exportMarkdown,
    exportAllBackup,
    resetAllData,
  } = useMonologueStore({ showNotice, showUndo });

  const { theme, cycleTheme } = useTheme(activeSession.id);
  const {
    hasPin: hasArchivePin,
    isArchiveLocked,
    requireOnLaunch,
    unlock: unlockArchive,
    lock: lockArchive,
    setPin: setArchivePin,
    removePin: removeArchivePin,
    toggleRequireOnLaunch,
  } = useArchiveLock();

  const [activeRole, setActiveRole] = useState<MessageRole>('me');
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [pinModalMode, setPinModalMode] = useState<ArchivePinMode>('unlock');
  const [distillTargetId, setDistillTargetId] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [splitView, setSplitView] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [dismissedLoopKey, setDismissedLoopKey] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { echo: pastMeEcho, dismiss: dismissEcho } = usePastMeEcho(
    activeSession,
    sessions,
    isArchiveLocked
  );

  const loopStatus = useMemo(
    () => detectRuminationLoop(activeSession.messages),
    [activeSession.messages]
  );
  const loopKey = loopStatus.isLooping
    ? `${activeSession.id}:${activeSession.messages.length}`
    : null;
  const showLoopNudge = loopKey !== null && dismissedLoopKey !== loopKey;

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollDown(distance > 180);
  }, []);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const distillTargetSession =
    (distillTargetId ? sessions.find((s) => s.id === distillTargetId) : null) ??
    activeSession;

  const openDistillFor = useCallback((id: string) => {
    setDistillTargetId(id);
    setActiveModal('distill');
  }, []);

  const handleRequestDeleteSession = useCallback(
    (id: string) => {
      const target = sessions.find((s) => s.id === id);
      if (!target || target.isEphemeral || target.messages.length === 0) {
        deleteSession(id);
        return;
      }
      openDistillFor(id);
    },
    [sessions, deleteSession, openDistillFor]
  );

  const toggleSidebar = useCallback(() => setSidebarOpen((v) => !v), []);

  const openPinModal = useCallback((mode: ArchivePinMode) => {
    setPinModalMode(mode);
    setActiveModal('archivePin');
  }, []);

  const handleBackupAllGuarded = useCallback(() => {
    if (isArchiveLocked) {
      showNotice('Unlock Archive before backing up all reflections');
      openPinModal('unlock');
      return;
    }
    void exportAllBackup();
  }, [isArchiveLocked, showNotice, openPinModal, exportAllBackup]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession.id, activeSession.messages.length]);

  const lockScreen = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    lockArchive();
    setActiveModal('none');
    // When PIN-on-launch is enabled, the fullscreen ArchivePinModal itself gates
    // the app. Setting isLocked=true as well would skip rendering the Privacy Blur
    // overlay while useGlobalShortcuts blocks every keystroke in capture phase.
    if (!(hasArchivePin && requireOnLaunch)) {
      setIsLocked(true);
    }
  }, [lockArchive, hasArchivePin, requireOnLaunch]);

  const unlockScreen = useCallback(() => setIsLocked(false), []);

  const isPinGateActive = hasArchivePin && requireOnLaunch && isArchiveLocked;

  // Auto-lock Privacy Blur + Archive after 5 minutes of inactivity
  useIdleLock(!isLocked && !isPinGateActive, lockScreen);

  useGlobalShortcuts({
    isLocked: isLocked && !isPinGateActive,
    activeModal,
    onUnlock: unlockScreen,
    onLock: lockScreen,
    onSetModal: setActiveModal,
    onNewSession: createNewSession,
    onToggleSidebar: toggleSidebar,
  });

  const commandActions: CommandAction[] = useMemo(
    () => [
      { id: 'new-reflection', label: 'New Reflection', category: 'Sessions', shortcut: SHORTCUT_REGISTRY.newReflection.keys, onRun: createNewSession },
      { id: 'new-ephemeral', label: 'New Off-the-Record Tab (Memory Only)', category: 'Privacy', onRun: createEphemeralSession },
      ...(activeSession.messages.length > 0 && !(activeSession.archivedAt && isArchiveLocked)
        ? [{ id: 'distill-burn', label: 'Distill & Burn Raw Chat…', category: 'Privacy', onRun: () => openDistillFor(activeSession.id) }]
        : []),
      { id: 'switch-me', label: `Switch voice to ${activeSession.personas.me.name || 'Me'}`, category: 'Composer', shortcut: SHORTCUT_REGISTRY.switchVoice.keys, onRun: () => setActiveRole('me') },
      { id: 'switch-reflector', label: `Switch voice to ${activeSession.personas.reflector.name || 'Reflector'}`, category: 'Composer', shortcut: SHORTCUT_REGISTRY.switchVoice.keys, onRun: () => setActiveRole('reflector') },
      { id: 'switch-meta', label: 'Write a centered Meta-Note', category: 'Composer', onRun: () => setActiveRole('meta') },
      { id: 'similar', label: 'Find Similar Past Reflections (Offline AI)', category: 'Analysis', shortcut: SHORTCUT_REGISTRY.similar.keys, onRun: () => setActiveModal('similar') },
      { id: 'insights', label: 'Open Meta-Notes & Insights', category: 'Analysis', shortcut: SHORTCUT_REGISTRY.insights.keys, onRun: () => setActiveModal('insights') },
      { id: 'customize-voices', label: 'Customize Voices & Colors for This Tab', category: 'Tab', onRun: () => setActiveModal('personas') },
      ...(!activeSession.isEphemeral
        ? [
            activeSession.archivedAt
              ? { id: 'unarchive', label: 'Restore Reflection to Active', category: 'Tab', onRun: () => unarchiveSession(activeSession.id) }
              : { id: 'archive', label: 'Archive Current Reflection', category: 'Tab', onRun: () => archiveSession(activeSession.id) },
          ]
        : []),
      { id: 'export-md', label: 'Export Reflection as Markdown', category: 'File', onRun: exportMarkdown },
      { id: 'export-json', label: 'Export Reflection as JSON', category: 'File', onRun: exportJson },
      { id: 'backup-all', label: 'Backup All Reflections (JSON)', category: 'File', onRun: handleBackupAllGuarded },
      { id: 'import-json', label: 'Import JSON Chat / Restore Backup', category: 'File', onRun: importJson },
      { id: 'privacy-lock', label: 'Privacy Blur / Lock Screen', category: 'Privacy', shortcut: SHORTCUT_REGISTRY.privacyLock.keys, onRun: lockScreen },
      ...(hasArchivePin
        ? [
            ...(isArchiveLocked
              ? [{ id: 'unlock-archive', label: 'Unlock Archive…', category: 'Privacy', onRun: () => openPinModal('unlock') }]
              : [{ id: 'lock-archive', label: 'Lock Archive Now', category: 'Privacy', onRun: lockArchive }]),
            {
              id: 'toggle-launch-pin',
              label: requireOnLaunch
                ? 'Disable PIN Prompt on App Launch'
                : 'Require PIN on App Launch',
              category: 'Privacy',
              onRun: toggleRequireOnLaunch,
            },
            { id: 'change-archive-pin', label: 'Change Archive PIN…', category: 'Privacy', onRun: () => openPinModal('change') },
            { id: 'remove-archive-pin', label: 'Remove Archive PIN…', category: 'Privacy', onRun: () => openPinModal('remove') },
          ]
        : [{ id: 'set-archive-pin', label: 'Set Archive PIN…', category: 'Privacy', onRun: () => openPinModal('set') }]),
      { id: 'cycle-theme', label: 'Cycle Theme (System / Light / Dark)', category: 'Appearance', onRun: cycleTheme },
      { id: 'toggle-split', label: splitView ? 'Switch to Chat View' : 'Switch to Split Replay View', category: 'Appearance', onRun: () => setSplitView((v) => !v) },
      { id: 'toggle-sidebar', label: sidebarOpen ? 'Hide Sidebar (Focus Mode)' : 'Show Sidebar', category: 'Appearance', shortcut: SHORTCUT_REGISTRY.toggleSidebar.keys, onRun: toggleSidebar },
      { id: 'shortcuts-guide', label: 'View Shortcuts & Self-Analysis Guide', category: 'Help', shortcut: SHORTCUT_REGISTRY.help.keys, onRun: () => setActiveModal('shortcuts') },
      { id: 'reset-all', label: 'Delete All Reflections & Start Fresh…', category: 'Danger', onRun: () => setActiveModal('reset') },
    ],
    [
      activeSession.id,
      activeSession.archivedAt,
      activeSession.isEphemeral,
      activeSession.messages.length,
      activeSession.personas.me.name,
      activeSession.personas.reflector.name,
      createNewSession,
      createEphemeralSession,
      archiveSession,
      unarchiveSession,
      exportMarkdown,
      exportJson,
      handleBackupAllGuarded,
      importJson,
      lockScreen,
      hasArchivePin,
      isArchiveLocked,
      requireOnLaunch,
      lockArchive,
      toggleRequireOnLaunch,
      openPinModal,
      openDistillFor,
      cycleTheme,
      splitView,
      sidebarOpen,
      toggleSidebar,
    ]
  );

  if (!isHydrated) {
    return (
      <div className="h-dvh w-screen flex items-center justify-center bg-[#faf9f6] dark:bg-slate-950 text-slate-400 dark:text-slate-500 text-xs">
        Opening reflections…
      </div>
    );
  }

  // If PIN-on-launch is enabled (default in installed PWA when a PIN is set),
  // gate the whole app until unlocked
  if (isPinGateActive) {
    return (
      <div className="h-dvh w-screen flex items-center justify-center bg-[#faf9f6] dark:bg-slate-950 p-4">
        <ArchivePinModal
          mode="unlock"
          hideCancel
          onUnlock={async (pin) => {
            const ok = await unlockArchive(pin);
            if (ok) setIsLocked(false);
            return ok;
          }}
          onSetPin={setArchivePin}
          onRemovePin={removeArchivePin}
          onClose={() => {}}
        />
      </div>
    );
  }

  return (
    <div className="relative h-dvh w-screen flex overflow-hidden pt-[env(safe-area-inset-top)] bg-[#faf9f6] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {sidebarOpen && (
        <>
          {/* Mobile backdrop for slide-over sidebar drawer */}
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-slate-950/35 backdrop-blur-[1px] md:hidden"
          />
          <div className="fixed inset-y-0 left-0 z-40 pt-[env(safe-area-inset-top)] md:static md:inset-auto md:z-auto md:pt-0 flex">
            <Sidebar
              sessions={sessions}
              activeSessionId={activeSession.id}
              theme={theme}
              onSelectSession={(id) => {
                selectSession(id);
                if (window.innerWidth < 768) setSidebarOpen(false);
              }}
              onCreateSession={createNewSession}
              onCreateEphemeralSession={createEphemeralSession}
              onRenameSession={renameSession}
              onArchiveSession={archiveSession}
              onUnarchiveSession={unarchiveSession}
              onDeleteSession={handleRequestDeleteSession}
              onImportJson={importJson}
              onCycleTheme={cycleTheme}
              isArchiveLocked={isArchiveLocked}
              hasArchivePin={hasArchivePin}
              onRequestUnlockArchive={() => openPinModal('unlock')}
              onLockArchive={lockArchive}
              onConfigureArchivePin={() => openPinModal(hasArchivePin ? 'change' : 'set')}
              onOpenCommands={() => setActiveModal('commands')}
              onOpenShortcuts={() => setActiveModal('shortcuts')}
            />
          </div>
        </>
      )}

      <main className="flex-1 flex flex-col min-w-0 bg-gradient-to-b from-[#faf9f6] to-[#f6f4ef] dark:from-slate-950 dark:to-slate-950">
        <header className="relative z-30 h-13 shrink-0 px-3 sm:px-5 border-b border-stone-200/80 dark:border-slate-800 flex items-center justify-between gap-2 sm:gap-4 bg-[#faf9f6]/85 dark:bg-slate-900/60 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={toggleSidebar}
              title={sidebarOpen ? 'Hide sidebar (Ctrl+B)' : 'Show sidebar (Ctrl+B)'}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-stone-200/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeft className="w-4 h-4" />
              )}
            </button>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold truncate text-slate-900 dark:text-slate-100">
                {activeSession.title}
              </h1>
              <p className="hidden sm:block text-[11px] text-slate-400 dark:text-slate-500 truncate whitespace-nowrap">
                {activeSession.personas.reflector.name || 'Reflector'} ↔{' '}
                {activeSession.personas.me.name || 'Me'} ·{' '}
                {activeSession.messages.length} entries
                {formatRelativeUpdated(activeSession.updatedAt) &&
                  ` · ${formatRelativeUpdated(activeSession.updatedAt)}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSplitView((v) => !v)}
              title={splitView ? 'Switch to chat view' : 'Split Replay view (2 columns)'}
              className={`hidden sm:inline-flex p-2 rounded-lg transition-colors ${
                splitView
                  ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-stone-200/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
              }`}
            >
              <Columns2 className="w-4 h-4" />
            </button>
            <button onClick={() => setActiveModal('similar')} title="Similar Past Reflections — Offline AI (Ctrl+Shift+F)" className="hidden sm:flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-sky-700 hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-sky-950/40 transition-colors">
              <Compass className="w-4 h-4" />
              <span className="hidden md:inline">Similar</span>
            </button>
            <button onClick={() => setActiveModal('insights')} title="Meta-Notes & Insights (Ctrl+I)" className="hidden sm:flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/40 transition-colors">
              <Sparkles className="w-4 h-4" />
              <span className="hidden md:inline">Insights</span>
            </button>
            <SessionDetailsPopover
              tags={activeSession.tags}
              outcome={activeSession.outcome}
              onChange={updateSessionDetails}
            />
            <button onClick={() => setActiveModal('personas')} title="Customize Voices & Colors" className="hidden sm:flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors">
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Voices</span>
            </button>
            <div className="hidden sm:block">
              <ExportMenu
                onExportMarkdown={exportMarkdown}
                onExportJson={exportJson}
                onExportAllBackup={handleBackupAllGuarded}
              />
            </div>
            {activeSession.messages.length > 0 && !(activeSession.archivedAt && isArchiveLocked) && (
              <button onClick={() => openDistillFor(activeSession.id)} title="Distill & Burn raw chat (keep takeaway only)" className="hidden sm:inline-flex p-2 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:text-amber-300 dark:hover:bg-amber-950/40 transition-colors">
                <Flame className="w-4 h-4" />
              </button>
            )}
            <button onClick={lockScreen} title="Privacy Blur (Ctrl+L)" className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors">
              <EyeOff className="w-4 h-4" />
            </button>
            <MobileHeaderMenu
              canDistill={activeSession.messages.length > 0 && !(activeSession.archivedAt && isArchiveLocked)}
              onOpenSimilar={() => setActiveModal('similar')}
              onOpenInsights={() => setActiveModal('insights')}
              onOpenPersonas={() => setActiveModal('personas')}
              onExportMarkdown={exportMarkdown}
              onExportJson={exportJson}
              onExportAllBackup={handleBackupAllGuarded}
              onOpenDistill={() => openDistillFor(activeSession.id)}
            />
          </div>
        </header>

        {activeSession.archivedAt && isArchiveLocked ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 flex items-center justify-center">
              <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                This archived reflection is locked
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs">
                Enter your Archive PIN to read or restore it.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openPinModal('unlock')}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 transition-colors"
            >
              Unlock Archive
            </button>
          </div>
        ) : (
          <>
            {activeSession.isEphemeral && (
              <div className="shrink-0 px-5 py-2 border-b border-slate-200/80 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <EyeOff className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>
                    <strong>Off the Record</strong> — memory only, never saved to disk or searched.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openDistillFor(activeSession.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white transition-colors shrink-0"
                >
                  <Flame className="w-3 h-3" />
                  <span>Distill &amp; Burn</span>
                </button>
              </div>
            )}

            {activeSession.archivedAt && (
              <div className="shrink-0 px-5 py-2 border-b border-amber-200/70 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
                  <Archive className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    This reflection is archived. You can read it here or restore it to Active.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => unarchiveSession(activeSession.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-900/40 transition-colors shrink-0"
                >
                  <ArchiveRestore className="w-3 h-3" />
                  <span>Unarchive</span>
                </button>
              </div>
            )}

            {pastMeEcho && (
              <div className="shrink-0 px-5 py-2 border-b border-sky-200/70 dark:border-sky-900/50 bg-sky-50/70 dark:bg-sky-950/25 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-sky-950 dark:text-sky-100 min-w-0">
                  <Sparkles className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <p className="truncate">
                    <span className="font-semibold">
                      Past Me ({pastMeEcho.dateLabel}
                      {pastMeEcho.tags.length > 0 ? ` · ${pastMeEcho.tags[0]}` : ''}):
                    </span>{' '}
                    <span className="opacity-90">{pastMeEcho.takeaway}</span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => selectSession(pastMeEcho.sessionId)}
                    className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 hover:bg-sky-100/70 transition-colors"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={dismissEcho}
                    title="Dismiss"
                    className="p-0.5 text-sky-500/70 hover:text-sky-800 dark:hover:text-sky-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="relative flex-1 min-h-0 flex flex-col">
              <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto px-4 sm:px-8 py-5"
              >
          <div
            className={`${
              splitView ? 'max-w-4xl' : 'max-w-2xl'
            } mx-auto min-h-full flex flex-col justify-end`}
          >
            {activeSession.messages.length === 0 ? (
              <div className="text-center py-16 px-4 space-y-4">
                <div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    A quiet space to talk it through.
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-sm mx-auto">
                    Speak as <span className="font-medium text-slate-600 dark:text-slate-300">{activeSession.personas.me.name}</span> or{' '}
                    <span className="font-medium text-slate-600 dark:text-slate-300">{activeSession.personas.reflector.name}</span>—either side can ask or answer.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 max-w-md mx-auto pt-1">
                  <button onClick={() => setActiveRole('reflector')} className="hidden sm:inline-flex text-[11px] px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors">
                    Press <kbd className="font-mono font-semibold mx-1">Tab</kbd> to switch voices
                  </button>
                  <button onClick={() => setActiveRole('meta')} className="text-[11px] px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100/80 dark:bg-amber-950/40 dark:hover:bg-amber-950/60 text-amber-800 dark:text-amber-300 transition-colors">
                    Drop a centered Meta-Note
                  </button>
                  <button onClick={() => setActiveModal('commands')} className="hidden sm:inline-flex text-[11px] px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors">
                    <kbd className="font-mono font-semibold mr-1">Ctrl+K</kbd> for all commands
                  </button>
                </div>
              </div>
            ) : splitView ? (
              <SplitReplayView
                messages={activeSession.messages}
                personas={activeSession.personas}
              />
            ) : (
              activeSession.messages.map((msg, idx) => {
                const prev = idx > 0 ? activeSession.messages[idx - 1] : null;
                const gapLabel = prev ? getTimeGapLabel(prev.createdAt, msg.createdAt) : null;
                const showSpeakerLabel =
                  msg.role !== 'meta' && (!prev || prev.role !== msg.role || Boolean(gapLabel));

                return (
                  <div key={msg.id}>
                    {gapLabel && (
                      <div className="flex items-center justify-center my-4">
                        <span className="text-[10px] font-medium uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500">
                          {gapLabel}
                        </span>
                      </div>
                    )}
                    <MessageBubble
                      message={msg}
                      showSpeakerLabel={showSpeakerLabel}
                      personas={activeSession.personas}
                      onFlipRole={flipMessageRole}
                      onEdit={editMessage}
                      onDelete={deleteMessage}
                    />
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>
              </div>
              {showScrollDown && (
                <button
                  type="button"
                  onClick={scrollToBottom}
                  title="Jump to latest message"
                  className="absolute bottom-3 right-5 p-2 rounded-full bg-white/95 dark:bg-slate-800/95 border border-stone-200 dark:border-slate-700 text-slate-600 dark:text-slate-200 shadow-md hover:scale-105 transition-transform"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {showLoopNudge && (
              <div className="shrink-0 px-4 py-1.5 border-t border-violet-200/70 dark:border-violet-900/50 bg-violet-50/70 dark:bg-violet-950/25 flex items-center justify-between gap-2 text-xs text-violet-900 dark:text-violet-200">
                <span className="truncate">
                  This thought seems to be circling (
                  <strong>{loopStatus.repeatedTerms.join(', ')}</strong>). Try a{' '}
                  <strong>Meta-Note / Decision Card</strong> to step back.
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveRole('meta');
                      setDismissedLoopKey(loopKey);
                    }}
                    className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-white dark:bg-slate-900 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-100/70 transition-colors"
                  >
                    Step back
                  </button>
                  <button
                    type="button"
                    onClick={() => setDismissedLoopKey(loopKey)}
                    title="Dismiss"
                    className="p-0.5 text-violet-500/70 hover:text-violet-800 dark:hover:text-violet-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <Composer
              activeRole={activeRole}
              lastMessage={[...activeSession.messages]
                .reverse()
                .find((m) => m.role !== 'meta')}
              personas={activeSession.personas}
              onChangeRole={setActiveRole}
              onSend={sendMessage}
            />
          </>
        )}
      </main>

      {activeModal === 'personas' && <PersonaCustomizer personas={activeSession.personas} onChange={updatePersonas} onClose={() => setActiveModal('none')} />}
      {activeModal === 'similar' && <SimilarReflectionsModal activeSession={activeSession} sessions={sessions} isArchiveLocked={isArchiveLocked} onJumpToSession={selectSession} onClose={() => setActiveModal('none')} />}
      {activeModal === 'insights' && <InsightsModal sessions={sessions} activeSessionId={activeSession.id} isArchiveLocked={isArchiveLocked} onJumpToSession={selectSession} onClose={() => setActiveModal('none')} />}
      {activeModal === 'commands' && <CommandPalette actions={commandActions} onClose={() => setActiveModal('none')} />}
      {activeModal === 'shortcuts' && <ShortcutsModal onClose={() => setActiveModal('none')} />}
      {activeModal === 'archivePin' && (
        <ArchivePinModal
          mode={pinModalMode}
          onUnlock={unlockArchive}
          onSetPin={setArchivePin}
          onRemovePin={removeArchivePin}
          onSuccess={() => {
            if (pinModalMode === 'set') showNotice('Archive PIN enabled');
            else if (pinModalMode === 'change') showNotice('Archive PIN updated');
            else if (pinModalMode === 'remove') showNotice('Archive PIN removed');
          }}
          onClose={() => setActiveModal('none')}
        />
      )}
      {activeModal === 'distill' && (
        <DistillAndBurnModal
          session={distillTargetSession}
          onConfirm={(takeaway, tags, outcome) =>
            distillAndBurnSession(distillTargetSession.id, takeaway, tags, outcome)
          }
          onDeleteAll={() => deleteSession(distillTargetSession.id)}
          onClose={() => {
            setDistillTargetId(null);
            setActiveModal('none');
          }}
        />
      )}
      {activeModal === 'reset' && (
        <ResetConfirmModal
          sessionCount={sessions.length}
          messageCount={sessions.reduce((sum, s) => sum + s.messages.length, 0)}
          onBackupFirst={async () => handleBackupAllGuarded()}
          onConfirmReset={resetAllData}
          onClose={() => setActiveModal('none')}
        />
      )}

      {isLocked && (
        <div onClick={unlockScreen} className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/85 backdrop-blur-xl text-slate-100 cursor-pointer select-none">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col items-center gap-2.5 shadow-2xl">
            <Lock className="w-6 h-6 text-sky-400" />
            <p className="text-sm font-medium">Monologue is hidden</p>
            <p className="text-xs text-slate-400">
              Click anywhere or press <kbd className="font-mono">Esc</kbd> to return
            </p>
          </div>
        </div>
      )}

      <ToastStack toast={toast} undoPayload={undoPayload} onUndo={triggerUndo} />
    </div>
  );
}

export default App;
