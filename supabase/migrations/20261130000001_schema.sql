-- Bakudex core schema: enums + tables.
-- Every table carries user_id (defaulting to the logged-in user) and created_at.
-- RLS policies live in a separate migration.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.bakugan_type as enum ('bakugan', 'battle_gear', 'trap');

create type public.attribute as enum ('pyrus', 'aquos', 'subterra', 'haos', 'darkus', 'ventus');

-- Two separate status enums on purpose: they have different value sets,
-- so a shared enum would allow nonsense like a Bakugan with status 'to_collect'.
create type public.bakugan_status as enum ('active', 'not_released', 'curiosity');

create type public.variant_status as enum ('to_collect', 'not_released', 'curiosity');

create type public.finish as enum ('standard', 'translucent');

-- ---------------------------------------------------------------------------
-- series
-- ---------------------------------------------------------------------------
create table public.series (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name          text not null check (length(trim(name)) > 0),
  sort_order    int  not null default 0,
  episode_count int  not null check (episode_count >= 0),
  image_path    text,
  created_at    timestamptz not null default now(),
  unique (user_id, name)
);

-- ---------------------------------------------------------------------------
-- episodes (created automatically by trigger, see next migration)
-- ---------------------------------------------------------------------------
create table public.episodes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  series_id  uuid not null references public.series (id) on delete cascade,
  number     int  not null check (number >= 1),
  title      text,
  watched    boolean not null default false,
  created_at timestamptz not null default now(),
  unique (series_id, number)
);

-- ---------------------------------------------------------------------------
-- bakugans (also Battle Gear and Traps, distinguished by type)
-- ---------------------------------------------------------------------------
create table public.bakugans (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (length(trim(name)) > 0),
  type       public.bakugan_type   not null default 'bakugan',
  status     public.bakugan_status not null default 'active',
  image_path text,
  notes      text,
  created_at timestamptz not null default now()
);

-- Case-insensitive uniqueness: "Mantris" and "mantris" are the same Bakugan.
create unique index bakugans_user_name_ci_key on public.bakugans (user_id, lower(name));

-- ---------------------------------------------------------------------------
-- variants (Bakugan + attribute)
-- ---------------------------------------------------------------------------
create table public.variants (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Deleting a Bakugan deletes its variants (and through them, appearances),
  -- but is blocked by owned_items.variant_id ON DELETE RESTRICT if anything is owned.
  bakugan_id  uuid not null references public.bakugans (id) on delete cascade,
  attribute   public.attribute      not null,
  status      public.variant_status not null default 'to_collect',
  image_path  text,
  is_favorite boolean not null default false,
  notes       text,
  created_at  timestamptz not null default now(),
  unique (bakugan_id, attribute)
);

-- ---------------------------------------------------------------------------
-- appearances (variant seen in an episode)
-- ---------------------------------------------------------------------------
create table public.appearances (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  episode_id uuid not null references public.episodes (id) on delete cascade,
  variant_id uuid not null references public.variants (id) on delete cascade,
  note       text,
  created_at timestamptz not null default now(),
  unique (episode_id, variant_id)
);

create index appearances_variant_id_idx on public.appearances (variant_id);

-- ---------------------------------------------------------------------------
-- owned_items (physical copies I own)
-- ---------------------------------------------------------------------------
create table public.owned_items (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- RESTRICT protects the collection: a variant (or its Bakugan) cannot be
  -- deleted while I own a copy of it. Delete the owned items first.
  variant_id uuid not null references public.variants (id) on delete restrict,
  g_power    int check (g_power is null or g_power >= 0),
  finish     public.finish not null default 'standard',
  price      numeric(10, 2) check (price is null or price >= 0),
  notes      text,
  image_path text,
  created_at timestamptz not null default now()
);

create index owned_items_variant_id_idx on public.owned_items (variant_id);
