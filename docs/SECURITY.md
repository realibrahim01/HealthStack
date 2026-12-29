# Security and privacy

This is a self-review by the developer, backed by automated tests. It is not an independent audit or penetration test. Get one before storing real people's health data at scale.

## In place

| Area | Measure |
| --- | --- |
| Passwords | scrypt (64 MB), 10 characters minimum, same work done for unknown emails |
| Sessions | Random 256-bit tokens, stored only as hashes. HttpOnly, SameSite cookie on web; device keychain on phones |
| Cross-site requests | Cookie writes need a custom header that other sites cannot send |
| Reset codes | Single use, 30 minutes, stored as hashes, sign out all devices |
| Access control | Every query is scoped to the signed-in user, tested between two accounts |
| Input | Strict schemas reject unknown fields; parameterised SQL; 200 KB body limit |
| Abuse | Limits on sign-in, sign-up, reset, chat and meal parsing |
| Browser | Content Security Policy, no framing, HSTS in production |
| Logs | Errors log the route, never the request body |

## AI provider

Off until the user turns it on. It then receives the user's messages, meal descriptions, age, body measurements, targets, diet and recent totals, but never name, email or birth date. Messages that match crisis, emergency or eating-disorder patterns get a fixed reply and are not sent. That matching is simple keyword matching and will miss some phrasings.

## Known gaps

- Email addresses are not verified, so someone can register an address they do not own.
- Sign-up reveals whether an email already has an account.
- Ten wrong passwords lock sign-in for that email for 15 minutes, which an attacker could trigger on purpose.
- No two-factor sign-in.
- On 29 December 2026 `npm audit` found nothing in the server, and 19 issues (9 high, none critical) in the app's Expo SDK 54 tree. Nearly all are build tools that never ship. The exception is `decode-uri-component`, used by the router: a malformed link could slow down the tab of the person who opens it. Fixing the rest needs a major Expo SDK upgrade.
- Compliance (GDPR, India's DPDP Act, app-store health rules) needs legal review.
