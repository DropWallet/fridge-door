-- Fridge Door: boards, board_members, cards + RLS
-- Run this in Supabase Dashboard → SQL Editor after creating a project.
-- 1. Enable Anonymous Auth: Authentication → Providers → Anonymous Sign-Ins → Enable
-- 2. Run this script
-- 3. Enable Realtime on `cards`: Database → Replication → cards → Enable
-- 4. (Optional) Create storage bucket `card-images` (public) for image cards

-- Boards (one per invite code)
create table if not exists public.boards (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

-- Board members (user can be in many boards)
create table if not exists public.board_members (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (board_id, user_id)
);

-- Cards (pins on a board)
create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  type text not null check (type in ('text', 'link', 'image')),
  content jsonb not null default '{}',
  x_pos integer not null default 0,
  y_pos integer not null default 0,
  width integer,
  height integer,
  z_index integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Updated_at trigger for cards
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger cards_updated_at
  before update on public.cards
  for each row execute function public.set_updated_at();

-- Generate a random invite code (e.g. ABC-12)
create or replace function public.generate_invite_code()
returns text as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text := '';
  i int;
begin
  for i in 1..3 loop
    code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  end loop;
  code := code || '-';
  for i in 1..2 loop
    code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  end loop;
  return code;
end;
$$ language plpgsql;

-- RPC: Create a board (adds current user as member, returns board with invite_code)
create or replace function public.create_board(p_name text)
returns public.boards
language plpgsql
security definer
set search_path = public
as $$
declare
  new_board public.boards;
  code text;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  code := public.generate_invite_code();
  while exists (select 1 from public.boards where invite_code = code) loop
    code := public.generate_invite_code();
  end loop;
  insert into public.boards (name, invite_code)
  values (p_name, code)
  returning * into new_board;
  insert into public.board_members (board_id, user_id)
  values (new_board.id, auth.uid());
  return new_board;
end;
$$;

-- RPC: Join a board by invite code (returns board_id on success)
create or replace function public.join_board(p_invite_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_board_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  select id into v_board_id from public.boards where invite_code = trim(upper(p_invite_code));
  if v_board_id is null then
    raise exception 'Invalid invite code';
  end if;
  insert into public.board_members (board_id, user_id)
  values (v_board_id, auth.uid())
  on conflict (board_id, user_id) do nothing;
  return v_board_id;
end;
$$;

-- RLS: boards
alter table public.boards enable row level security;

create policy "Users can view boards they are members of"
  on public.boards for select
  using (
    exists (select 1 from public.board_members bm where bm.board_id = boards.id and bm.user_id = auth.uid())
  );

create policy "Authenticated users can create boards (via RPC in practice)"
  on public.boards for insert
  with check (auth.uid() is not null);

create policy "Members can update their boards"
  on public.boards for update
  using (
    exists (select 1 from public.board_members bm where bm.board_id = boards.id and bm.user_id = auth.uid())
  );

create policy "Members can delete their boards"
  on public.boards for delete
  using (
    exists (select 1 from public.board_members bm where bm.board_id = boards.id and bm.user_id = auth.uid())
  );

-- RLS: board_members
alter table public.board_members enable row level security;

create policy "Users can view their own memberships"
  on public.board_members for select
  using (user_id = auth.uid());

-- Allow insert when adding yourself (join_board RPC or client after valid code lookup)
create policy "Users can add themselves to a board"
  on public.board_members for insert
  with check (user_id = auth.uid());

create policy "Users can leave a board"
  on public.board_members for delete
  using (user_id = auth.uid());

-- Allow service role / definer to insert (join_board runs as definer)
-- No policy needed for insert from client; join_board does the insert.

-- RLS: cards
alter table public.cards enable row level security;

create policy "Members can view cards on their boards"
  on public.cards for select
  using (
    exists (select 1 from public.board_members bm where bm.board_id = cards.board_id and bm.user_id = auth.uid())
  );

create policy "Members can insert cards"
  on public.cards for insert
  with check (
    auth.uid() is not null
    and exists (select 1 from public.board_members bm where bm.board_id = cards.board_id and bm.user_id = auth.uid())
  );

create policy "Members can update cards"
  on public.cards for update
  using (
    exists (select 1 from public.board_members bm where bm.board_id = cards.board_id and bm.user_id = auth.uid())
  );

create policy "Members can delete cards"
  on public.cards for delete
  using (
    exists (select 1 from public.board_members bm where bm.board_id = cards.board_id and bm.user_id = auth.uid())
  );

-- Grant execute to authenticated (anonymous users get auth.uid())
grant execute on function public.create_board(text) to authenticated;
grant execute on function public.join_board(text) to authenticated;
