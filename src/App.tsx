import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanelLeftOpen, Plus } from 'lucide-react';
import { TRANSLATIONS } from './i18n/translations';
import type {
  AppSettings,
  ChatAttachment,
  ChatMessage,
  Conversation,
  ModelMode,
  SourceCitation,
} from './types/chat';
import { Sidebar } from './components/Sidebar';
import { MessageItem } from './components/MessageItem';
import { Composer } from './components/Composer';
import { CustomInstructionsModal } from './components/CustomInstructionsModal';

const STORAGE_CONVS_KEY = 'bayan_conversations_v1';
const STORAGE_SETTINGS_KEY = 'bayan_settings_v1';
const STORAGE_ACTIVE_KEY = 'bayan_active_id_v1';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  lang: 'ar',
  modelMode: 'balanced',
  useWebSearch: false,
  customInstruction: '',
};

function createId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_CONVS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [conversations, setConversations] = useState<Conversation[]>(loadConversations);
  const [activeId, setActiveId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_ACTIVE_KEY);
    } catch {
      return null;
    }
  });

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768;
    }
    return true;
  });
  const [instructionsOpen, setInstructionsOpen] = useState(false);

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [streamingConvId, setStreamingConvId] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const userScrolledUpRef = useRef(false);

  const t = TRANSLATIONS[settings.lang];

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) || null,
    [conversations, activeId]
  );

  // Sync HTML dir, lang, theme class, and title
  useEffect(() => {
    const root = document.documentElement;
    root.lang = settings.lang;
    root.dir = settings.lang === 'ar' ? 'rtl' : 'ltr';
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    document.title = settings.lang === 'ar'
      ? 'بيان — مساعد الذكاء الاصطناعي'
      : 'Bayan — AI Assistant';

    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage write failure
    }
  }, [settings]);

  // Persist conversations safely
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONVS_KEY, JSON.stringify(conversations));
    } catch {
      // Fallback: strip base64 image payloads from older conversations if quota exceeded
      try {
        const compact = conversations.map((c, idx) =>
          idx === 0
            ? c
            : {
                ...c,
                messages: c.messages.map((m) => ({
                  ...m,
                  attachments: m.attachments?.map((a) => ({
                    ...a,
                    data: a.kind === 'image' ? '' : a.data.slice(0, 2000),
                    previewUrl: undefined,
                  })),
                })),
              }
        );
        localStorage.setItem(STORAGE_CONVS_KEY, JSON.stringify(compact));
      } catch {
        // Ignore if still exceeded
      }
    }
  }, [conversations]);

  useEffect(() => {
    try {
      if (activeId) {
        localStorage.setItem(STORAGE_ACTIVE_KEY, activeId);
      } else {
        localStorage.removeItem(STORAGE_ACTIVE_KEY);
      }
    } catch {
      // Ignore
    }
  }, [activeId]);

  // Smart auto-scroll
  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    userScrolledUpRef.current = distanceFromBottom > 120;
  };

  useEffect(() => {
    if (!userScrolledUpRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: streamingConvId ? 'auto' : 'smooth' });
    }
  }, [activeConversation?.messages, streamingConvId]);

  const stopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setStreamingConvId(null);
  }, []);

  const handleNewChat = useCallback(() => {
    if (streamingConvId) {
      stopGeneration();
    }
    setActiveId(null);
    setInput('');
    setAttachments([]);
    userScrolledUpRef.current = false;
  }, [streamingConvId, stopGeneration]);

  const fetchAutoTitle = useCallback(
    async (convId: string, userMsg: string, assistantMsg: string) => {
      try {
        const res = await fetch('/api/chat/title', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userMessage: userMsg,
            assistantMessage: assistantMsg,
            uiLang: settings.lang,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { title?: string };
        if (data.title) {
          setConversations((prev) =>
            prev.map((c) => (c.id === convId ? { ...c, title: data.title! } : c))
          );
        }
      } catch {
        // Keep fallback title
      }
    },
    [settings.lang]
  );

  const streamCompletion = useCallback(
    async (
      convId: string,
      historyMessages: ChatMessage[],
      assistantMsgId: string,
      isFirstTurn: boolean
    ) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setStreamingConvId(convId);
      userScrolledUpRef.current = false;

      const payloadMessages = historyMessages
        .filter((m) => !m.error && (m.text.trim().length > 0 || (m.attachments?.length ?? 0) > 0))
        .map((m) => ({
          role: m.role,
          text: m.text,
          attachments: m.attachments?.map((a) => ({
            name: a.name,
            mimeType: a.mimeType,
            data: a.data,
            kind: a.kind,
          })),
        }));

      let accumulatedText = '';

      try {
        const response = await fetch('/api/chat/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: payloadMessages,
            modelMode: settings.modelMode,
            systemInstruction: settings.customInstruction,
            useWebSearch: settings.useWebSearch,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          let errMsg = `HTTP ${response.status}`;
          try {
            const errJson = (await response.json()) as { error?: string };
            if (errJson.error) errMsg = errJson.error;
          } catch {
            // Keep HTTP status message
          }
          throw new Error(errMsg);
        }

        if (!response.body) {
          throw new Error('Empty response stream');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n\n');
          buffer = lines.pop() ?? '';

          for (const block of lines) {
            const trimmed = block.trim();
            if (!trimmed.startsWith('data:')) continue;
            const jsonStr = trimmed.replace(/^data:\s*/, '');
            if (!jsonStr) continue;

            let event: {
              type: string;
              text?: string;
              sources?: SourceCitation[];
              error?: string;
            };
            try {
              event = JSON.parse(jsonStr);
            } catch {
              continue;
            }

            if (event.type === 'delta' && event.text) {
              accumulatedText += event.text;
              const currentText = accumulatedText;
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === convId
                    ? {
                        ...c,
                        updatedAt: Date.now(),
                        messages: c.messages.map((m) =>
                          m.id === assistantMsgId ? { ...m, text: currentText } : m
                        ),
                      }
                    : c
                )
              );
            } else if (event.type === 'sources' && Array.isArray(event.sources)) {
              const sources = event.sources;
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === convId
                    ? {
                        ...c,
                        messages: c.messages.map((m) =>
                          m.id === assistantMsgId ? { ...m, sources } : m
                        ),
                      }
                    : c
                )
              );
            } else if (event.type === 'error') {
              throw new Error(event.error || 'Stream error');
            }
          }
        }

        if (isFirstTurn && accumulatedText.trim()) {
          const firstUser = historyMessages.find((m) => m.role === 'user')?.text || '';
          if (firstUser) {
            void fetchAutoTitle(convId, firstUser, accumulatedText);
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالخادم.';
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, error: message } : m
                  ),
                }
              : c
          )
        );
      } finally {
        setStreamingConvId(null);
        abortControllerRef.current = null;
      }
    },
    [settings.modelMode, settings.customInstruction, settings.useWebSearch, fetchAutoTitle]
  );

  const handleSend = useCallback(
    async (overrideText?: string) => {
      const textToSend = (overrideText ?? input).trim();
      const filesToSend = overrideText ? [] : attachments;

      if (!textToSend && filesToSend.length === 0) return;
      if (streamingConvId) return;

      const userMsg: ChatMessage = {
        id: createId(),
        role: 'user',
        text: textToSend,
        attachments: filesToSend.length > 0 ? filesToSend : undefined,
        createdAt: Date.now(),
      };

      const assistantMsg: ChatMessage = {
        id: createId(),
        role: 'model',
        text: '',
        createdAt: Date.now(),
        mode: settings.modelMode,
      };

      if (!overrideText) {
        setInput('');
        setAttachments([]);
      }

      if (!activeConversation) {
        const newConvId = createId();
        const fallbackTitle =
          textToSend.slice(0, 42) || filesToSend[0]?.name || t.untitledChat;
        const newConv: Conversation = {
          id: newConvId,
          title: fallbackTitle,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messages: [userMsg, assistantMsg],
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveId(newConvId);
        await streamCompletion(newConvId, [userMsg], assistantMsg.id, true);
      } else {
        const convId = activeConversation.id;
        const isFirstTurn = activeConversation.messages.length === 0;
        const updatedHistory = [...activeConversation.messages, userMsg];

        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  updatedAt: Date.now(),
                  messages: [...updatedHistory, assistantMsg],
                }
              : c
          )
        );
        await streamCompletion(convId, updatedHistory, assistantMsg.id, isFirstTurn);
      }
    },
    [
      input,
      attachments,
      streamingConvId,
      activeConversation,
      settings.modelMode,
      t.untitledChat,
      streamCompletion,
    ]
  );

  const handleRegenerate = useCallback(
    async (assistantMsgId: string) => {
      if (!activeConversation || streamingConvId) return;
      const idx = activeConversation.messages.findIndex((m) => m.id === assistantMsgId);
      if (idx === -1) return;

      const historyUpToPrompt = activeConversation.messages.slice(0, idx);
      const freshAssistant: ChatMessage = {
        id: createId(),
        role: 'model',
        text: '',
        createdAt: Date.now(),
        mode: settings.modelMode,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: [...historyUpToPrompt, freshAssistant],
              }
            : c
        )
      );

      await streamCompletion(
        activeConversation.id,
        historyUpToPrompt,
        freshAssistant.id,
        false
      );
    },
    [activeConversation, streamingConvId, settings.modelMode, streamCompletion]
  );

  const handleEditUserMessage = useCallback(
    async (userMsgId: string, newText: string) => {
      if (!activeConversation || streamingConvId) return;
      const idx = activeConversation.messages.findIndex((m) => m.id === userMsgId);
      if (idx === -1) return;

      const targetMsg = activeConversation.messages[idx];
      const editedUserMsg: ChatMessage = {
        ...targetMsg,
        text: newText,
        createdAt: Date.now(),
      };
      const freshAssistant: ChatMessage = {
        id: createId(),
        role: 'model',
        text: '',
        createdAt: Date.now(),
        mode: settings.modelMode,
      };

      const history = [...activeConversation.messages.slice(0, idx), editedUserMsg];

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: [...history, freshAssistant],
              }
            : c
        )
      );

      await streamCompletion(activeConversation.id, history, freshAssistant.id, false);
    },
    [activeConversation, streamingConvId, settings.modelMode, streamCompletion]
  );

  const handleExportAll = () => {
    const dataStr = JSON.stringify(conversations, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bayan-chats-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const modes: ModelMode[] = ['fast', 'balanced', 'deep'];

  return (
    <div className="h-dvh flex overflow-hidden bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <Sidebar
        isOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        onToggleCollapse={() => setSidebarOpen((v) => !v)}
        conversations={conversations}
        activeId={activeId}
        onSelectConversation={(id) => {
          if (streamingConvId && streamingConvId !== id) {
            stopGeneration();
          }
          setActiveId(id);
          userScrolledUpRef.current = false;
        }}
        onNewChat={handleNewChat}
        onDeleteConversation={(id) => {
          if (streamingConvId === id) stopGeneration();
          setConversations((prev) => prev.filter((c) => c.id !== id));
          if (activeId === id) setActiveId(null);
        }}
        onRenameConversation={(id, newTitle) => {
          setConversations((prev) =>
            prev.map((c) => (c.id === id ? { ...c, title: newTitle } : c))
          );
        }}
        onTogglePinConversation={(id) => {
          setConversations((prev) =>
            prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c))
          );
        }}
        onClearAll={() => {
          if (streamingConvId) stopGeneration();
          setConversations([]);
          setActiveId(null);
        }}
        onExportAll={handleExportAll}
        onOpenInstructions={() => setInstructionsOpen(true)}
        theme={settings.theme}
        onToggleTheme={() =>
          setSettings((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' }))
        }
        lang={settings.lang}
        onToggleLang={() =>
          setSettings((s) => ({ ...s, lang: s.lang === 'ar' ? 'en' : 'ar' }))
        }
        hasCustomInstruction={settings.customInstruction.trim().length > 0}
        t={t}
      />

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Top bar (clean 3-zone layout) */}
        <header className="h-14 shrink-0 px-3 sm:px-5 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-4 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-sm">
          {/* Zone 1: Sidebar toggle + Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                className="p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleNewChat}
              className="flex items-center gap-2 text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="w-6 h-6 rounded-md bg-teal-600 text-white flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z" />
                </svg>
              </span>
              <span>{t.brand}</span>
            </button>
          </div>

          {/* Zone 2: Model Mode segmented control */}
          <div
            role="group"
            aria-label="Model mode"
            className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800"
          >
            {modes.map((mode) => {
              const active = settings.modelMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  title={t.modes[mode].desc}
                  onClick={() => setSettings((s) => ({ ...s, modelMode: mode }))}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {t.modes[mode].label}
                </button>
              );
            })}
          </div>

          {/* Zone 3: Primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.newChat}</span>
            </button>
          </div>
        </header>

        {/* Scrollable chat viewport */}
        <main
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto"
        >
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <div className="min-h-full flex flex-col items-center justify-center px-4 py-10">
              <div className="w-full max-w-2xl space-y-8">
                <div className="text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-teal-600/10 dark:bg-teal-500/15 border border-teal-600/20 dark:border-teal-500/20 flex items-center justify-center text-teal-600 dark:text-teal-400">
                    <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z" />
                      <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
                    </svg>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 text-balance">
                    {t.welcomeTitle}
                  </h1>
                  <p className="text-sm sm:text-base text-zinc-500 dark:text-zinc-400 max-w-xl mx-auto leading-relaxed">
                    {t.welcomeSubtitle}
                  </p>
                </div>

                {/* 4 Actionable prompt starters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {t.starters.map((starter) => (
                    <button
                      key={starter.title}
                      type="button"
                      onClick={() => void handleSend(starter.prompt)}
                      className="text-start p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 hover:border-teal-600/50 dark:hover:border-teal-500/50 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {starter.title}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                        {starter.subtitle}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto px-3 sm:px-6 py-6 space-y-7">
              {activeConversation.messages.map((msg, index) => (
                <MessageItem
                  key={msg.id}
                  message={msg}
                  isStreaming={
                    streamingConvId === activeConversation.id &&
                    index === activeConversation.messages.length - 1 &&
                    msg.role === 'model'
                  }
                  isLast={index === activeConversation.messages.length - 1}
                  lang={settings.lang}
                  t={t}
                  onRegenerate={(id) => void handleRegenerate(id)}
                  onEditUserMessage={(id, text) => void handleEditUserMessage(id, text)}
                />
              ))}
              <div ref={messagesEndRef} className="h-2" />
            </div>
          )}
        </main>

        {/* Bottom composer dock */}
        <footer className="shrink-0 bg-gradient-to-t from-white via-white to-white/80 dark:from-zinc-950 dark:via-zinc-950 dark:to-zinc-950/80">
          <Composer
            input={input}
            onChangeInput={setInput}
            attachments={attachments}
            onAddAttachments={(files) => setAttachments((prev) => [...prev, ...files])}
            onRemoveAttachment={(id) =>
              setAttachments((prev) => prev.filter((a) => a.id !== id))
            }
            useWebSearch={settings.useWebSearch}
            onToggleWebSearch={() =>
              setSettings((s) => ({ ...s, useWebSearch: !s.useWebSearch }))
            }
            isStreaming={Boolean(streamingConvId)}
            onSend={() => void handleSend()}
            onStop={stopGeneration}
            lang={settings.lang}
            t={t}
          />
        </footer>
      </div>

      <CustomInstructionsModal
        isOpen={instructionsOpen}
        initialValue={settings.customInstruction}
        onSave={(val) => setSettings((s) => ({ ...s, customInstruction: val }))}
        onClose={() => setInstructionsOpen(false)}
        t={t}
      />
    </div>
  );
}
