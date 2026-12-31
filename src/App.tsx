import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Compass,
  EyeOff,
  Flame,
  Lock,
  PanelLeft,
  PanelLeftClose,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { ArchivePinModal, type ArchivePinMode } from './components/ArchivePinModal';
import { CommandPalette, type CommandAction } from './components/CommandPalette';
import { Composer } from './components/Composer';
import { DistillAndBurnModal } from './components/DistillAndBurnModal';
import { ExportMenu } from './components/ExportMenu';
import { InsightsModal } from './components/InsightsModal';
import { MessageBubble } from './components/MessageBubble';
import { PersonaCustomizer } from './components/PersonaCustomizer';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { Sidebar } from './components/Sidebar';
import { SimilarReflectionsModal } from './components/SimilarReflectionsModal';
import { ToastStack } from './components/ToastStack';
import { SHORTCUT_REGISTRY } from './constants/shortcuts';
import { useArchiveLock } from './hooks/useArchiveLock';
import { useGlobalShortcuts, type ActiveModal } from './hooks/useGlobalShortcuts';
import { useIdleLock } from './hooks/useIdleLock';
import { useMonologueStore } from './hooks/useMonologueStore';
import { useNotifications } from './hooks/useNotifications';
import { useTheme } from './hooks/useTheme';
import type { MessageRole } from './types/monologue';
import { getTimeGapLabel } from './utils/time';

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
    unlock: unlockArchive,
    lock: lockArchive,
    setPin: setArchivePin,
    removePin: removeArchivePin,
  } = useArchiveLock();

  const [activeRole, setActiveRole] = useState<MessageRole>('me');
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [pinModalMode, setPinModalMode] = useState<ArchivePinMode>('unlock');
  const [isLocked, setIsLocked] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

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
    setIsLocked(true);
  }, [lockArchive]);

  const unlockScreen = useCallback(() => setIsLocked(false), []);

  // Auto-lock Privacy Blur + Archive after 5 minutes of inactivity
  useIdleLock(!isLocked, lockScreen);

  useGlobalShortcuts({
    isLocked,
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
        ? [{ id: 'distill-burn', label: 'Distill & Burn Raw Chat…', category: 'Privacy', onRun: () => setActiveModal('distill') }]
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
            { id: 'change-archive-pin', label: 'Change Archive PIN…', category: 'Privacy', onRun: () => openPinModal('change') },
            { id: 'remove-archive-pin', label: 'Remove Archive PIN…', category: 'Privacy', onRun: () => openPinModal('remove') },
          ]
        : [{ id: 'set-archive-pin', label: 'Set Archive PIN…', category: 'Privacy', onRun: () => openPinModal('set') }]),
      { id: 'cycle-theme', label: 'Cycle Theme (System / Light / Dark)', category: 'Appearance', onRun: cycleTheme },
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
      lockArchive,
      openPinModal,
      cycleTheme,
      sidebarOpen,
      toggleSidebar,
    ]
  );

  if (!isHydrated) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-white dark:bg-slate-950 text-slate-400 dark:text-slate-500 text-xs">
        Opening reflections…
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-[#faf9f6] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {sidebarOpen && (
        <Sidebar
          sessions={sessions}
          activeSessionId={activeSession.id}
          theme={theme}
          onSelectSession={selectSession}
          onCreateSession={createNewSession}
          onCreateEphemeralSession={createEphemeralSession}
          onRenameSession={renameSession}
          onArchiveSession={archiveSession}
          onUnarchiveSession={unarchiveSession}
          onDeleteSession={deleteSession}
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
      )}

      <main className="flex-1 flex flex-col min-w-0 bg-gradient-to-b from-[#faf9f6] to-[#f6f4ef] dark:from-slate-950 dark:to-slate-950">
        <header className="h-13 shrink-0 px-4 sm:px-5 border-b border-stone-200/80 dark:border-slate-800 flex items-center justify-between gap-4 bg-[#faf9f6]/85 dark:bg-slate-900/60 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={toggleSidebar}
              title={sidebarOpen ? 'Hide sidebar (Ctrl+B)' : 'Show sidebar (Ctrl+B)'}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-stone-200/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors shrink-0"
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
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                {activeSession.personas.reflector.name || 'Reflector'} ↔{' '}
                {activeSession.personas.me.name || 'Me'} ·{' '}
                {activeSession.messages.length} entries
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button onClick={() => setActiveModal('similar')} title="Similar Past Reflections — Offline AI (Ctrl+Shift+F)" className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-sky-700 hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-sky-950/40 transition-colors">
              <Compass className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Similar</span>
            </button>
            <button onClick={() => setActiveModal('insights')} title="Meta-Notes & Insights (Ctrl+I)" className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/40 transition-colors">
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Insights</span>
            </button>
            <button onClick={() => setActiveModal('personas')} title="Customize Voices & Colors" className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Voices</span>
            </button>
            <ExportMenu
              onExportMarkdown={exportMarkdown}
              onExportJson={exportJson}
              onExportAllBackup={handleBackupAllGuarded}
            />
            {activeSession.messages.length > 0 && !(activeSession.archivedAt && isArchiveLocked) && (
              <button onClick={() => setActiveModal('distill')} title="Distill & Burn raw chat (keep takeaway only)" className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:text-amber-300 dark:hover:bg-amber-950/40 transition-colors">
                <Flame className="w-3.5 h-3.5" />
              </button>
            )}
            <button onClick={lockScreen} title="Privacy Blur (Ctrl+L)" className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors">
              <EyeOff className="w-3.5 h-3.5" />
            </button>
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
                  onClick={() => setActiveModal('distill')}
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

            <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-5">
          <div className="max-w-2xl mx-auto">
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
                  <button onClick={() => setActiveRole('reflector')} className="text-[11px] px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors">
                    Press <kbd className="font-mono font-semibold">Tab</kbd> to switch voices
                  </button>
                  <button onClick={() => setActiveRole('meta')} className="text-[11px] px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100/80 dark:bg-amber-950/40 dark:hover:bg-amber-950/60 text-amber-800 dark:text-amber-300 transition-colors">
                    Drop a centered Meta-Note
                  </button>
                  <button onClick={() => setActiveModal('commands')} className="text-[11px] px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors">
                    <kbd className="font-mono font-semibold">Ctrl+K</kbd> for all commands
                  </button>
                </div>
              </div>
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
          session={activeSession}
          onConfirm={(takeaway) => distillAndBurnSession(activeSession.id, takeaway)}
          onClose={() => setActiveModal('none')}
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
