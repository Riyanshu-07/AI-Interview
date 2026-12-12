import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface MessageContentProps {
  text: string;
}

type Block =
  | { type: 'text'; content: string }
  | { type: 'code'; language: string; content: string };

function parseMessageBlocks(input: string): Block[] {
  if (!input) return [];
  const blocks: Block[] = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      const preceding = input.slice(lastIndex, match.index).trim();
      if (preceding) {
        blocks.push({ type: 'text', content: preceding });
      }
    }
    blocks.push({
      type: 'code',
      language: (match[1] || 'code').toLowerCase(),
      content: match[2].replace(/\n$/, ''),
    });
    lastIndex = fenceRegex.lastIndex;
  }

  if (lastIndex < input.length) {
    const trailing = input.slice(lastIndex).trim();
    if (trailing) {
      blocks.push({ type: 'text', content: trailing });
    }
  }

  if (blocks.length === 0) {
    blocks.push({ type: 'text', content: input });
  }

  return blocks;
}

function renderInlineSegments(line: string): React.ReactNode[] {
  const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts
    .filter((part) => part.length > 0)
    .map((part, idx) => {
      if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
        return (
          <code
            key={idx}
            className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-slate-900 dark:bg-slate-800 dark:text-slate-100"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
        return (
          <strong key={idx} className="font-semibold text-slate-950 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
}

const CodeBlock: React.FC<{ language: string; content: string }> = ({
  language,
  content,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard blocked
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0e1420]">
      <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-2 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span className="font-mono">{language}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-slate-900 dark:text-slate-100">
        <code>{content}</code>
      </pre>
    </div>
  );
};

export const MessageContent: React.FC<MessageContentProps> = ({ text }) => {
  const blocks = useMemo(() => parseMessageBlocks(text), [text]);

  return (
    <div className="space-y-3 text-[15px] leading-7 text-slate-800 dark:text-slate-100">
      {blocks.map((block, blockIdx) => {
        if (block.type === 'code') {
          return (
            <CodeBlock
              key={blockIdx}
              language={block.language}
              content={block.content}
            />
          );
        }

        const paragraphs = block.content.split(/\n{2,}/);
        return paragraphs.map((paragraph, pIdx) => {
          const lines = paragraph.split('\n');
          return (
            <p key={`${blockIdx}-${pIdx}`} className="whitespace-pre-wrap">
              {lines.map((line, lIdx) => (
                <React.Fragment key={lIdx}>
                  {renderInlineSegments(line)}
                  {lIdx < lines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </p>
          );
        });
      })}
    </div>
  );
};
