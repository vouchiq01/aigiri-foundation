-- Gifts can mark a birthday or another special day, in someone's name.
alter table donations add column occasion text not null default '';
alter table donations add column honouree text not null default '';
create index donations_confirmed_idx on donations (confirmed_at desc) where status = 'confirmed';
