import { proxy } from 'valtio';

export interface UIState {
  isMegaMenuOpen: boolean;
  isMobileMenuOpen: boolean;
  isScrolled: boolean;
  isHeroExpanded: boolean;
}

export const uiState = proxy<UIState>({
  isMegaMenuOpen: false,
  isMobileMenuOpen: false,
  isScrolled: false,
  isHeroExpanded: false,
});

export const uiActions = {
  toggleMegaMenu: () => {
    uiState.isMegaMenuOpen = !uiState.isMegaMenuOpen;
    if (uiState.isMegaMenuOpen) {
      uiState.isMobileMenuOpen = false;
    }
  },
  setMegaMenuOpen: (open: boolean) => {
    uiState.isMegaMenuOpen = open;
    if (open) {
      uiState.isMobileMenuOpen = false;
    }
  },
  toggleMobileMenu: () => {
    uiState.isMobileMenuOpen = !uiState.isMobileMenuOpen;
    if (uiState.isMobileMenuOpen) {
      uiState.isMegaMenuOpen = false;
    }
  },
  setMobileMenuOpen: (open: boolean) => {
    uiState.isMobileMenuOpen = open;
    if (open) {
      uiState.isMegaMenuOpen = false;
    }
  },
  setScrolled: (scrolled: boolean) => {
    uiState.isScrolled = scrolled;
  },
  setHeroExpanded: (expanded: boolean) => {
    uiState.isHeroExpanded = expanded;
  },
  closeAll: () => {
    uiState.isMegaMenuOpen = false;
    uiState.isMobileMenuOpen = false;
  },
};
