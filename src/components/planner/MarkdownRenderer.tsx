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
            <h2 className="mt-4 text-xl font-extrabold tracking-tight text-ink-primary first:mt-0">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h3 className="mt-4 border-b border-[#007BA7]/15 pb-1 text-lg font-bold tracking-tight text-ink-primary first:mt-0 dark:border-white/10">
              {children}
            </h3>
          ),
          h3: ({ children }) => (
            <h4 className="mt-3 text-base font-bold text-brand-accent first:mt-0">
              {children}
            </h4>
          ),
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc space-y-1.5 pl-5 marker:text-brand-accent">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-brand-accent">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="pl-0.5">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-bold text-ink-primary">{children}</strong>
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
                className="font-semibold text-brand-accent underline underline-offset-2 hover:opacity-85"
              >
                {children}
              </a>
            );
          },
          blockquote: ({ children }) => (
            <blockquote className="rounded-r-xl border-l-3 border-[#007BA7] bg-[#007BA7]/8 px-3.5 py-2 text-ink-secondary dark:bg-white/6">
              {children}
            </blockquote>
          ),
          code: ({ children }) => (
            <code className="rounded-md bg-[#007BA7]/10 px-1.5 py-0.5 text-xs font-semibold text-ink-primary dark:bg-white/10">
              {children}
            </code>
          ),
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-2xl border border-[#007BA7]/18 dark:border-white/12">
              <table className="min-w-full divide-y divide-[#007BA7]/15 text-left text-xs sm:text-sm dark:divide-white/10">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[#007BA7]/10 font-bold text-ink-primary dark:bg-white/8">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-[#007BA7]/10 dark:divide-white/8">
              {children}
            </tbody>
          ),
          th: ({ children }) => (
            <th className="px-3.5 py-2.5 font-bold whitespace-nowrap">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3.5 py-2 align-top text-ink-secondary">
              {children}
            </td>
          ),
          hr: () => (
            <hr className="my-3 border-[#007BA7]/15 dark:border-white/10" />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
