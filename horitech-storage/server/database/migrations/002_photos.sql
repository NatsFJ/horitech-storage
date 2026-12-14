create table product_photos (
  product integer primary key references products,
  version uuid not null default gen_random_uuid(),
  image bytea not null check (octet_length(image) between 1 and 1500000)
);
