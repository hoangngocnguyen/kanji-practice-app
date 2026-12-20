import React, { useMemo } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

// Configure marked for clean GFM and line breaks
marked.setOptions({
  gfm: true,
  breaks: true,
});

const SAFE_URI_REGEXP = /^(?:(?:https?|mailto|tel):|[/#])/i;
let domPurifyHookRegistered = false;

if (typeof window !== 'undefined' && !domPurifyHookRegistered) {
  domPurifyHookRegistered = true;
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      const target = node.getAttribute('target');
      if (target === '_blank') {
        node.setAttribute('rel', 'noopener noreferrer');
      }
      const href = node.getAttribute('href') || '';
      if (href && !SAFE_URI_REGEXP.test(href.trim())) {
        node.removeAttribute('href');
      }
    }
  });
}

function escapeHtmlFallback(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\n/g, '<br />');
}

/**
 * Strips markdown syntax to generate clean, legible plain text
 * for compact snippets and card previews without ugly asterisks or hash marks.
 */
export function stripMarkdown(markdown: string): string {
  if (!markdown) return '';
  return markdown
    .replace(/```[\s\S]*?```/g, '') // Remove code blocks
    .replace(/^#+\s+/gm, '') // Remove headers
    .replace(/\*\*(.*?)\*\*/g, '$1') // Bold **text**
    .replace(/__(.*?)__/g, '$1') // Bold __text__
    .replace(/\*(.*?)\*/g, '$1') // Italic *text*
    .replace(/_(.*?)_/g, '$1') // Italic _text*
    .replace(/~~(.*?)~~/g, '$1') // Strikethrough
    .replace(/`{1,3}(.*?)`{1,3}/g, '$1') // Inline code
    .replace(/\[(.*?)\]\(.*?\)/g, '$1') // Links [text](url)
    .replace(/^>\s+/gm, '') // Blockquotes
    .replace(/^[\*\-\+]\s+/gm, '') // List items
    .replace(/^\d+\.\s+/gm, '') // Numbered list items
    .replace(/\n+/g, ' ') // Collapse newlines
    .trim();
}

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  className = '',
}) => {
  const sanitizedHtml = useMemo(() => {
    if (!content) return '';
    try {
      const rawHtml = marked.parse(content) as string;
      return DOMPurify.sanitize(rawHtml, {
        ADD_ATTR: ['target', 'rel'],
        FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select'],
        FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onmouseenter'],
        ALLOW_DATA_ATTR: false,
        ALLOWED_URI_REGEXP: SAFE_URI_REGEXP,
      });
    } catch {
      return escapeHtmlFallback(content);
    }
  }, [content]);

  return (
    <div
      className={`markdown-body text-slate-700 dark:text-slate-200 leading-relaxed ${className}`}
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
};
