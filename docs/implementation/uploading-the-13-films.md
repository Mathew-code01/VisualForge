# Uploading the 13 delivered films

The site shows films that are uploaded through **Admin → Upload**. Nothing about these 13 projects is in the database yet. The admin form recognises each file by its **exact filename** and pre-fills the project details; you still review and press publish.

## Before the first upload (one-off)

| What | Where | Needed for |
| --- | --- | --- |
| `PUBLITIO_API_KEY`, `PUBLITIO_API_SECRET` | `server/.env` | files under 100 MB |
| `VIMEO_ACCESS_TOKEN` (upload scope) | `server/.env` | files of 100 MB or more |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | `server/.env` | admin sign-in checks and saving |
| `VITE_FIREBASE_*` (six values) | `.env` | the web app |
| An account with the `admin` custom claim | Firebase | opening Admin |

**Vimeo (check on your account; I cannot see your plan).** Embedded films count against Vimeo "Managed storage": 3 GB on the current Free plan, 5 GB on a legacy Basic account, which also has a 500 MB/week upload quota. The four films that go to Vimeo total about **472 MB**, so on a legacy Basic account upload them across more than one week. In Vimeo, set each uploaded video's privacy so it can be embedded on your domain.
**Publitio:** I did not verify your plan's storage or bandwidth limits.

## How each file is routed (automatic, by size)

| File | Size | Route | Shape |
| --- | --- | --- | --- |
| We hold a hand Ad.mp4 | 131.9 MB | **Vimeo** | widescreen |
| Helicode.mp4 | 127.7 MB | **Vimeo** | widescreen |
| Zidex Tech.mp4 | 106.4 MB | **Vimeo** | widescreen |
| NIBF 2.mp4 | 106.3 MB | **Vimeo** | widescreen |
| Video Documentary ad 1.mp4 | 76.4 MB | Publitio | vertical |
| VIDEO AD 4(1).mp4 | 61.3 MB | Publitio | vertical |
| Video Ad 2.mp4 | 46.7 MB | Publitio | vertical |
| BRAND INTRO EXPET HUB.mp4 | 45.0 MB | Publitio | vertical |
| Missed-Call Text-Back.mp4 | 42.2 MB | Publitio | vertical |
| OptimAI.mp4 | 38.1 MB | Publitio | widescreen |
| Celebrationsng.mp4 | 37.7 MB | Publitio | vertical |
| Baby Diary Insta.mp4 | 28.8 MB | Publitio | vertical |
| VIDEO AD 4.mp4 | 61.3 MB | **do not upload** (see below) | vertical |

Vimeo uploads are sent in 8 MB chunks and resume after a dropped connection.

## Steps

1. Run the app and open **Admin → Upload** (sign in as admin).
2. Drag in the MP4s (several at once is fine). For each card you will see the title, client, category, description and tags already filled in, the detected shape (Vertical/Widescreen) and a note saying whether it uploads to Publitio or Vimeo.
3. Choose the **poster frame** with the slider (the default is a frame about 12% in, not the first frame).
4. Open **Before you publish** on each card and confirm the items (rights to third-party logos and footage, dates, spellings).
5. Under **Publishing** choose *Published* or *Draft (hidden)*. Under **Show on** tick where it should appear. **Work archive is ticked by default.**
   - A *published* film with nothing ticked still appears on Home and Work (an existing site rule, kept so older uploads are never hidden). Use *Draft (hidden)* to keep something off the site.
6. Press **Sync … to Big Day**. Wait for each card to show success.
7. Open the public **Work** page and check each film plays.
8. Optional homepage control: **Admin → Media** assigns a film to the Home hero, Home showcase, Services hero, About feature and Contact feature. Until you assign one, the site falls back to published films automatically.

## VIDEO AD 4(1).mp4 and VIDEO AD 4.mp4

All 26 sampled frames of the two are pixel-identical and their duration and size match, so they are almost certainly the same film. The form refuses to publish `VIDEO AD 4.mp4`. Confirm once with a hash and keep one:

```powershell
Get-FileHash "…\VIDEO AD 4(1).mp4","…\VIDEO AD 4.mp4" -Algorithm SHA256
```

Identical hashes = identical files. Different hashes = tell me and I will un-hold it.

## What was and was not tested

Tested in a browser with mocked Publitio, Vimeo and Firestore: file selection, library prefill, shape detection, poster generation, upload request, the saved document, appearance on the public Work page, draft staying hidden, the duplicate block, and a 101 MB chunked Vimeo upload that survived an injected failure byte-for-byte. **Not tested:** the real Publitio, Vimeo, Firebase or Resend services. Do one real upload of a small file first.
