# Incident procedure

For any event that harms the service or may expose personal data. Doc 21 §6 (the incident procedure) was not
received. This is a proposal for the product owner. Legal duties, such as notifying an authority or the people
affected, are for the specialists to set, and are **not** decided here.

## 1. Declare

Anyone who sees a problem declares an incident in the team's channel **(to be chosen)**. A declaration has one line
on what is wrong, since when, and who is the incident lead. When in doubt, declare: closing a false alarm costs
nothing.

| Severity | Examples |
|---|---|
| 1 | personal data exposed or likely exposed; accounts taken over; the app unusable for everyone |
| 2 | sign-in or sync failing for many; payments mis-recorded; a school's class lost |
| 3 | one feature broken; slow responses within the service levels |

## 2. Contain

- **Stop the harm first:**
  - turn `maintenance` on (anonymous play goes on);
  - turn the affected switch off;
  - end a user's sessions from `/admin/utilizatori`;
  - rotate a secret in the secret store **(provider)** and restart.
- **Keep the evidence:** do not delete logs or rows. Note every action and its time in the incident's notes.
- **Personal data:** tell the product owner at once. They involve the specialists, who decide whether and whom to
  notify, and by when.

## 3. Communicate

Update the status page **(provider)** for severities 1 and 2. Say what is affected and when the next update is due.
Never name a person or a school.

## 4. Recover

Fix forward, or roll back (`docs/runbook.md` §4). Restore from a backup only with the product owner's agreement, and
never to bring back a deleted account.

## 5. Review

Within five working days, write a blameless review: the timeline, the cause, what worked, what did not, and the
actions with their owners. Add a test that would have caught the cause. Keep the review in the team's records, not in
this repository if it holds personal data.
