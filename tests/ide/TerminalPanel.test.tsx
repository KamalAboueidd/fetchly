import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TerminalPanel } from '../../src/components/ide/TerminalPanel';
import { IdeFooter } from '../../src/components/ide/IdeFooter';
import { ideStore, ideActions } from '../../src/components/ide/store/ideStore';

describe('IDE TerminalPanel & IdeFooter UI', () => {
  beforeEach(() => {
    ideStore.layout.terminalVisible = true;
    ideStore.logs = [];
    ideStore.isWaitingForStdin = false;
    ideStore.stdinPrompt = '';
    ideStore.stdinMinCount = 0;
    ideStore.stdinLabels = [];
  });

  it('warns when fewer than expected stdin inputs are entered and submits on second press or full input', async () => {
    const stdinPromise = ideActions.requestStdin('Input (expects 2 values (k, s)):', 2, ['k', 's']);

    render(<TerminalPanel />);

    const textarea = screen.getByPlaceholderText(/enter 2 values separated by space/i);
    fireEvent.change(textarea, { target: { value: '2' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

    // First Enter with only 1 token shows warning instead of submitting incomplete input
    expect(screen.getByText(/expects 2 inputs \(k, s\), but you entered 1/i)).toBeInTheDocument();

    // User fixes input to "2 2" and presses Enter
    fireEvent.change(textarea, { target: { value: '2 2' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

    const resolved = await stdinPromise;
    expect(resolved).toBe('2 2');
  });

  it('displays the active file language accurately in IdeFooter', () => {
    ideStore.files = [
      { id: 'cpp-main', name: 'main.cpp', language: 'cpp', content: 'int main() {}' },
    ];
    ideStore.activeFileId = 'cpp-main';

    render(<IdeFooter />);
    expect(screen.getByText('C++')).toBeInTheDocument();
  });
});
