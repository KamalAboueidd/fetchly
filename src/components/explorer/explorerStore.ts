import { proxy } from 'valtio';

export interface ExplorerState {
  openTabs: string[];
  activeTab: string | null;
  expandedGroups: Record<string, boolean>;
  isMobileDrawerOpen: boolean;
}

export const explorerStore = proxy<ExplorerState>({
  openTabs: [],
  activeTab: null,
  expandedGroups: {
    'group:collections': true,
    'group:categories': false,
  },
  isMobileDrawerOpen: false,
});

export const explorerActions = {
  openApi(id: string) {
    if (!explorerStore.openTabs.includes(id)) {
      explorerStore.openTabs.push(id);
    }
    explorerStore.activeTab = id;
    explorerStore.isMobileDrawerOpen = false;
  },

  closeTab(id: string, e?: React.MouseEvent) {
    if (e) {
      e.stopPropagation();
    }
    const idx = explorerStore.openTabs.indexOf(id);
    if (idx === -1) return;

    explorerStore.openTabs.splice(idx, 1);

    if (explorerStore.activeTab === id) {
      if (explorerStore.openTabs.length > 0) {
        // Switch to adjacent tab (previous if available, else new current index)
        const nextIdx = Math.max(0, idx - 1);
        explorerStore.activeTab = explorerStore.openTabs[nextIdx];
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

  toggleMobileDrawer(open?: boolean) {
    if (typeof open === 'boolean') {
      explorerStore.isMobileDrawerOpen = open;
    } else {
      explorerStore.isMobileDrawerOpen = !explorerStore.isMobileDrawerOpen;
    }
  },
};
