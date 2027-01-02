import { open, save } from '@tauri-apps/plugin-dialog';
import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';
import type { ChatSession } from '../types/monologue';
import { parseImportedJson, type ImportResult } from '../storage/importers';
import { isTauriRuntime } from './sessionFactory';

function sanitizeFileName(name: string): string {
  return name.replace(/[<>:"/\\|?*]+/g, '_').trim() || 'monologue';
}

async function saveTextFile(
  defaultFileName: string,
  content: string,
  filterName: string,
  extension: string,
  mimeType: string
): Promise<boolean> {
  if (isTauriRuntime()) {
    const filePath = await save({
      defaultPath: defaultFileName,
      filters: [{ name: filterName, extensions: [extension] }],
    });
    if (!filePath) return false;
    await writeTextFile(filePath, content);
    return true;
  }

  // On mobile/iOS PWA, prefer the native Share Sheet so users can save to Files/Notes/AirDrop
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const file = new File([content], defaultFileName, { type: mimeType });
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: defaultFileName });
        return true;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return false;
        }
        // Fall through to standard download if share fails
      }
    }
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = defaultFileName;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

export async function exportSessionJson(session: ChatSession): Promise<boolean> {
  const fileName = `${sanitizeFileName(session.title)}.json`;
  const json = JSON.stringify(session, null, 2);
  return saveTextFile(fileName, json, 'JSON', 'json', 'application/json');
}

export async function exportAllBackupJson(sessions: ChatSession[]): Promise<boolean> {
  const stamp = new Date().toISOString().slice(0, 10);
  const json = JSON.stringify(
    {
      version: 3,
      exportedAt: new Date().toISOString(),
      sessions,
    },
    null,
    2
  );
  return saveTextFile(
    `monologue-backup-${stamp}.json`,
    json,
    'JSON',
    'json',
    'application/json'
  );
}

export async function exportSessionMarkdown(session: ChatSession): Promise<boolean> {
  const fileName = `${sanitizeFileName(session.title)}.md`;
  const lines: string[] = [
    `# ${session.title}`,
    `_Exported ${new Date().toLocaleString()}_`,
    '',
  ];

  for (const msg of session.messages) {
    const time = new Date(msg.createdAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    if (msg.role === 'meta') {
      lines.push(`> **Meta-Note** (${time}): ${msg.text}`, '');
    } else {
      const speaker =
        msg.role === 'me' ? session.personas.me.name : session.personas.reflector.name;
      lines.push(`**${speaker}** _(${time})_:`, msg.text, '');
    }
  }

  return saveTextFile(fileName, lines.join('\n'), 'Markdown', 'md', 'text/markdown');
}

export async function importSessionJson(): Promise<ImportResult | null> {
  if (isTauriRuntime()) {
    const selected = await open({
      multiple: false,
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (!selected || Array.isArray(selected)) return null;
    const raw = await readTextFile(selected);
    const fileName = selected.split(/[\\/]/).pop()?.replace(/\.json$/i, '') || 'Imported Chat';
    return parseImportedJson(raw, fileName);
  }

  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      try {
        const raw = await file.text();
        const title = file.name.replace(/\.json$/i, '') || 'Imported Chat';
        resolve(parseImportedJson(raw, title));
      } catch (err) {
        reject(err);
      }
    };
    input.addEventListener('cancel', () => resolve(null), { once: true });
    input.click();
  });
}
