import { proxy } from 'valtio';

export interface ExplorerStore {
  openTabs: string[];
  activeTab: string | null;
  expandedGroups: Record<string, boolean>;
  isMobileSidebarOpen: boolean;
  isSidebarCollapsed: boolean;
  theme: 'dark' | 'light';
  isRunning: boolean;
}

export const explorerStore = proxy<ExplorerStore>({
  openTabs: [],
  activeTab: null,
  expandedGroups: {
    'root:collections': true,
    'root:categories': false,
  },
  isMobileSidebarOpen: false,
  isSidebarCollapsed: false,
  theme: 'dark',
  isRunning: false,
});

function syncUrlToActiveApi(apiId: string | null) {
  if (typeof window === 'undefined') return;
  const targetPath = apiId ? `/explorer/${apiId}` : '/explorer';
  if (window.location.pathname !== targetPath) {
    window.history.pushState(null, '', targetPath);
  }
}

export const explorerActions = {
  setIsRunning(running: boolean) {
    explorerStore.isRunning = running;
  },
  openApi(id: string, syncUrl = true) {
    if (explorerStore.isRunning) return;
    if (!explorerStore.openTabs.includes(id)) {
      explorerStore.openTabs.push(id);
    }
    explorerStore.activeTab = id;
    explorerStore.isMobileSidebarOpen = false;
    if (syncUrl) {
      syncUrlToActiveApi(id);
    }
  },
  closeTab(id: string) {
    if (explorerStore.isRunning) return;
    const index = explorerStore.openTabs.indexOf(id);
    if (index === -1) return;

    explorerStore.openTabs.splice(index, 1);

    if (explorerStore.activeTab === id) {
      if (explorerStore.openTabs.length > 0) {
        const nextIndex = Math.min(index, explorerStore.openTabs.length - 1);
        const nextApi = explorerStore.openTabs[nextIndex];
        explorerStore.activeTab = nextApi;
        syncUrlToActiveApi(nextApi);
      } else {
        explorerStore.activeTab = null;
        syncUrlToActiveApi(null);
      }
    }
  },
  setActiveTab(id: string, syncUrl = true) {
    if (explorerStore.isRunning) return;
    explorerStore.activeTab = id;
    if (syncUrl) {
      syncUrlToActiveApi(id);
    }
  },
  toggleGroup(groupId: string) {
    explorerStore.expandedGroups[groupId] = !explorerStore.expandedGroups[groupId];
  },
  setMobileSidebarOpen(open: boolean) {
    explorerStore.isMobileSidebarOpen = open;
  },
  toggleSidebar() {
    explorerStore.isSidebarCollapsed = !explorerStore.isSidebarCollapsed;
  },
  setSidebarCollapsed(collapsed: boolean) {
    explorerStore.isSidebarCollapsed = collapsed;
  },
  toggleTheme() {
    explorerStore.theme = explorerStore.theme === 'dark' ? 'light' : 'dark';
  },
};
