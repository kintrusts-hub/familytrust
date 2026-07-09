-- Restores the NOT NULL constraint 0001_init.sql originally declared for
-- orders.user_id — the live schema had drifted to nullable (applied via an
-- earlier MCP session, not this migration history). The app itself never
-- creates an order without a user (api/stripe/checkout always sets it from
-- the authenticated session), so this closes a latent gap rather than
-- changing any real behavior. Run only after removing any existing null rows
-- (see chat: one leftover diagnostic test order had user_id: null and was
-- deleted first) — this statement fails if a null still exists.
alter table orders alter column user_id set not null;
