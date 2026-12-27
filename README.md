# React + Vite

## Internet Archive video backups

Publitio and Vimeo remain the primary upload providers (`<100 MB` to Publitio,
`>=100 MB` to Vimeo). When the Archive.org feature is enabled, the admin
uploader sends the original file directly to the authenticated Render API.
Render writes the request to a temporary disk file, streams it to
`https://s3.us.archive.org`, then verifies the exact filename, size/checksum,
public download, and HTTP byte-range playback before marking the existing
video document's backup `ready`. Files at or above 100 MiB use multipart
transfer (up to 625 GiB). Verification jobs and status live in Firestore;
original video bytes do not. An interrupted transfer is marked failed and
requires the admin to select the original file again. The primary publish
does not depend on Archive.org being available. Render's temporary filesystem
must have enough free space for the selected original; the API checks available
space before accepting the file and keeps a safety reserve.

The feature is disabled until all of the following server environment
variables are configured:

```text
INTERNET_ARCHIVE_ACCESS_KEY
INTERNET_ARCHIVE_SECRET_KEY
INTERNET_ARCHIVE_ENABLED=true
INTERNET_ARCHIVE_COMMERCIAL_USE_CONFIRMED=true
INTERNET_ARCHIVE_PLAYBACK_ENABLED=true
```

Only set the enablement confirmations after the account's upload permission,
commercial-use permission, and playback behavior have been checked. Configure
the server variables locally in `server/.env` and in the Render service. The
Archive.org access and secret keys are backend-only; no Firebase Storage bucket
or frontend Archive.org credentials are used.

Existing videos without a verified Archive.org backup are listed in Admin → Videos
as requiring the original file to be selected. The system does not attempt to
download supposed originals from public Publitio/Vimeo playback URLs. Selecting
the source sends it directly through Render to Archive.org and updates the
existing Firestore video document; it does not create another video record.
Temporary Render files are removed after upload success or failure. A server
restart during transfer is reported as interrupted; select the original again
to retry. Completed Archive.org transfers can continue verification after a
restart without retaining the source video.

The existing `videos/{videoId}` document holds backup state; backup uploads
never create a second video document. `archiveBackup` stores `provider`,
`itemIdentifier`, `originalFilename`, the exact public `playbackUrl`,
`itemPageUrl`, `status`/`stage`, `uploadTimestamp`,
`verificationTimestamp`, `originalFileSize`, `mimeType`, `checksum`,
`lastError`, and retry counters. `playback` keeps the primary provider and URL
on the video record, plus `activeProvider`, `fallbackEnabled`, and bounded
failure/success diagnostics. Public clients only switch to the Archive.org URL
when the backup is ready, timestamped, and its download path matches the item
identifier and exact filename.

Public video metadata is cached in versioned local storage for five minutes and
refreshed through a Firestore snapshot listener. This caches metadata only,
never video bytes. The shared player uses Vimeo Player SDK events and native
media errors, detects a decodable provider error clip when its dimensions and
duration materially disagree with the stored video metadata, and falls back
only to a verified backup. Cross-origin Vimeo error screens cannot be
inspected by page JavaScript; an in-player error shown after playback has
already started may remain undetectable unless the Vimeo SDK reports it.
Native media errors do not expose exact HTTP status codes. A 20-second startup
watchdog applies only after autoplay or a user play request; pauses and brief
buffering do not trigger failover. Publitio 403 thumbnail responses can be
decodable square error images rather than browser image errors, so the client
also rejects transformed images whose returned dimensions do not match the
requested dimensions, then uses a verified Archive.org thumbnail or a local
placeholder.

Run the focused implementation tests with:

```text
node --test tests/internetArchive.test.js tests/archiveBackups.test.js tests/videoMetadataCache.test.js tests/videoPlayback.test.js tests/thumbnailFallback.test.js
```

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
