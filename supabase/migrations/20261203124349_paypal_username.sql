-- =============================================================================
-- "Pay with PayPal": each person can add their PayPal.me username, so whoever owes them
-- money opens PayPal with the amount already filled in.
--
-- Only the username is stored (never an email, phone or bank account). Trip mates can
-- read it through the existing profiles policy ("read own and trip mates"); only the
-- owner of the profile can change it (existing "update own" policy + column grant).
-- =============================================================================

alter table public.profiles
  add column paypal_username text
    constraint profiles_paypal_username_format
    check (paypal_username is null or paypal_username ~ '^[A-Za-z0-9]{1,20}$');

comment on column public.profiles.paypal_username is
  'PayPal.me username (letters and digits, up to 20), shown to trip mates to pay back.';

grant update (paypal_username) on public.profiles to authenticated;
