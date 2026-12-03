create table if not exists sign_requests (
  token text primary key,
  doc_id text not null,
  signer_email text not null,
  signer_name text not null,
  role_label text not null,
  owner_email text not null,
  title text not null,
  body text not null,
  signed_name text,
  signed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists sign_requests_doc_idx on sign_requests (doc_id);
