import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Pencil,
  RefreshCw,
  Square,
  Volume2,
} from 'lucide-react';
import type { ChatMessage, UiLang } from '../types/chat';
import type { TranslationDict } from '../i18n/translations';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MessageItemProps {
  message: ChatMessage;
  isStreaming: boolean;
  isLast: boolean;
  lang: UiLang;
  t: TranslationDict;
  onRegenerate: (messageId: string) => void;
  onEditUserMessage: (messageId: string, newText: string) => void;
}

export const MessageItem: React.FC<MessageItemProps> = ({
  message,
  isStreaming,
  lang,
  t,
  onRegenerate,
  onEditUserMessage,
}) => {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftText, setDraftText] = useState(message.text);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleToggleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      message.text.replace(/```[\s\S]*?```/g, '').replace(/[*#`]/g, '')
    );
    const hasArabic = /[\u0600-\u06FF]/.test(message.text);
    utterance.lang = hasArabic ? 'ar-SA' : lang === 'ar' ? 'ar-SA' : 'en-US';
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleSaveEdit = () => {
    const trimmed = draftText.trim();
    if (!trimmed) return;
    setIsEditing(false);
    onEditUserMessage(message.id, trimmed);
  };

  if (isUser) {
    return (
      <div className="group flex flex-col items-end w-full">
        <div className="max-w-[85%] sm:max-w-[75%] space-y-2">
          {/* Attachments */}
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap justify-end gap-2">
              {message.attachments.map((att) =>
                att.kind === 'image' && att.previewUrl ? (
                  <img
                    key={att.id}
                    src={att.previewUrl}
                    alt={att.name}
                    className="max-h-52 max-w-xs rounded-xl object-cover border border-zinc-200 dark:border-zinc-800"
                  />
                ) : (
                  <div
                    key={att.id}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300"
                  >
                    <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span className="truncate max-w-[180px]">{att.name}</span>
                  </div>
                )
              )}
            </div>
          )}

          {isEditing ? (
            <div className="w-full min-w-[280px] sm:min-w-[420px] rounded-2xl p-3 bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 space-y-2">
              <textarea
                rows={3}
                dir="auto"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    handleSaveEdit();
                  }
                  if (e.key === 'Escape') {
                    setIsEditing(false);
                    setDraftText(message.text);
                  }
                }}
                className="w-full bg-transparent text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none resize-y"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setDraftText(message.text);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-teal-600 text-white hover:bg-teal-700 cursor-pointer"
                >
                  {t.saveAndSend}
                </button>
              </div>
            </div>
          ) : (
            message.text && (
              <div
                dir="auto"
                className="px-4 py-3 rounded-2xl bg-zinc-100 dark:bg-zinc-800/90 text-zinc-900 dark:text-zinc-100 text-[15px] leading-relaxed whitespace-pre-wrap break-words"
              >
                {message.text}
              </div>
            )
          )}
        </div>

        {/* User message hover actions */}
        {!isEditing && !isStreaming && (
          <div className="flex items-center gap-1 mt-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={handleCopy}
              title={t.copy}
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-teal-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftText(message.text);
                setIsEditing(true);
              }}
              title={t.edit}
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="group flex items-start gap-3 sm:gap-4 w-full">
      {/* Assistant geometric emblem */}
      <div
        className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-center shrink-0 mt-0.5 text-teal-600 dark:text-teal-400"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
        </svg>
      </div>

      <div className="flex-1 min-w-0 space-y-2.5">
        {/* Waiting / Thinking state */}
        {isStreaming && !message.text && !message.error && (
          <div className="py-1.5 text-sm text-zinc-500 dark:text-zinc-400">
            {message.mode === 'deep' ? t.thinkingLabel : t.writingLabel}
          </div>
        )}

        {/* Streamed or completed markdown */}
        {message.text && (
          <MarkdownRenderer
            content={message.text}
            copyLabel={t.copyCode}
            copiedLabel={t.copied}
          />
        )}

        {/* Error state */}
        {message.error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-2">
              <p>{message.error}</p>
              {!isStreaming && (
                <button
                  type="button"
                  onClick={() => onRegenerate(message.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-600 text-white hover:bg-red-700 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t.retry}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Web search grounding citations */}
        {message.sources && message.sources.length > 0 && (
          <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/70">
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
              {t.sourcesTitle}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
              {message.sources.map((src, idx) => (
                <a
                  key={src.uri}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 hover:underline max-w-[260px]"
                >
                  <span className="tabular-nums text-zinc-400">{idx + 1}.</span>
                  <span className="truncate">{src.title}</span>
                  <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Assistant action bar */}
        {!isStreaming && message.text && (
          <div className="flex items-center gap-1 pt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span className="text-teal-600 dark:text-teal-400">{t.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{t.copy}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onRegenerate(message.id)}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t.regenerate}</span>
            </button>

            {typeof window !== 'undefined' && 'speechSynthesis' in window && (
              <button
                type="button"
                onClick={handleToggleSpeak}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
              >
                {isSpeaking ? (
                  <>
                    <Square className="w-3 h-3 fill-current" />
                    <span>{t.stopSpeaking}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{t.speak}</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
