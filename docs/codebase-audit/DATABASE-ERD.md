# Database ERD — VisualForge

**Status:** Read-only audit. This entity-relationship diagram is based **entirely on source-defined schema** (`src/firebase/videoSchema.js`, `src/firebase/uploadVideo.js`, `src/components/admin/AdminShared.jsx`). The live Firestore database was NOT inspected. Firestore is NoSQL and schemaless, so the diagram below documents the logical document shape and application-level references, not enforced foreign keys.

---

## 1. Entity: `videos` (Firestore collection)

```
videos
├── id (string, document ID, auto-generated)
├── title (string)
├── category (string)
├── uploaderId (string)
├── createdAt (timestamp, serverTimestamp)
├── size (number, MB)
├── duration (number, seconds)
├── resolution (string)
├── thumbnail (string, URL or data-URL)
├── platform (string: "publitio" | "vimeo")
├── url (string, public playback URL)
├── resourceId (string, external platform asset ID)
├── description (string)
├── tags (string[])
├── placement (array of { section: string, position: string })
├── section (string, denormalized)
├── status (string: "active" | "draft" | "archived")
├── featured (boolean)
├── order (number)
├── displaySettings (object)
│   ├── autoplay (boolean)
│   ├── muted (boolean)
│   ├── loop (boolean)
│   └── priority (string: "low" | "normal" | "high")
└── pageVisibility (object)
    ├── home (boolean)
    ├── services (boolean)
    ├── work (boolean)
    ├── about (boolean)
    ├── insights (boolean)
    └── contact (boolean)
```

---

## 2. Mermaid entity-relationship diagram

```mermaid
erDiagram
    videos ||--o{ Publitio : "stores asset on"
    videos ||--o{ Vimeo : "stores asset on"
    videos }o--|| Page : "visible on"
    videos }o--|| PlacementSection : "placed in"

    videos {
        string id PK
        string title
        string category
        string uploaderId
        timestamp createdAt
        number size
        number duration
        string resolution
        string thumbnail
        string platform
        string url
        string resourceId
        string description
        string[] tags
        array placement
        string section
        string status
        boolean featured
        number order
        object displaySettings
        object pageVisibility
    }

    Publitio {
        string resourceId PK
        string url_preview
        string url_thumbnail
        string url_download
    }

    Vimeo {
        string videoId PK
        string url
    }

    Page {
        string id PK
        string name "home | services | work | about | insights | contact"
    }

    PlacementSection {
        string id PK
        string name "home | services | work | about | insights | contact"
        string position "hero | featured"
    }
```

### Relationship notes

| Relationship | Cardinality | Enforced? | Evidence |
|---|---|---|---|
| `videos` → Publitio | many-to-1 (logical) | No (application-level) | `uploadVideo.js`: `platform === "publitio"`, `resourceId` = Publitio `id` |
| `videos` → Vimeo | many-to-1 (logical) | No (application-level) | `uploadVideo.js`: `platform === "vimeo"`, `resourceId` = Vimeo id, `url = https://vimeo.com/<id>` |
| `videos` → Page | many-to-many (via `pageVisibility`) | No (client-filtered) | `videoSchema.js` `pageVisibility` booleans per page |
| `videos` → PlacementSection | many-to-many (via `placement`) | No | `videoSchema.js` `placement` array of `{section, position}` |

---

## 3. Supporting logical entities (source constants, not DB tables)

### `CATEGORIES` (`AdminShared.jsx:14-22`)
`Video Editing`, `Corporate`, `Commercial`, `Motivational`, `Sports`, `Social Media Content`, `Promotional Video`

### `WEBSITE_SECTIONS` / positions (`AdminShared.jsx:24-73`)
Each of `home`, `services`, `work`, `about`, `insights`, `contact` offers positions `hero` and `featured`.

### Status values
`active` (default), `draft`, `archived` — stored in `videos[].status`, edited via `AdminVideos.jsx` status select.

---

## 4. Verification boundary

| Item | Status | Reason |
|---|---|---|
| Document shape / fields | VERIFIED (source-defined) | `addDoc`/`updateDoc` field lists in `uploadVideo.js` |
| Default values | VERIFIED (source-defined) | `videoSchema.js` `DEFAULT_VIDEO_CONTROL` |
| `videos` collection name | VERIFIED (source-defined) | Repeated `collection(db,"videos")` |
| No other collections | PARTIALLY VERIFIED | Only `videos` referenced in source; other collections may exist in live Firestore but not in code |
| Foreign keys / indexes | NOT APPLICABLE | Firestore NoSQL; none defined in repo |
| Live database contents | UNVERIFIED | Not inspected |
| Firestore Security Rules | UNVERIFIED | Not in repository |
