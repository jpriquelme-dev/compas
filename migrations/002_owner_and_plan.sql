alter table sign_requests add column if not exists owner_sub text not null default '';

create table if not exists subscriptions (
  viewer_sub text primary key,
  plan text not null,
  provider text not null,
  updated_at timestamptz not null default now()
);
