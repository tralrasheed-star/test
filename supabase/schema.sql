-- Enable required extensions
create extension if not exists "pgcrypto";

-- Profiles table mirrors Supabase Auth users
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique,
  display_name text,
  bio text,
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create or replace function public.handle_profile_updated()
returns trigger as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$ language plpgsql;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
before update on public.profiles
for each row
execute function public.handle_profile_updated();

-- Reels metadata table
create table if not exists public.reels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  mux_upload_id text,
  mux_asset_id text,
  playback_id text,
  hls_url text,
  poster text,
  duration numeric,
  published boolean not null default false,
  status text not null default 'draft',
  error_message text,
  created_at timestamptz not null default timezone('utc', now())
);

-- Likes for reels
create table if not exists public.likes (
  id bigserial primary key,
  reel_id uuid not null references public.reels on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  constraint likes_unique unique (reel_id, user_id)
);

alter table public.profiles enable row level security;
alter table public.reels enable row level security;
alter table public.likes enable row level security;

-- Profiles policies
create policy "Public profiles are viewable" on public.profiles
for select
using (true);

create policy "Users can insert their profile" on public.profiles
for insert
with check (auth.uid() = id);

create policy "Users can update own profile" on public.profiles
for update
using (auth.uid() = id);

-- Reels policies
create policy "Published reels readable" on public.reels
for select
using (published or auth.uid() = user_id);

create policy "Users can insert their reels" on public.reels
for insert
with check (auth.uid() = user_id);

create policy "Users can update own reels" on public.reels
for update
using (auth.uid() = user_id);

-- Likes policies
create policy "Likes are viewable" on public.likes
for select
using (true);

create policy "Users can like reels" on public.likes
for insert
with check (auth.uid() = user_id);

create policy "Users can remove their likes" on public.likes
for delete
using (auth.uid() = user_id);
