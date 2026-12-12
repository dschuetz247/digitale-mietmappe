#!/usr/bin/env bash
# Stages the per-IP rate limit on requesting sign-in codes in the
# linked Vercel project's firewall. Needs the Vercel CLI, logged in and
# linked to the project (`vercel link`). Run it once per project.
#
# Why: the store already limits codes per address (one per 60 s), but
# that does nothing against one client sending a single code to each of
# many different addresses -- flooding strangers' inboxes and wearing
# down the sending domain's reputation, which design.md D7 treats as a
# hard dependency. This caps each client IP at 5 code requests per
# 10 minutes, across all addresses.
#
# Why the firewall and not the app: Vercel counts at its edge, so an
# over-limit request is refused before the function runs or an email is
# sent, and the backend's own store stays at exactly what the spec
# allows (platform-storage/spec.md, reminders/spec.md). The counter is
# Vercel's, keyed by IP, and lasts only as long as its window.
#
# Over the limit, Vercel answers 429 itself. The response doesn't depend
# on the address, so it reveals nothing about which addresses are known;
# src/app/sign-in/page.tsx shows its own message for it.
#
# 600 s is the longest window Hobby and Pro allow. Hobby projects get one
# rate-limit rule in total, and this uses it.
#
# This only stages the rule. Review what `vercel firewall diff` prints,
# then apply it to production with `vercel firewall publish`.

set -euo pipefail

vercel firewall rules add "Sign-in code requests per IP" \
  --description "5 sign-in code requests per IP per 10 minutes (scripts/vercel-firewall-sign-in-rate-limit.sh)" \
  --condition '{"type":"path","op":"eq","value":"/api/sign-in"}' \
  --condition '{"type":"method","op":"eq","value":"POST"}' \
  --action rate_limit \
  --rate-limit-window 600 \
  --rate-limit-requests 5 \
  --rate-limit-keys ip \
  --rate-limit-action rate_limit \
  --yes

vercel firewall diff
echo
echo "Staged, not live. If the diff above is right: vercel firewall publish"
