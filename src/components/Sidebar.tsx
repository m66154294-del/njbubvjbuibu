import React, { useMemo, useState } from 'react';
import {
  Download,
  Globe,
  MessageSquare,
  Moon,
  PanelLeftClose,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  SlidersHorizontal,
  Sun,
  Trash2,
  X,
  Check,
} from 'lucide-react';
import type { Conversation, ThemeMode, UiLang } from '../types/chat';
import type { TranslationDict } from '../i18n/translations';

interface SidebarProps {
  isOpen: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
  conversations: Conversation[];
  activeId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  onTogglePinConversation: (id: string) => void;
  onClearAll: () => void;
  onExportAll: () => void;
  onOpenInstructions: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  lang: UiLang;
  onToggleLang: () => void;
  hasCustomInstruction: boolean;
  t: TranslationDict;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onCloseMobile,
  onToggleCollapse,
  conversations,
  activeId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  onRenameConversation,
  onTogglePinConversation,
  onClearAll,
  onExportAll,
  onOpenInstructions,
  theme,
  onToggleTheme,
  lang,
  onToggleLang,
  hasCustomInstruction,
  t,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  }, [conversations, searchQuery]);

  const grouped = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;

    const pinned: Conversation[] = [];
    const today: Conversation[] = [];
    const yesterday: Conversation[] = [];
    const earlier: Conversation[] = [];

    for (const conv of filteredConversations) {
      if (conv.pinned) {
        pinned.push(conv);
      } else if (conv.updatedAt >= startOfToday) {
        today.push(conv);
      } else if (conv.updatedAt >= startOfYesterday) {
        yesterday.push(conv);
      } else {
        earlier.push(conv);
      }
    }

    return [
      { key: 'pinned', label: t.pinned, items: pinned },
      { key: 'today', label: t.today, items: today },
      { key: 'yesterday', label: t.yesterday, items: yesterday },
      { key: 'earlier', label: t.earlier, items: earlier },
    ].filter((g) => g.items.length > 0);
  }, [filteredConversations, t]);

  const startRename = (conv: Conversation) => {
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  };

  const commitRename = () => {
    if (editingId && editingTitle.trim()) {
      onRenameConversation(editingId, editingTitle.trim());
    }
    setEditingId(null);
    setEditingTitle('');
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/40 md:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 start-0 z-40 flex flex-col w-72 shrink-0 bg-zinc-50 dark:bg-zinc-900 border-e border-zinc-200 dark:border-zinc-800 transition-transform duration-200 ease-out ${
          isOpen
            ? 'translate-x-0'
            : lang === 'ar'
            ? 'translate-x-full md:hidden'
            : '-translate-x-full md:hidden'
        }`}
      >
        {/* Top brand + New chat */}
        <div className="p-3 flex items-center justify-between gap-2 border-b border-zinc-200/80 dark:border-zinc-800/80">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className="flex-1 flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="flex items-center gap-2">
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t.newChat}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            title={t.brand}
            className="p-2.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* Search input */}
        <div className="px-3 pt-3 pb-2">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-zinc-400 absolute start-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full ps-9 pe-8 py-2 text-sm rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-teal-600 dark:focus:border-teal-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute end-2 p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Conversations list */}
        <div className="flex-1 overflow-y-auto px-2 py-2 space-y-4">
          {grouped.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              {searchQuery ? t.noSearchResults : t.noConversations}
            </div>
          ) : (
            grouped.map((group) => (
              <div key={group.key}>
                <div className="px-2.5 pb-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((conv) => {
                    const isActive = conv.id === activeId;
                    const isEditing = editingId === conv.id;

                    return (
                      <div
                        key={conv.id}
                        className={`group relative flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors ${
                          isActive
                            ? 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium'
                            : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60'
                        }`}
                      >
                        {isEditing ? (
                          <div className="flex items-center gap-1 w-full">
                            <input
                              type="text"
                              autoFocus
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename();
                                if (e.key === 'Escape') {
                                  setEditingId(null);
                                  setEditingTitle('');
                                }
                              }}
                              className="flex-1 min-w-0 bg-white dark:bg-zinc-950 border border-teal-600 rounded px-2 py-1 text-xs focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={commitRename}
                              className="p-1 text-teal-600 hover:text-teal-500 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectConversation(conv.id);
                                onCloseMobile();
                              }}
                              className="flex-1 min-w-0 flex items-center gap-2 text-start cursor-pointer py-0.5"
                            >
                              <MessageSquare className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
                              <span className="truncate">{conv.title || t.untitledChat}</span>
                            </button>

                            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                              <button
                                type="button"
                                onClick={() => onTogglePinConversation(conv.id)}
                                title={conv.pinned ? t.unpin : t.pin}
                                className="p-1 rounded hover:bg-zinc-300/60 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 cursor-pointer"
                              >
                                {conv.pinned ? (
                                  <PinOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Pin className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => startRename(conv)}
                                title={t.rename}
                                className="p-1 rounded hover:bg-zinc-300/60 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteConversation(conv.id)}
                                title={t.delete}
                                className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-950/60 text-zinc-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer controls */}
        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5">
          <button
            type="button"
            onClick={onOpenInstructions}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <SlidersHorizontal className="w-4 h-4 text-zinc-500" />
              <span>{t.customInstructions}</span>
            </span>
            {hasCustomInstruction && (
              <span className="text-xs text-teal-600 dark:text-teal-400 font-medium">✓</span>
            )}
          </button>

          {conversations.length > 0 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onExportAll}
                className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>{t.exportChats}</span>
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-zinc-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.clearAll}</span>
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-red-600 text-white hover:bg-red-700 cursor-pointer whitespace-nowrap"
                  >
                    {t.confirmClearAll}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2 py-1.5 rounded-md text-xs text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
                  >
                    {t.cancel}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="pt-1.5 flex items-center justify-between gap-2 border-t border-zinc-200/70 dark:border-zinc-800/70">
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  <span>{t.lightMode}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span>{t.darkMode}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleLang}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t.switchLangLabel}</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
