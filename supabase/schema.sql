-- AI Adaptive Interview Simulator - Supabase PostgreSQL Schema
-- Safe to run on both fresh projects and existing Spring Boot JPA tables.

create table if not exists public.interview_sessions (
  session_id bigint primary key,
  candidate_name text not null,
  role text not null,
  difficulty text not null check (difficulty in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
  resume_summary text,
  current_question_index integer not null default 0,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.interview_sessions
  add column if not exists resume_summary text,
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.interview_questions (
  id bigint generated always as identity primary key,
  session_id bigint not null references public.interview_sessions(session_id) on delete cascade,
  question_number integer not null,
  role text not null,
  difficulty text not null check (difficulty in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
  question text not null,
  unique (session_id, question_number)
);

create table if not exists public.interview_answers (
  id bigint generated always as identity primary key,
  session_id bigint not null references public.interview_sessions(session_id) on delete cascade,
  question_number integer not null,
  answer text not null,
  score integer,
  relevance integer,
  technical_accuracy integer,
  strengths jsonb not null default '[]'::jsonb,
  improvements jsonb not null default '[]'::jsonb,
  feedback text,
  suggested_difficulty text,
  next_difficulty text,
  completed boolean not null default false,
  completion_reason text,
  highlighted_keywords jsonb not null default '[]'::jsonb,
  missing_concepts jsonb not null default '[]'::jsonb,
  ideal_answer_outline text,
  created_at timestamptz not null default now(),
  unique (session_id, question_number)
);

alter table public.interview_answers
  add column if not exists score integer,
  add column if not exists relevance integer,
  add column if not exists technical_accuracy integer,
  add column if not exists strengths jsonb not null default '[]'::jsonb,
  add column if not exists improvements jsonb not null default '[]'::jsonb,
  add column if not exists feedback text,
  add column if not exists suggested_difficulty text,
  add column if not exists next_difficulty text,
  add column if not exists completed boolean not null default false,
  add column if not exists completion_reason text,
  add column if not exists highlighted_keywords jsonb not null default '[]'::jsonb,
  add column if not exists missing_concepts jsonb not null default '[]'::jsonb,
  add column if not exists ideal_answer_outline text,
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.interview_visual_analyses (
  id bigint generated always as identity primary key,
  session_id bigint not null references public.interview_sessions(session_id) on delete cascade,
  timestamp timestamptz not null default now(),
  frame_width integer not null,
  frame_height integer not null,
  pose_analysis jsonb not null,
  face_analysis jsonb not null,
  limitations jsonb not null default '[]'::jsonb
);

create index if not exists idx_interview_questions_session
  on public.interview_questions(session_id, question_number);

create index if not exists idx_interview_answers_session
  on public.interview_answers(session_id, question_number);

create index if not exists idx_interview_visual_session
  on public.interview_visual_analyses(session_id, timestamp);

alter table public.interview_sessions enable row level security;
alter table public.interview_questions enable row level security;
alter table public.interview_answers enable row level security;
alter table public.interview_visual_analyses enable row level security;
