import { create } from 'zustand';

interface ChatState {
  userInput: string;
  setUserInput: (input: string) => void;
  error: { visible: boolean; message: string };
  setError: (error: { visible: boolean; message: string }) => void;
  clearError: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  userInput: '',
  setUserInput: (input) => set({ userInput: input }),
  error: { visible: false, message: '' },
  setError: (error) => set({ error }),
  clearError: () => set({ error: { visible: false, message: '' } }),
}));
