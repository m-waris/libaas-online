alter table public.stores
  add column phone text not null default '';

alter table public.stores
  add constraint stores_phone_length check (length(phone) <= 40);
