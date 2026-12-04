# PUNKSHIT.OS 2.0

A place to belong.

## Release status

Release candidate. Not yet a stable release.

## Community

- Living Home and Member Directory
- Connections, Close Friends and Bestie
- Opt-in Social Discovery
- Community events and missions
- Feedback and moderation

## Personal Studio

- Custom avatar and wardrobe
- Furniture and room editor
- Character movement and gestures
- Room privacy and consent-based visits

## Social collections

- Spark Evolution and identity consent
- Gift Studio and animated unboxing
- Post Office and Memory Box
- Mas Raka living companion

## Creative Studio

- Photobooth and Profile Card
- Room Showcase
- Eight content creator templates
- Local photo processing
- Moderated community artwork gallery

## District

- Eight virtual destinations
- Collision-aware avatar navigation
- Time-based environment
- Opt-in shared sessions
- Nearby gestures and NPC presence

## Economy and entertainment

- Marketplace and member stores
- Commission escrow
- Arcade, achievements and challenges
- Radio Gang
- PSC and inventory

## Known limitations

- Legacy Spark paths require identity migration.
- Browser and Telegram visual QA remains necessary.
- Full recovery rehearsal on an independent VM
  has not been completed.
- District uses soft real-time HTTP polling.
- Several new features have not yet received
  real-member acceptance testing.
- A passing dependency audit is not proof that
  application security is complete.

## Maintenance

Run the complete regression suite:

    bash tests/release-check.sh

Create a private recovery bundle:

    node scripts/release-backup.mjs

Recovery bundles contain credentials and member data.
Keep them private and never commit them to Git.
Store an encrypted offsite copy separately.

## Temporary Spark maintenance

Legacy Spark progression and identity migration
remain temporarily suspended.

Existing pairs, streaks, daily activity, shields,
journal entries and photos must be preserved.

Never assign historical Spark ownership solely
using current Telegram usernames.

The release candidate activates temporary Spark
maintenance. Legacy commands, progression, reminders,
leaderboard and authenticated Spark routes are paused.
Database write guards preserve historical records.

Identity migration remains incomplete.
