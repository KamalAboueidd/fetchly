import { proxy } from 'valtio';
import type { ProjectFile, ProjectTemplateId, ConsoleMessage, PreviewDevice, IdeSettings, SupportedLanguage } from '../types';
import { IDE_TEMPLATES } from '../templates/index';

export interface IdeState {
  files: ProjectFile[];
  activeFileId: string;
  openTabs: string[];
  currentTemplateId: ProjectTemplateId;
  projectName: string;
  isRunning: boolean;
  runTrigger: number;
  previewUrl: string;
  previewDevice: PreviewDevice;
  logs: ConsoleMessage[];
  runtimeStatus: 'idle' | 'initializing' | 'running' | 'success' | 'error';
  runtimeMessage: string;
  layout: {
    explorerVisible: boolean;
    previewVisible: boolean;
    terminalVisible: boolean;
    explorerWidth: number;
    previewWidth: number;
    terminalHeight: number;
  };
  settings: IdeSettings;
}

const defaultTemplate = IDE_TEMPLATES && IDE_TEMPLATES[0] ? IDE_TEMPLATES[0] : {
  id: 'web-starter' as ProjectTemplateId,
  name: 'Vanilla Web Sandbox',
  files: [],
};

const initialFiles: ProjectFile[] = defaultTemplate.files && Array.isArray(defaultTemplate.files)
  ? JSON.parse(JSON.stringify(defaultTemplate.files))
  : [];

export const ideStore = proxy<IdeState>({
  files: initialFiles,
  activeFileId: initialFiles[0]?.id || '',
  openTabs: initialFiles.map((f) => f.id),
  currentTemplateId: defaultTemplate.id,
  projectName: defaultTemplate.name,
  isRunning: false,
  runTrigger: 0,
  previewUrl: '',
  previewDevice: 'desktop',
  logs: [],
  runtimeStatus: 'idle',
  runtimeMessage: 'Runtime ready.',
  layout: {
    explorerVisible: true,
    previewVisible: true,
    terminalVisible: true,
    explorerWidth: 230,
    previewWidth: 460,
    terminalHeight: 180,
  },
  settings: {
    fontSize: 14,
    tabSize: 2,
    minimap: false,
    wordWrap: 'on',
    autoRun: false,
    formatOnSave: true,
  },
});

function getLanguageFromExtension(name: string): SupportedLanguage {
  const ext = name.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'js':
    case 'mjs':
      return 'javascript';
    case 'ts':
      return 'typescript';
    case 'html':
    case 'htm':
      return 'html';
    case 'css':
      return 'css';
    case 'json':
      return 'json';
    case 'py':
      return 'python';
    case 'dart':
      return 'dart';
    case 'rs':
      return 'rust';
    case 'go':
      return 'go';
    case 'cpp':
    case 'cc':
      return 'cpp';
    case 'c':
      return 'c';
    case 'cs':
      return 'csharp';
    case 'java':
      return 'java';
    case 'php':
      return 'php';
    case 'rb':
      return 'ruby';
    default:
      return 'javascript';
  }
}

export const ideActions = {
  setActiveFile(id: string) {
    ideStore.activeFileId = id;
    if (!ideStore.openTabs.includes(id)) {
      ideStore.openTabs.push(id);
    }
  },

  closeTab(id: string) {
    const idx = ideStore.openTabs.indexOf(id);
    if (idx !== -1) {
      ideStore.openTabs.splice(idx, 1);
      if (ideStore.activeFileId === id) {
        ideStore.activeFileId = ideStore.openTabs[Math.max(0, idx - 1)] || '';
      }
    }
  },

  updateContent(id: string, content: string) {
    const target = ideStore.files.find((f) => f.id === id);
    if (target) {
      target.content = content;
    }
  },

  createFile(name: string, content = '') {
    const trimmed = name.trim();
    if (!trimmed) return;
    const newFile: ProjectFile = {
      id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      path: `/${trimmed}`,
      language: getLanguageFromExtension(trimmed),
      content,
    };
    ideStore.files.push(newFile);
    ideActions.setActiveFile(newFile.id);
  },

  createFolder(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const newFolder: ProjectFile = {
      id: `folder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      path: `/${trimmed}`,
      language: 'json',
      content: '',
      isFolder: true,
      children: [],
    };
    ideStore.files.push(newFolder);
  },

  renameFile(id: string, newName: string) {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const file = ideStore.files.find((f) => f.id === id);
    if (file) {
      file.name = trimmed;
      file.path = `/${trimmed}`;
      file.language = getLanguageFromExtension(trimmed);
    }
  },

  deleteFile(id: string) {
    const idx = ideStore.files.findIndex((f) => f.id === id);
    if (idx !== -1) {
      ideStore.files.splice(idx, 1);
      ideActions.closeTab(id);
    }
  },

  loadTemplate(templateId: ProjectTemplateId) {
    const template = IDE_TEMPLATES.find((t) => t.id === templateId);
    if (!template || !template.files) return;
    ideStore.currentTemplateId = template.id;
    ideStore.projectName = template.name;
    ideStore.files = JSON.parse(JSON.stringify(template.files));
    ideStore.openTabs = template.files.map((f) => f.id);
    const entry = template.files.find((f) => f.name === template.defaultEntryFile) || template.files[0];
    ideStore.activeFileId = entry?.id || '';
    ideStore.logs = [];
    ideStore.runtimeStatus = 'idle';
    ideStore.runtimeMessage = `Template "${template.name}" loaded.`;
    ideStore.runTrigger++;
  },

  addLog(level: 'log' | 'info' | 'warn' | 'error' | 'system', message: string, timeMs?: number) {
    ideStore.logs.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      level,
      message,
      timestamp: new Date().toLocaleTimeString(),
      executionTimeMs: timeMs,
    });
    // Cap at 200 items
    if (ideStore.logs.length > 200) {
      ideStore.logs.splice(0, ideStore.logs.length - 200);
    }
  },

  clearLogs() {
    ideStore.logs = [];
  },

  triggerRun() {
    ideStore.runTrigger++;
  },

  setDevice(device: PreviewDevice) {
    ideStore.previewDevice = device;
  },

  togglePanel(panel: 'explorer' | 'preview' | 'terminal') {
    if (panel === 'explorer') ideStore.layout.explorerVisible = !ideStore.layout.explorerVisible;
    if (panel === 'preview') ideStore.layout.previewVisible = !ideStore.layout.previewVisible;
    if (panel === 'terminal') ideStore.layout.terminalVisible = !ideStore.layout.terminalVisible;
  },

  setPanelSize(panel: 'explorer' | 'preview' | 'terminal', size: number) {
    if (panel === 'explorer') ideStore.layout.explorerWidth = Math.max(160, Math.min(450, size));
    if (panel === 'preview') ideStore.layout.previewWidth = Math.max(260, Math.min(800, size));
    if (panel === 'terminal') ideStore.layout.terminalHeight = Math.max(100, Math.min(500, size));
  },

  updateSettings<K extends keyof IdeSettings>(key: K, value: IdeSettings[K]) {
    ideStore.settings[key] = value;
  },
};
