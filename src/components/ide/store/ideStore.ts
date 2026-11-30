import { proxy, subscribe } from 'valtio';
import type { ProjectFile, ProjectTemplateId, ConsoleMessage, PreviewDevice, IdeSettings, SupportedLanguage } from '../types';
import { IDE_TEMPLATES } from '../templates/index';
import { detectLanguageFromFilename, detectLanguageFromContent } from '../intelligence/languageDetector';
import { loadIdeSettings, saveIdeSettings, getIdeSettingsDefaults } from './settings';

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
  stdinMinCount: number;
  stdinLabels: string[];
  isApiLibraryOpen: boolean;
  isHelpModalOpen: boolean;
  isSharedProjectNoticeVisible: boolean;
  sharedNoticeMessage: string;
  sharedNoticeType: 'info' | 'error';
  isRemoteRunConfirmOpen: boolean;
}

const defaultTemplate = IDE_TEMPLATES && IDE_TEMPLATES[0] ? IDE_TEMPLATES[0] : {
  id: 'web-starter' as ProjectTemplateId,
  name: 'Web Sandbox',
  files: [],
};

const initialFiles: ProjectFile[] = defaultTemplate.files && Array.isArray(defaultTemplate.files)
  ? JSON.parse(JSON.stringify(defaultTemplate.files))
  : [];

const isMobileClient = typeof window !== 'undefined' && window.innerWidth < 768;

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
    explorerVisible: !isMobileClient,
    previewVisible: initialFiles.some((f) => f.name.endsWith('.html') || f.name.endsWith('.htm')),
    terminalVisible: !isMobileClient,
    explorerWidth: 220,
    previewWidth: 420,
    terminalHeight: 180,
  },
  settings: loadIdeSettings(),
  isWaitingForStdin: false,
  stdinPrompt: '',
  stdinMinCount: 0,
  stdinLabels: [],
  isApiLibraryOpen: false,
  isHelpModalOpen: false,
  isSharedProjectNoticeVisible: false,
  sharedNoticeMessage: '',
  sharedNoticeType: 'info',
  isRemoteRunConfirmOpen: false,
});

let stdinResolver: ((val: string) => void) | null = null;

function getLanguageFromExtension(name: string, content = ''): SupportedLanguage {
  if (name.includes('.')) {
    return detectLanguageFromFilename(name);
  }
  return content ? detectLanguageFromContent(content) : 'plaintext';
}

