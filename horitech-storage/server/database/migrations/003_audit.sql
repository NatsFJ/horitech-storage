-- Preserve identifiers as they appeared at the time of the stock event.
alter table movements add column product_code text, add column product_name text;

create table login_attempts (
  account text primary key,
  attempts integer not null,
  expires timestamptz not null
);
create index on login_attempts(expires);
