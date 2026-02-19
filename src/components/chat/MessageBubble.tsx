'use client';

import { useState, useCallback } from 'react';
import type { ChatMessage } from '@/types';

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const speakMessage = useCallback(() => {
    if (!message.content) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(message.content);
    utterance.rate = 0.9;
    utterance.pitch = 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }, [message.content, isSpeaking]);

  const copyMessage = useCallback(() => {
    if (!message.content) return;
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [message.content]);

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
          isUser
            ? 'bg-gradient-to-r from-[#ff66cc] to-[#cc44aa] text-white rounded-br-md'
            : 'bg-[#1a1a2e] border border-[#2a2a4a] text-gray-200 rounded-bl-md'
        }`}
      >
        {/* Message content */}
        <div
          className="text-[15px] leading-relaxed whitespace-pre-wrap break-words"
          style={{ letterSpacing: '0.01em' }}
        >
          {formatMessage(message.content)}
        </div>

        {/* Actions bar */}
        {!isUser && (
          <div className="flex items-center gap-2 mt-3 pt-2 border-t border-[#2a2a4a]/50">
            {/* TTS button */}
            <button
              onClick={speakMessage}
              className={`p-1.5 rounded-md text-xs transition-colors ${
                isSpeaking
                  ? 'text-[#ff66cc] bg-[#ff66cc]/10'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-[#252540]'
              }`}
              title={isSpeaking ? 'Stop speaking' : 'Read aloud'}
              aria-label={isSpeaking ? 'Stop text-to-speech' : 'Read aloud'}
            >
              {isSpeaking ? '⏹' : '🔊'}
            </button>

            {/* Copy button */}
            <button
              onClick={copyMessage}
              className="p-1.5 rounded-md text-xs text-gray-500 hover:text-gray-300 hover:bg-[#252540] transition-colors"
              title="Copy to clipboard"
              aria-label="Copy message"
            >
              {copied ? '✓' : '📋'}
            </button>

            {/* Token usage (if available) */}
            {message.tokensUsed && (
              <span className="text-[10px] text-gray-600 ml-auto">
                {message.tokensUsed.total} tokens
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Simple markdown-like formatting for messages.
 */
function formatMessage(content: string | undefined | null): React.ReactNode {
  if (!content) return null;

  // Split by bold markers
  const parts = content.split(/(\*\*[^*]+\*\*)/g);

  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}