export const ideActions = {
  setActiveFile(id: string) {
    const prevFile = ideStore.files.find((f) => f.id === ideStore.activeFileId);
    const nextFile = ideStore.files.find((f) => f.id === id);
    if (prevFile && nextFile && prevFile.language !== nextFile.language) {
      ideStore.logs = [];
      ideStore.runtimeStatus = 'idle';
    }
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
    // Close terminal panel when closing tab
    ideStore.layout.terminalVisible = false;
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
    const lang = getLanguageFromExtension(trimmed);
    const prevFile = ideStore.files.find((f) => f.id === ideStore.activeFileId);
    if (prevFile && prevFile.language !== lang) {
      ideStore.logs = [];
      ideStore.runtimeStatus = 'idle';
    }
    const newFile: ProjectFile = {
      id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      path: `/${trimmed}`,
      language: lang,
      content,
    };
    ideStore.files.push(newFile);
    ideActions.setActiveFile(newFile.id);
    if (trimmed.endsWith('.html') || trimmed.endsWith('.htm')) {
      ideStore.layout.previewVisible = true;
    }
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

  requestStdin(promptText = '', minCount = 1, labels: string[] = []): Promise<string> {
    return new Promise((resolve) => {
      stdinResolver = resolve;
      ideStore.isWaitingForStdin = true;
      ideStore.stdinPrompt = promptText;
      ideStore.stdinMinCount = minCount;
      ideStore.stdinLabels = labels;
    });
  },

  submitStdin(value: string) {
    if (stdinResolver) {
      const resolver = stdinResolver;
      stdinResolver = null;
      ideStore.isWaitingForStdin = false;
      ideStore.stdinPrompt = '';
      ideStore.stdinMinCount = 0;
      ideStore.stdinLabels = [];
      resolver(value);
    }
  },

  cancelStdin() {
    if (stdinResolver) {
      const resolver = stdinResolver;
      stdinResolver = null;
      ideStore.isWaitingForStdin = false;
      ideStore.stdinPrompt = '';
      ideStore.stdinMinCount = 0;
      ideStore.stdinLabels = [];
      resolver('');
    }
  },

  deleteFile(id: string) {
    const idx = ideStore.files.findIndex((f) => f.id === id);
    if (idx !== -1) {
      ideStore.files.splice(idx, 1);
      ideActions.closeTab(id);
      const remainingHasHtml = ideStore.files.some((f) => f.name.endsWith('.html') || f.name.endsWith('.htm'));
      if (!remainingHasHtml) {
        ideStore.layout.previewVisible = false;
      }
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

    // Only show Preview when project has an HTML file!
    const hasHtml = template.files.some((f) => f.name.endsWith('.html') || f.name.endsWith('.htm'));
    ideStore.layout.previewVisible = hasHtml;
    ideStore.layout.terminalVisible = true;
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
    if (key === 'indentation') {
      ideStore.settings.tabSize = value === '4 spaces' ? 4 : 2;
    }
    saveIdeSettings(ideStore.settings);
  },

  resetSettings() {
    const defaults = getIdeSettingsDefaults();
    ideStore.settings = defaults;
    saveIdeSettings(defaults);
  },

  toggleApiLibrary(open?: boolean) {
    ideStore.isApiLibraryOpen = open !== undefined ? open : !ideStore.isApiLibraryOpen;
  },

  toggleHelp(open?: boolean) {
    ideStore.isHelpModalOpen = open !== undefined ? open : !ideStore.isHelpModalOpen;
  },

  dismissSharedNotice() {
    ideStore.isSharedProjectNoticeVisible = false;
  },

  setRemoteRunConfirmOpen(open: boolean) {
    ideStore.isRemoteRunConfirmOpen = open;
  },
};

function decodeProjectState(encoded: string): any {
  try {
    const binary = atob(decodeURIComponent(encoded));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  } catch (err) {
    console.warn('Failed to decode shared project URL:', err);
    return null;
  }
}

let persistenceInitialized = false;

export function initWorkspacePersistence() {
  if (typeof window === 'undefined' || persistenceInitialized) return;
  persistenceInitialized = true;

  // 1. Check if URL has #share=
  if (window.location.hash.startsWith('#share=')) {
    const encoded = window.location.hash.replace('#share=', '');
    const data = decodeProjectState(encoded);
    if (data && Array.isArray(data.files) && data.files.length > 0) {
      ideStore.files = data.files;
      ideStore.activeFileId = data.activeFileId || data.files[0].id;
      ideStore.openTabs = data.files.map((f: any) => f.id);
      if (data.templateId) ideStore.currentTemplateId = data.templateId;
      if (data.projectName) ideStore.projectName = data.projectName;
      ideStore.sharedNoticeMessage = 'This project came from a link. Read the code before running it.';
      ideStore.sharedNoticeType = 'info';
      ideStore.isSharedProjectNoticeVisible = true;
      return;
    } else {
      ideStore.sharedNoticeMessage = 'This share link is invalid or corrupted. Loaded your local workspace instead.';
      ideStore.sharedNoticeType = 'error';
      ideStore.isSharedProjectNoticeVisible = true;
    }
  }

  // 2. Otherwise restore from localStorage
  try {
    const saved = localStorage.getItem('fetchly_ide_workspace');
    if (saved) {
      const data = JSON.parse(saved);
      if (Array.isArray(data.files) && data.files.length > 0) {
        ideStore.files = data.files;
        ideStore.activeFileId = data.activeFileId || data.files[0].id;
        ideStore.openTabs = data.openTabs || data.files.map((f: any) => f.id);
        if (data.currentTemplateId) ideStore.currentTemplateId = data.currentTemplateId;
      }
    }
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      ideStore.layout.explorerVisible = false;
      ideStore.layout.terminalVisible = false;
    }
  } catch (err) {
    console.warn('Failed to restore workspace from localStorage:', err);
  }

  // 3. Auto-save debounced on change
  let saveTimer: any = null;
  subscribe(ideStore, () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(
          'fetchly_ide_workspace',
          JSON.stringify({
            files: ideStore.files,
            activeFileId: ideStore.activeFileId,
            currentTemplateId: ideStore.currentTemplateId,
            openTabs: ideStore.openTabs,
          })
        );
      } catch {}
    }, 400);
  });
}
