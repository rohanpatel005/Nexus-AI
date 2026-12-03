import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@testing-library/jest-dom/vitest';
import { AuthPage } from '../pages/AuthPage';
import { MessageComposer } from '../components/chat/MessageComposer';
import { DashboardPage } from '../pages/DashboardPage';

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('NEXUS AI Frontend Components', () => {
  it('renders Login page with email and password fields', () => {
    renderWithProviders(<AuthPage mode="login" />);
    expect(screen.getByText('Sign in to NEXUS AI')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('you@example.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Minimum 8 characters')).toBeInTheDocument();
  });

  it('renders Signup page with display name field', () => {
    renderWithProviders(<AuthPage mode="signup" />);
    expect(screen.getByText('Create your NEXUS AI workspace')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('e.g. Ronny')).toBeInTheDocument();
  });

  it('MessageComposer sends on Enter and clears input', () => {
    const onSend = vi.fn();
    renderWithProviders(<MessageComposer onSend={onSend} />);
    const textarea = screen.getByPlaceholderText(/Ask NEXUS AI anything/i);
    fireEvent.change(textarea, { target: { value: 'Explain FlashAttention' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });
    expect(onSend).toHaveBeenCalledWith('Explain FlashAttention');
    expect((textarea as HTMLTextAreaElement).value).toBe('');
  });

  it('DashboardPage renders welcome heading and all 6 learning mode cards', () => {
    renderWithProviders(<DashboardPage />);
    expect(
      screen.getByText('Your intelligence. Your learning. Your next breakthrough.')
    ).toBeInTheDocument();
    expect(screen.getByText('GATE Preparation')).toBeInTheDocument();
    expect(screen.getByText('AI & LLM Research')).toBeInTheDocument();
    expect(screen.getByText('FDE Mentor')).toBeInTheDocument();
    expect(screen.getByText('Software Development')).toBeInTheDocument();
    expect(screen.getByText('System Design')).toBeInTheDocument();
    expect(screen.getByText('General Learning')).toBeInTheDocument();
  });
});
