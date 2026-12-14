create table users(id serial primary key, login text unique not null, hash text not null, role text not null check(role in ('admin','operator')));
create table sessions(token text primary key, owner int references users not null, expires timestamptz not null);
create index on sessions(expires);
create table products(
id serial primary key, code text not null unique check(code=upper(code) and length(trim(code))>0),
name text not null, description text, category text not null, maker text, machines text, gauge text, location text, photo text,
price numeric(12,2) not null check(price>=0), minimum int not null check(minimum>=0),
stock int not null default 0 check(stock>=0), active boolean not null default true);
create index on products(category);
create table requests(id serial primary key, product int references products not null, quantity int not null check(quantity>0),
requester text not null, owner int references users not null, created timestamptz not null default now(),
status text not null default 'pendente' check(status in ('pendente','atendida','cancelada')),
resolved_by int references users, resolved_at timestamptz);
create index on requests(product,status);
create table movements(id serial primary key, product int references products not null, delta int not null check(delta<>0),
reason text not null, owner int references users not null, created timestamptz not null default now(), request int unique references requests);
create index on movements(product,created);
create index on movements(created);
create function immutable_history() returns trigger language plpgsql as $$
begin raise exception 'Histórico permanente'; end $$;
create trigger protect_history before update or delete or truncate on movements for each statement execute function immutable_history();
