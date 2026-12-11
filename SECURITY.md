# Security policy

Poiana is an educational product for children aged 3–10. Children have no accounts; adults' accounts, classes and
progress are kept on servers in the EU. We welcome reports of security weaknesses.

## How to report

Use the contact published in `/.well-known/security.txt` on the app and on the public site. That file is generated
at build time from `SECURITY_CONTACT` (`tools/security-txt.mjs`). **The contact has not been set yet**; it is a
blocking item of `docs/launch-checklist.md`. Until it is, report privately to the repository's owners, never in a
public issue.

Please include what you found, how to reproduce it, and what an attacker could do with it. Do not include real
personal data in a report.

## What we ask

- Test only with accounts you created, and never access, change or delete another person's data.
- Do not test denial of service, spam, social engineering or physical attacks.
- Do not test on children's devices or in a classroom.
- Give us reasonable time to fix a weakness before you publish it.

## What we do

We acknowledge a report, assess it, fix it with priority by severity, and tell the reporter when it is fixed. The
response times are the product owner's decision and are not set yet (launch checklist). A finding of high severity
blocks a release until it is fixed (doc 13 Phase 20 §5.7).

## Scope

The web app, its API (`/api/*`), the public site and this repository. Third-party services the product uses are in
scope only for how the product uses them.

This policy is a draft for the product owner and the specialists. It is not a legal commitment.
