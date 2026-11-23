import { proxy } from 'valtio';
import type { ProjectFile, ProjectTemplateId, ConsoleMessage, PreviewDevice, IdeSettings, SupportedLanguage } from '../types';
import { IDE_TEMPLATES } from '../templates/index';
import { detectLanguageFromFilename, detectLanguageFromContent } from '../intelligence/languageDetector';

export type IdeTheme = 'dark' | 'light';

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
  theme: IdeTheme;
  layout: {
    explorerVisible: boolean;
    previewVisible: boolean;
    terminalVisible: boolean;
    explorerWidth: number;
    previewWidth: number;
    terminalHeight: number;
  };
  settings: IdeSettings;
  isWaitingForStdin: boolean;
  stdinPrompt: string;
}

const defaultTemplate = IDE_TEMPLATES && IDE_TEMPLATES[0] ? IDE_TEMPLATES[0] : {
  id: 'web-starter' as ProjectTemplateId,
  name: 'Web Sandbox',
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
  runtimeMessage: '',
  theme: 'dark',
  layout: {
    explorerVisible: true,
    previewVisible: true,
    terminalVisible: true,
    explorerWidth: 220,
    previewWidth: 420,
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
  isWaitingForStdin: false,
  stdinPrompt: '',
});

let stdinResolver: ((val: string) => void) | null = null;

function getLanguageFromExtension(name: string, content = ''): SupportedLanguage {
  if (name.includes('.')) {
    return detectLanguageFromFilename(name);
  }
  return content ? detectLanguageFromContent(content) : 'javascript';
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
      file.language = getLanguageFromExtension(trimmed, file.content);
    }
  },

  setFileLanguage(id: string, lang: SupportedLanguage) {
    const file = ideStore.files.find((f) => f.id === id);
    if (file) {
      file.language = lang;
    }
  },

  detectAndSetLanguage(id: string) {
    const file = ideStore.files.find((f) => f.id === id);
    if (file) {
      const detected = file.name.includes('.')
        ? detectLanguageFromFilename(file.name)
        : detectLanguageFromContent(file.content);
      file.language = detected;
    }
  },

  requestStdin(promptText = ''): Promise<string> {
    return new Promise((resolve) => {
      stdinResolver = resolve;
      ideStore.isWaitingForStdin = true;
      ideStore.stdinPrompt = promptText;
    });
  },

  submitStdin(value: string) {
    if (stdinResolver) {
      const resolver = stdinResolver;
      stdinResolver = null;
      ideStore.isWaitingForStdin = false;
      ideStore.stdinPrompt = '';
      resolver(value);
    }
  },

  cancelStdin() {
    if (stdinResolver) {
      const resolver = stdinResolver;
      stdinResolver = null;
      ideStore.isWaitingForStdin = false;
      ideStore.stdinPrompt = '';
      resolver('');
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
    ideStore.runtimeMessage = '';
  },

  addLog(level: 'log' | 'info' | 'warn' | 'error' | 'system', message: string, timeMs?: number) {
    ideStore.logs.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      level,
      message,
      timestamp: new Date().toLocaleTimeString(),
      executionTimeMs: timeMs,
    });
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

  toggleTheme() {
    ideStore.theme = ideStore.theme === 'dark' ? 'light' : 'dark';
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
