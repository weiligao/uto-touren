# Glossary

One name per thing, on the pages, in the docs and in the code. Look here before you write a text or name something. It holds only terms that are easily confused; for any other, the dictionaries in `src/lib/i18n/` count.

- **A new name** goes in here when somebody could choose another word for the same thing. A term that changes here changes in the dictionaries too.
- **"In the code"** is given where it differs from the English name. Those names stay until the code around them is rewritten anyway; new code uses the English name.
- **"Not"** lists words for the same thing that the texts don't use. `npm run lint:wording` catches those marked with *.

The club's own words (tour types, groups, statuses, difficulty grades) come from its website: AGENTS.md, "SAC's words".

## Tours

| Term | What it means | German | In the code | Not |
|---|---|---|---|---|
| Tour | One entry of the club's listing, also a course | Tour | | Trip |
| Tour type | Hike, ski tour and so on | Tourenart, in the filter Typ | `tourType` | Tourentyp* |
| Event | What kind of entry it is, such as a tour or a course | Anlass | `eventType` | Veranstaltung* |
| Group | The part of the club a tour is for | Gruppe | | |
| Leader | Who leads the tour | Leiter/in | | Guide, Tourenleiter* |
| Difficulty | How hard a tour is, on the scale of its type | Schwierigkeit | | Schwierigkeitsgrad* |
| Duration | How many days it takes | Dauer | | Length |
| Status | Whether somebody can still register | Status | | |
| Registration | Signing up for a tour, on the club's website | Anmeldung | | Booking |
| Tour finder | The home page with the list and the filters | Tourenfinder | | |

## Account

| Term | What it means | German | In the code | Not |
|---|---|---|---|---|
| Account | What stores favorites, without a name or an email address | Konto | `user` | Profile |
| Passkey | The way to sign in, with the device's lock | Passkey | | |
| Sign in, sign out | For the account. Never for a tour: that is "register" | Anmelden, abmelden | | Log in* |
| Favorite | A tour somebody marked | Favorit | | Bookmark |
| Remove | It is no longer listed or linked here | Entfernen | | |
| Delete | It is gone | Löschen | | |
