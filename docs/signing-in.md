# Signing in, and „Cine se joacă?”

For the owner. What is there today, what it does not protect, how to move to the server, and what each further way in needs.

## 1. What is there

**For the children: „Cine se joacă?”** (`/cine/`). Up to six children on one device, each with their own stars, gems, days in a row, favourites, settings and character. A child presses a face; nothing has to be read or typed. What was on the device before belongs to the first child, under the same names as before. Children have no account. What is kept of a child is the face of one of the app's friends and what they did in the games: no name, age or picture.

**For the adults: an account that lives on the device** (`/cont`, behind the multiplication). It opens the page where children are added and taken off. It can be left, and it can be deleted. The trial account („Deschide contul de probă”) opens with one key and has no password.

Playing never needs an account. Signing up, signing out, starting over or deleting the account does not touch what a child has won, unless the adult ticks „Șterge și copiii”.

| Kept on the device (localStorage) | Whose | What |
|---|---|---|
| `poiana.who.v1` | the device | who plays now, and the faces |
| `poiana.account.v1` | the device | the password's salted hash and its number of rounds, the count of wrong tries, a mark for „signed in”. Never the password, and not the address |
| `poiana.gamification.v1`, `.hub.v1`, `.settings.v1`, `.progress.v1`, … | the first child | today's names, unchanged |
| the same names with `@` and a child's mark | each other child | the same, for them |

The whole list, with the owner of each key, is in `apps/web/src/platform/storage/keys.ts`; a test fails when the app writes a key that is not in it.

The password goes through PBKDF2-SHA-256 with a random salt: 600,000 rounds, or as many as an old tablet does in about a second and a half (never fewer than 100,000). After five wrong tries there is a wait of 30 seconds, then twice as long each time, up to 15 minutes.

## 2. What it does not protect

- **It is not a lock on data.** The records must be readable by the games, so anyone who holds the device and knows a browser's developer tools can read or change them. The account keeps the children's records apart; it does not hide them. The app says this where an account is made.
- **Anyone past the multiplication** can delete the account, start over, or take a child off. The multiplication keeps small children out. It does not check anybody's age or identity.
- **The wait after wrong tries** is kept in the same storage, so it slows a person at the keyboard, not somebody who copies the storage and guesses elsewhere. There only the slow calculation helps, which is why the app asks for a password that is not used in other places.
- **It is only here.** Another device, another browser or a private window knows nothing of it. Deleting the browser's data deletes everything, the children's records included. There is no copy, and a lost password cannot be sent or restored: a new account takes the old one's place and the children lose nothing.
- **Sites at one address share one storage.** On a shared address such as `name.github.io`, every other site published under it can read what this one keeps. An address of its own avoids that.

## 3. Moving to the server

The screens talk to one interface (`apps/web/src/platform/account/types.ts`). Two back ends answer it: `device.ts` (static site) and `server.ts` (the API in `apps/api`). The build chooses, with one setting:

- `VITE_PLATFORM=off`: the static site, with the account on the device;
- `VITE_PLATFORM=on`: the API's accounts, with e-mail confirmation, password reset, authenticator codes and sessions the server can end.

How to run the server is in `docs/runbook.md`. To know before the change:

- An account made on a device **does not move** to the server: its password is not known and its address was not kept. The adult makes a new one. The children's records on the device stay where they are.
- The server's own children and classes stay as they are today. The faces of a device keep working beside them, and are added and taken off at `/cont/jucatori`. Uploading a device's children to an account is not built; it needs the decisions in section 5 first.

## 4. The ways in

All of them are described in `apps/web/src/platform/account/ways.ts`. A key is shown only when the back end in use says that the way works. The static site shows the password only, because the others need a server.

| Way | State | What the owner obtains | Where it is kept |
|---|---|---|---|
| E-mail and password | works, both builds | nothing | the server's database (hash), or the device (hash) |
| Link by e-mail | works, server only | the e-mail sending already in the server's settings | the server's settings |
| Google | the server has the call; the key shows once it is set up | a Google Cloud project with an OAuth client for a web application, its consent screen, and the return address registered there | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` in the server's settings |
| Apple | described and walked in tests; the server part is to be written | membership of the Apple Developer Program, a Services ID with the domain and return address, a signing key. The secret made from it expires and must be renewed. Apple may give a relay address instead of the real one, and gives the name only the first time | the server's settings |
| Phone | described and walked in tests; the server part is to be written | a provider of text messages, its contract and sender name, a budget and limits per number and per day (text messages cost money and attract abuse) | the server's settings |

Rules for all of them:

- **Secrets live in the server's settings, never in the repository, never in the web app**, and never in a message or a document. If one is ever seen elsewhere, replace it at the provider.
- The browser never holds a provider's token: the page goes to the provider, comes back to `/cont/inapoi`, and the server makes the exchange.
- An address alone should not open an account made another way: the person proves the old account once, with its password. The screens and the calls have this step (`link`), for Apple and for the phone. **Google is different in the server today**: it trusts Google to have confirmed the address and joins the two by itself (`accountLinking` in `apps/api/src/auth/auth.ts`). Decide with the security review whether that stays before Google is switched on.
- Google and Apple have rules for how their keys look. Until those are read, the app draws plain signs and shows nothing to visitors.
- The names of the providers' products and their conditions change; check them on the providers' own pages when the time comes.

To add one: write its part in the API, let `server.ts` answer `begin`, `back` or `code` for it, add it to `ways()`. The screens exist already.

## 5. Questions for specialists

This note makes no legal claim. Before the server's accounts, or any further way in, are offered to the public, these need an answer from qualified people:

1. Children's data and consent: what may be kept about a child on a server, whose consent is needed, how it is asked for and proven, from which age, in each country where the app is offered.
2. Whether the multiplication is enough before an adult's account, or a stronger check is required.
3. What the two documents (terms, information about personal data) must say about storage on the device and, later, on the server; how long things are kept; how someone asks for a copy or for deletion.
4. Google's and Apple's conditions for apps used by children, for their keys, and, if the app reaches a store, whether offering one way obliges offering another.
5. Phone numbers: the plan left them out on purpose. Whether they are needed at all, on what ground, where the provider keeps them, and what happens when a number changes hands.
6. Security: an independent review of the API's sign-in before it is public.

For the organisation's own rules and procedures see <https://wppcorp.sharepoint.com/sites/DataTechnologySolutions>.
