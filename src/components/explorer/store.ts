import { proxy } from 'valtio';

export interface ExplorerStore {
  openTabs: string[];
  activeTab: string | null;
  expandedGroups: Record<string, boolean>;
  isMobileSidebarOpen: boolean;
  theme: 'dark' | 'light';
}

export const explorerStore = proxy<ExplorerStore>({
  openTabs: [],
  activeTab: null,
  expandedGroups: {
    'root:collections': true,
    'root:categories': false,
  },
  isMobileSidebarOpen: false,
  theme: 'dark',
});

export const explorerActions = {
  openApi(id: string) {
    if (!explorerStore.openTabs.includes(id)) {
      explorerStore.openTabs.push(id);
    }
    explorerStore.activeTab = id;
    explorerStore.isMobileSidebarOpen = false;
  },
  closeTab(id: string) {
    const index = explorerStore.openTabs.indexOf(id);
    if (index === -1) return;

    explorerStore.openTabs.splice(index, 1);

    if (explorerStore.activeTab === id) {
      if (explorerStore.openTabs.length > 0) {
        const nextIndex = Math.min(index, explorerStore.openTabs.length - 1);
        explorerStore.activeTab = explorerStore.openTabs[nextIndex];
      } else {
        explorerStore.activeTab = null;
      }
    }
  },
  setActiveTab(id: string) {
    explorerStore.activeTab = id;
  },
  toggleGroup(groupId: string) {
    explorerStore.expandedGroups[groupId] = !explorerStore.expandedGroups[groupId];
  },
  setMobileSidebarOpen(open: boolean) {
    explorerStore.isMobileSidebarOpen = open;
  },
  toggleTheme() {
    explorerStore.theme = explorerStore.theme === 'dark' ? 'light' : 'dark';
  },
};
