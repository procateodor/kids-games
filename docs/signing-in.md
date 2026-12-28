# Signing in, and „Cine se joacă?”

For the owner. What is there today, what it does not protect, how to move to the server, and what each further way in needs.

## 1. What is there

**For the children: „Cine se joacă?”** (`/cine/`). Up to six children on one device, each with their own stars, gems, days in a row, favourites, settings and character. A child presses a face: their own character's, or a friend's until they make one. Nothing has to be read or typed. What was on the device before belongs to the first child, under the same names as before. Children have no account. What is kept of a child is a face, a character put together from the app's own parts, with a name put together from its lists, and what they did in the games: nothing typed, no age, no picture.

**A new child needs no account.** The last place on the page is „Copil nou”, a plus, also while one child plays here. It opens a step (`/cine/nou/`): a friend's face that is still free, then one key, „Hai la joacă!”, and the new child plays, from nothing, on the first-day page. Nothing is typed, asked or sent. Only that key adds a child; the plus, a face or the way back do not. What was won before stays with the child who won it. Where a child was added and nobody has played as them yet, the step leads there first, so a small child who presses everything does not fill the list; „Alt copil nou” still adds one more. With six the plus goes away, and in class mode it is not there. The page is reached from „Eu”, the settings, the card „Mai mulți copii pe acest dispozitiv” on the first page and, from two children on, every page of the games. The step is `apps/web/src/screens/Family/New.tsx`.

**For the adults: „Pentru adulți”** (`/cont`, behind the multiplication). Children are added there too, given another face and taken off, with everything they have, after a question. None of it needs an account.

**An account that lives on the device** can be made on the same page. With it, the page of the children opens with the adult's password; it does nothing else. The children who are there come along, and leaving the account loses none of them. It can be left, and it can be deleted. The trial account („Deschide contul de probă”) opens with one key and has no password.

Playing never needs an account. Signing up, signing out, starting over or deleting the account does not touch what a child has won, unless the adult ticks „Șterge și copiii”; then the title, the text and the key all say that the children go too.

**Deleting what a child has won: „Șterge progresul”** (`/cont/progres`, behind the same multiplication, no account needed). Each child is there by face and name.

- *Progress only*: levels, stars, gems and the games' saves go; the character with its clothes, the favourites and the settings stay.
- *With the box ticked*: everything that child has goes, the character too, and the child begins as on a new device.

The other children lose nothing either way. The key in the settings leads here; where several children play the settings do not show it at all, so that one child cannot delete another's things. The progress of a class on the server is still deleted from the class's own page.

**Whose turn it is.** Where several children play, the games open on „Cine se joacă?” when nobody has been here for half an hour: the first time each day, and after a longer break. The one who played last is marked, one press is enough, and the page that was asked for comes next (`/cine/?spre=…`). It never interrupts a run: a level that was paused goes on and counts for the child who began it. On a card before or after a run the question comes as the tablet wakes, or at the first press. When another child is chosen in another tab, the next page opened in this one is that child's. It is not there with one child or in class mode, and in class mode „În doi” offers only the friends, not the family's children. The rule and the reason for the half hour are in `apps/web/src/platform/storage/turn.ts`.

The language belongs to the device, not to a child: it stays when the face changes.

**If an earlier version of the site is served again.** It knows one child only, the first, under the plain names. The others wait untouched until the newer version is back. If the first child had been taken off or had begun again, the earlier version starts empty; what is played there becomes a child of its own when the newer version returns, and nothing of it is deleted.

The adults' pages close behind the adult: when the page is hidden (unless a form is being filled in, since the password may be in another app) and after about five minutes with nobody at it.

| Kept on the device (localStorage) | Whose | What |
|---|---|---|
| `poiana.who.v1` | the device | who plays now, the faces, the marks of children taken off, so that nothing of theirs comes back, and, where several children play, when somebody was last here |
| `poiana.account.v1` | the device | the password's salted hash and its number of rounds, the count of wrong tries, a mark for „signed in”. Never the password, and not the address |
| `poiana.gamification.v1`, `.hub.v1`, `.settings.v1`, `.progress.v1`, … | the first child | today's names, unchanged |
| the same names with `@` and a child's mark | each other child | the same, for them |

The whole list, with the owner of each key, is in `apps/web/src/platform/storage/keys.ts`; a test fails when the app writes a key that is not in it.

The password goes through PBKDF2-SHA-256 with a random salt: 600,000 rounds, or as many as an old tablet does in about a second and a half (never fewer than 100,000). After five wrong tries there is a wait of 30 seconds, then twice as long each time, up to 15 minutes.

## 2. What it does not protect

- **It is not a lock on data.** The records must be readable by the games, so anyone who holds the device and knows a browser's developer tools can read or change them. The children's records are kept apart, with or without an account, but not hidden. Anyone at the device can also play as any child, or add one. The app says this where an account is made.
- **Anyone past the multiplication** can take a child off (with an account: after its password, or after a new account takes the old one's place), start over, or delete what a child has won (never asks for a password). The multiplication keeps small children out. It does not check anybody's age or identity.
- **The wait after wrong tries** is kept in the same storage, so it slows a person at the keyboard, not somebody who copies the storage and guesses elsewhere. There only the slow calculation helps, which is why the app asks for a password that is not used in other places.
- **It is only here.** Another device, another browser or a private window knows nothing of it. Deleting the browser's data deletes everything, the children's records included. The browser may also clear them by itself: see „Asking the browser to keep it” below. There is no copy, and a lost password cannot be sent or restored: a new account takes the old one's place and the children lose nothing.
- **When the device has no room left**, what is won stays in the page only, and the app says so. Changing to another child then waits, so that nothing is lost, until something is deleted.
- **Sites at one address share one storage.** On a shared address such as `name.github.io`, every other site published under it can read what this one keeps. An address of its own avoids that.

**Asking the browser to keep it.** The app asks the browser not to clear its storage when the device runs low (`navigator.storage.persist()`), once a visit, as soon as something has been won. It asks by itself only in browsers documented to decide without a question: Chrome, Edge and Safari. Firefox puts a question on the screen, so there it is asked only when an adult makes an account or turns on the class mode. The browser may refuse. Even when it agrees, this does not cover: data cleared by hand, a private window, a device with no room left, another browser or device. Safari also deletes the data of sites not used for seven days of browsing; the documentation we read does not say that this wish prevents it. Sources: MDN, „Storage quotas and eviction criteria”; WebKit, „Updates to Storage Policy”. Code: `apps/web/src/platform/storage/persist.ts`.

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
