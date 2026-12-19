import React, { useState } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import type { Difficulty, InterviewType } from '../types';
import topicsTechnicalTrackImg from '../assets/images/topics_technical_track_1797647505984.jpg';
import { MediaFrame } from './MediaFrame';

interface TopicsViewProps {
  defaultDifficulty: Difficulty;
  onStartTopic: (
    role: string,
    difficulty: Difficulty,
    interviewType?: InterviewType
  ) => void;
}

const TOPICS: {
  category: string;
  items: {
    title: string;
    focus: string;
    interviewType: InterviewType;
  }[];
}[] = [
  {
    category: 'Software Engineering',
    items: [
      {
        title: 'Java Spring Boot Engineer',
        focus: 'REST APIs, Spring Data JPA, transactions, and microservice patterns.',
        interviewType: 'TECHNICAL',
      },
      {
        title: 'Full-Stack React Developer',
        focus: 'React hooks, state architecture, TypeScript, and API integration.',
        interviewType: 'TECHNICAL',
      },
      {
        title: 'Python AI & ML Engineer',
        focus: 'FastAPI services, model evaluation, embeddings, and RAG trade-offs.',
        interviewType: 'TECHNICAL',
      },
      {
        title: 'Backend System Design',
        focus: 'Caching, queues, database sharding, rate limiting, and reliability.',
        interviewType: 'TECHNICAL',
      },
    ],
  },
  {
    category: 'Coding & Core CS',
    items: [
      {
        title: 'Algorithms & Coding Interview',
        focus: 'Data structures, complexity analysis, and clean problem solving.',
        interviewType: 'TECHNICAL',
      },
      {
        title: 'SQL & Relational Database Design',
        focus: 'Indexing, query optimization, normalization, and isolation levels.',
        interviewType: 'TECHNICAL',
      },
    ],
  },
  {
    category: 'Behavioral & HR',
    items: [
      {
        title: 'Behavioral Leadership Interview',
        focus: 'STAR stories on ownership, conflict resolution, and technical impact.',
        interviewType: 'BEHAVIORAL',
      },
      {
        title: 'HR & Culture Fit Interview',
        focus: 'Career goals, collaboration habits, adaptability, and communication.',
        interviewType: 'HR',
      },
      {
        title: 'Full-Loop Mixed Interview',
        focus: 'Combined technical depth, system trade-offs, and behavioral alignment.',
        interviewType: 'MIXED',
      },
    ],
  },
];

export const TopicsView: React.FC<TopicsViewProps> = ({
  defaultDifficulty,
  onStartTopic,
}) => {
  const [difficulty, setDifficulty] = useState<Difficulty>(defaultDifficulty);

  return (
    <div className="mx-auto w-full max-w-[820px] space-y-6 px-6 py-8">
      <MediaFrame
        src={topicsTechnicalTrackImg}
        alt="Clean university software engineering workspace with a wide monitor, mechanical keyboard, and open reference notebook"
        className="h-40 w-full rounded-xl border border-slate-200 dark:border-slate-800 sm:h-48"
        fallbackLabel="Practice Tracks"
        fallbackIcon={<Compass className="h-6 w-6 opacity-70" aria-hidden="true" />}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-5">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-white">
              Practice topics
            </h1>
            <p className="mt-1 text-sm text-slate-200/90">
              Pick a track to launch an adaptive interview tailored to that domain.
            </p>
          </div>
        </div>
      </MediaFrame>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Starting difficulty for new practice rounds
        </p>

        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/70 p-1 dark:border-slate-800 dark:bg-[#0e1420]">
          {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as Difficulty[]).map(
            (lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficulty(lvl)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  difficulty === lvl
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#111827] dark:text-slate-100'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {lvl.charAt(0) + lvl.slice(1).toLowerCase()}
              </button>
            )
          )}
        </div>
      </div>

      <div className="space-y-8">
        {TOPICS.map((group) => (
          <section key={group.category}>
            <h2 className="mb-3 text-xs font-medium text-slate-500 dark:text-slate-400">
              {group.category}
            </h2>
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800/80 dark:border-slate-800/80 dark:bg-[#0e1420]">
              {group.items.map((item) => (
                <div
                  key={item.title}
                  className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {item.focus}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onStartTopic(item.title, difficulty, item.interviewType)
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <span>Practice</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
