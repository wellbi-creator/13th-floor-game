-- 13th Floor initial schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_language text not null default 'ru' check (preferred_language in ('ru','en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.floors (
  id smallint primary key check (id between 1 and 13),
  slug text unique not null,
  sort_order smallint unique not null,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.floor_translations (
  floor_id smallint not null references public.floors(id) on delete cascade,
  language text not null check (language in ('ru','en')),
  title text not null,
  summary text not null default '',
  primary key (floor_id, language)
);

create table if not exists public.quests (
  id uuid primary key default gen_random_uuid(),
  floor_id smallint not null references public.floors(id) on delete cascade,
  slug text not null,
  sort_order smallint not null,
  is_required boolean not null default true,
  unique (floor_id, slug),
  unique (floor_id, sort_order)
);

create table if not exists public.quest_translations (
  quest_id uuid not null references public.quests(id) on delete cascade,
  language text not null check (language in ('ru','en')),
  title text not null,
  description text not null default '',
  primary key (quest_id, language)
);

create table if not exists public.story_choices (
  id uuid primary key default gen_random_uuid(),
  floor_id smallint not null references public.floors(id) on delete cascade,
  slug text not null,
  next_node_slug text,
  unique (floor_id, slug)
);

create table if not exists public.player_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_floor smallint not null default 1 references public.floors(id),
  completed_floors smallint[] not null default '{}',
  inventory jsonb not null default '[]'::jsonb,
  story_state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.player_quest_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  quest_id uuid not null references public.quests(id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started','in_progress','completed')),
  completed_at timestamptz,
  primary key (user_id, quest_id)
);

create table if not exists public.player_choices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  choice_id uuid not null references public.story_choices(id) on delete cascade,
  selected_at timestamptz not null default now(),
  unique (user_id, choice_id)
);

alter table public.profiles enable row level security;
alter table public.player_progress enable row level security;
alter table public.player_quest_progress enable row level security;
alter table public.player_choices enable row level security;
alter table public.floors enable row level security;
alter table public.floor_translations enable row level security;
alter table public.quests enable row level security;
alter table public.quest_translations enable row level security;
alter table public.story_choices enable row level security;

create policy "Profiles readable by owner" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "Profiles insertable by owner" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Profiles updateable by owner" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create policy "Progress readable by owner" on public.player_progress for select to authenticated using (auth.uid() = user_id);
create policy "Progress insertable by owner" on public.player_progress for insert to authenticated with check (auth.uid() = user_id);
create policy "Progress updateable by owner" on public.player_progress for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Quest progress readable by owner" on public.player_quest_progress for select to authenticated using (auth.uid() = user_id);
create policy "Quest progress insertable by owner" on public.player_quest_progress for insert to authenticated with check (auth.uid() = user_id);
create policy "Quest progress updateable by owner" on public.player_quest_progress for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Choices readable by owner" on public.player_choices for select to authenticated using (auth.uid() = user_id);
create policy "Choices insertable by owner" on public.player_choices for insert to authenticated with check (auth.uid() = user_id);

-- Published story content is readable by signed-in users; writes remain server/admin-only.
create policy "Published floors readable" on public.floors for select to authenticated using (is_published = true);
create policy "Floor translations readable" on public.floor_translations for select to authenticated using (
  exists (select 1 from public.floors f where f.id = floor_id and f.is_published = true)
);
create policy "Published quests readable" on public.quests for select to authenticated using (
  exists (select 1 from public.floors f where f.id = floor_id and f.is_published = true)
);
create policy "Quest translations readable" on public.quest_translations for select to authenticated using (
  exists (select 1 from public.quests q join public.floors f on f.id=q.floor_id where q.id=quest_id and f.is_published = true)
);
create policy "Published choices readable" on public.story_choices for select to authenticated using (
  exists (select 1 from public.floors f where f.id = floor_id and f.is_published = true)
);

insert into public.floors (id, slug, sort_order, is_published)
values (1,'check-in',1,true)
on conflict (id) do nothing;

insert into public.floor_translations (floor_id, language, title, summary) values
(1,'ru','Регистрация','Вы приходите в себя у стойки регистрации.'),
(1,'en','Check-in','You wake up at the reception desk.')
on conflict (floor_id, language) do nothing;

-- Quest completion and floor unlocking must be moved to a trusted server-side RPC/Edge Function
-- before production. Never trust a client-side "completed" flag for important progression.
