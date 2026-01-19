-- Supabase schema for Stash app
-- Run this in your Supabase SQL editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Users table
create table if not exists public.users (
  id uuid primary key default uuid_generate_v4(),
  phone text unique not null,
  name text not null,
  address text not null,
  lat double precision not null,
  lng double precision not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Items table
create table if not exists public.items (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade not null,
  name text not null,
  details text,
  available boolean default true not null,
  borrowed_by_user_id uuid references public.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Messages table
create table if not exists public.messages (
  id uuid primary key default uuid_generate_v4(),
  item_id uuid references public.items(id) on delete cascade not null,
  from_user_id uuid references public.users(id) on delete cascade not null,
  to_user_id uuid references public.users(id) on delete cascade not null,
  text text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Indexes for better query performance
create index if not exists items_user_id_idx on public.items(user_id);
create index if not exists items_name_idx on public.items(name);
create index if not exists items_available_idx on public.items(available);
create index if not exists messages_item_id_idx on public.messages(item_id);
create index if not exists messages_from_user_id_idx on public.messages(from_user_id);
create index if not exists messages_to_user_id_idx on public.messages(to_user_id);

-- Row Level Security (RLS)
alter table public.users enable row level security;
alter table public.items enable row level security;
alter table public.messages enable row level security;

-- Policies for users table
create policy "Users are viewable by everyone" on public.users
  for select using (true);

create policy "Users can insert their own profile" on public.users
  for insert with check (true);

create policy "Users can update their own profile" on public.users
  for update using (auth.uid()::text = id::text);

-- Policies for items table
create policy "Items are viewable by everyone" on public.items
  for select using (true);

create policy "Authenticated users can insert items" on public.items
  for insert with check (true);

create policy "Users can update their own items" on public.items
  for update using (auth.uid()::text = user_id::text);

create policy "Users can delete their own items" on public.items
  for delete using (auth.uid()::text = user_id::text);

-- Policies for messages table
create policy "Users can view messages they sent or received" on public.messages
  for select using (
    auth.uid()::text = from_user_id::text or
    auth.uid()::text = to_user_id::text
  );

create policy "Authenticated users can insert messages" on public.messages
  for insert with check (true);

-- Enable realtime for messages
alter publication supabase_realtime add table public.messages;
