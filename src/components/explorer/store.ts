import { proxy } from 'valtio';
import type { ExplorerApiItem, ExplorerGroupItem } from './types';
import { SIDEBAR_GROUP_MIN } from '../../config';

export interface ExplorerActiveGroup {
  type: 'collection' | 'category';
  id: string;
  name: string;
}

export interface ExplorerStore {
  openTabs: string[];
  activeTab: string | null;
  activeGroup: ExplorerActiveGroup | null;
  expandedGroups: Record<string, boolean>;
  isMobileSidebarOpen: boolean;
  isSidebarCollapsed: boolean;
  theme: 'dark' | 'light';
  isRunning: boolean;
  searchQuery: string;
  authFilter: 'all' | 'none' | 'key' | 'service';
  corsFilter: boolean;
  isSearchModalOpen: boolean;
}

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('fetchly_explorer_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {}
  }
  return 'light';
}

export const explorerStore = proxy<ExplorerStore>({
  openTabs: [],
  activeTab: null,
  activeGroup: null,
  expandedGroups: {
    'root:collections': true,
    'root:categories': true,
  },
  isMobileSidebarOpen: false,
  isSidebarCollapsed: false,
  theme: getInitialTheme(),
  isRunning: false,
  searchQuery: '',
  authFilter: 'all',
  corsFilter: false,
  isSearchModalOpen: false,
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
  setSearchQuery(query: string) {
    explorerStore.searchQuery = query;
  },
  setAuthFilter(filter: 'all' | 'none' | 'key' | 'service') {
    explorerStore.authFilter = filter;
  },
  toggleAuthFilter(filter: 'none' | 'key' | 'service') {
    explorerStore.authFilter = explorerStore.authFilter === filter ? 'all' : filter;
  },
  toggleCorsFilter() {
    explorerStore.corsFilter = !explorerStore.corsFilter;
  },
  clearFilters() {
    explorerStore.searchQuery = '';
    explorerStore.authFilter = 'all';
    explorerStore.corsFilter = false;
  },
  expandAncestorsForApi(
    id: string,
    apis: Record<string, ExplorerApiItem>,
    collections?: ExplorerGroupItem[],
    categories?: ExplorerGroupItem[]
  ) {
    const api = apis[id];
    if (!api) return;

    // Expand category ancestors
    if (api.category) {
      explorerStore.expandedGroups['root:categories'] = true;
      const matchedCat = categories?.find(
        (c) => c.name.toLowerCase() === api.category.toLowerCase() || c.id === api.category.toLowerCase()
      );
      const catKey = matchedCat ? `cat:${matchedCat.id}` : `cat:${api.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      explorerStore.expandedGroups[catKey] = true;
    }

    // Expand collection ancestors
    if (api.collections && api.collections.length > 0) {
      explorerStore.expandedGroups['root:collections'] = true;
      for (const colId of api.collections) {
        explorerStore.expandedGroups[`col:${colId}`] = true;
        const colObj = collections?.find((c) => c.id === colId);
        const colTotal = colObj ? colObj.apiIds.length : (colObj ? (colObj as any).count : 0);
        if (colTotal >= SIDEBAR_GROUP_MIN && api.category) {
          explorerStore.expandedGroups[`col:${colId}:cat:${api.category}`] = true;
        }
      }
    }
  },
  openGroup(type: 'collection' | 'category', id: string, name: string, syncUrl = true) {
    if (explorerStore.isRunning) return;
    explorerStore.activeGroup = { type, id, name };
    explorerStore.activeTab = null;
    explorerStore.isMobileSidebarOpen = false;
    if (syncUrl && typeof window !== 'undefined') {
      const paramKey = type === 'collection' ? 'collection' : 'category';
      const targetUrl = `/explorer?${paramKey}=${encodeURIComponent(id)}`;
      if (window.location.pathname + window.location.search !== targetUrl) {
        window.history.pushState(null, '', targetUrl);
      }
    }
  },
  clearActiveGroup() {
    explorerStore.activeGroup = null;
  },
  openApi(
    id: string,
    syncUrl = true,
    apis?: Record<string, ExplorerApiItem>,
    collections?: ExplorerGroupItem[],
    categories?: ExplorerGroupItem[]
  ) {
    if (explorerStore.isRunning) return;
    if (!explorerStore.openTabs.includes(id)) {
      explorerStore.openTabs.push(id);
    }
    explorerStore.activeTab = id;
    explorerStore.isMobileSidebarOpen = false;

    if (apis) {
      explorerActions.expandAncestorsForApi(id, apis, collections, categories);
    }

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
  setGroupExpanded(groupId: string, expanded: boolean) {
    explorerStore.expandedGroups[groupId] = expanded;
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
  setSearchModalOpen(open: boolean) {
    explorerStore.isSearchModalOpen = open;
  },
  toggleSearchModal() {
    explorerStore.isSearchModalOpen = !explorerStore.isSearchModalOpen;
  },
  toggleTheme() {
    const nextTheme = explorerStore.theme === 'dark' ? 'light' : 'dark';
    explorerStore.theme = nextTheme;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('fetchly_explorer_theme', nextTheme);
      } catch {}
    }
  },
};
