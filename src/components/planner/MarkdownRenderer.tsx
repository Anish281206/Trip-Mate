"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="space-y-3 break-words text-sm leading-relaxed text-ink-primary sm:text-[15px]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h2 className="mt-4 text-xl font-medium text-ink-primary first:mt-0">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h3 className="mt-4 border-b border-black/8 pb-1.5 text-base font-semibold text-ink-primary first:mt-0 dark:border-white/8">
              {children}
            </h3>
          ),
          h3: ({ children }) => (
            <h4 className="mt-3 text-sm font-semibold text-brand-accent first:mt-0 sm:text-base">
              {children}
            </h4>
          ),
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc space-y-1.5 pl-5 marker:text-ink-muted">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal space-y-1.5 pl-5 marker:font-mono marker:text-ink-muted">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="pl-0.5">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-ink-primary">{children}</strong>
          ),
          a: ({ href, children }) => {
            const safe =
              typeof href === "string" &&
              (href.startsWith("https://") || href.startsWith("http://"));
            if (!safe) return <span>{children}</span>;
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-brand-accent underline underline-offset-2 hover:opacity-80"
              >
                {children}
              </a>
            );
          },
          blockquote: ({ children }) => (
            <blockquote className="rounded-r-lg border-l-2 border-[#007BA7] bg-black/3 px-4 py-2 text-ink-secondary dark:bg-white/4">
              {children}
            </blockquote>
          ),
          code: ({ children }) => (
            <code className="rounded bg-black/6 px-1.5 py-0.5 font-mono text-xs text-ink-primary dark:bg-white/10">
              {children}
            </code>
          ),
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-xl border border-black/8 dark:border-white/8">
              <table className="min-w-full divide-y divide-black/8 text-left text-xs tabular-nums sm:text-sm dark:divide-white/8">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-black/3 font-medium text-ink-primary dark:bg-white/5">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-black/6 dark:divide-white/6">
              {children}
            </tbody>
          ),
          th: ({ children }) => (
            <th className="px-3 py-2 font-medium whitespace-nowrap">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 align-top text-ink-secondary">
              {children}
            </td>
          ),
          hr: () => (
            <hr className="my-4 border-black/8 dark:border-white/8" />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
