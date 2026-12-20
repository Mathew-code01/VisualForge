import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "./index.js";
import { createContactHandler } from "./functions/contact.js";
import { createContentHandlers } from "./functions/content.js";
import { createEnquiriesHandlers } from "./functions/enquiries.js";
import { createMediaPlacementsHandlers } from "./functions/mediaPlacements.js";

function createFakeDb() {
  const stores = {
    enquiries: new Map(),
    siteContent: new Map(),
  };

  return {
    stores,
    collection(name) {
      if (!stores[name]) stores[name] = new Map();
      const map = stores[name];
      return {
        async add(data) {
          const id = `doc-${map.size + 1}`;
          map.set(id, { ...data });
          return { id };
        },
        doc(id) {
          return {
            async get() {
              return {
                exists: map.has(id),
                id,
                data: () => map.get(id),
              };
            },
            async set(data, options) {
              const prev = options?.merge ? map.get(id) || {} : {};
              map.set(id, { ...prev, ...data });
            },
            async update(data) {
              if (!map.has(id)) throw new Error("Not found");
              map.set(id, { ...map.get(id), ...data });
            },
            async delete() {
              map.delete(id);
            },
          };
        },
        orderBy() {
          return {
            limit() {
              return {
                async get() {
                  return {
                    docs: Array.from(map.entries()).map(([id, data]) => ({
                      id,
                      data: () => data,
                    })),
                  };
                },
              };
            },
          };
        },
      };
    },
  };
}

async function startServer(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test("API enforces admin auth on protected routes and supports full enquiry/CMS lifecycle", async () => {
  const fakeDb = createFakeDb();
  const authMiddleware = (req, res, next) => {
    if (req.headers.authorization === "Bearer valid-admin") {
      req.user = { uid: "admin-1", admin: true };
      return next();
    }
    return res.status(401).json({ success: false, error: "Unauthorized" });
  };

  const app = createApp({
    authMiddleware,
    contact: createContactHandler({ db: fakeDb }),
    enquiriesHandlers: createEnquiriesHandlers({ db: fakeDb }),
    contentHandlers: createContentHandlers({ db: fakeDb }),
    mediaPlacementsHandlers: createMediaPlacementsHandlers({ db: fakeDb }),
  });

  const { server, baseUrl } = await startServer(app);
  try {
    // Health endpoint
    const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    assert.equal(health.success, true);
    assert.equal(health.service, "visualforge-api");

    // Protected endpoints reject unauthenticated requests
    const protectedChecks = [
      ["POST", "/api/uploadPublitio"],
      ["DELETE", "/api/deletePublitio/abc123"],
      ["GET", "/api/getPublitioUsage"],
      ["GET", "/api/getVimeoUsage"],
      ["POST", "/api/uploadVimeo"],
      ["POST", "/api/deleteVimeo"],
      ["GET", "/api/admin/enquiries"],
      ["PUT", "/api/admin/content"],
      ["PUT", "/api/admin/media-placements"],
    ];

    for (const [method, path] of protectedChecks) {
      const res = await fetch(`${baseUrl}${path}`, { method });
      assert.equal(res.status, 401, `${method} ${path} should require auth`);
    }

    // Public contact submission persists to DB
    const contactRes = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Sam Client",
        email: "sam@brand.com",
        projectType: "Commercial editing",
        message: "We need an edit for a 60s brand film launch.",
      }),
    });
    assert.equal(contactRes.status, 201);
    const contactJson = await contactRes.json();
    assert.equal(contactJson.success, true);
    assert.equal(contactJson.persisted, true);

    // Admin can list and update enquiry
    const listRes = await fetch(`${baseUrl}/api/admin/enquiries`, {
      headers: { Authorization: "Bearer valid-admin" },
    });
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.equal(listJson.enquiries.length, 1);

    const patchRes = await fetch(`${baseUrl}/api/admin/enquiries/${contactJson.id}`, {
      method: "PATCH",
      headers: {
        Authorization: "Bearer valid-admin",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status: "in_progress", notes: "Scheduled kickoff call." }),
    });
    assert.equal(patchRes.status, 200);

    // CMS content public read -> admin write -> public read
    const initialContent = await fetch(`${baseUrl}/api/content`).then((r) => r.json());
    assert.equal(initialContent.source, "defaults");

    const saveRes = await fetch(`${baseUrl}/api/admin/content`, {
      method: "PUT",
      headers: {
        Authorization: "Bearer valid-admin",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ home: { kicker: "Edited in CMS" } }),
    });
    assert.equal(saveRes.status, 200);

    const updatedContent = await fetch(`${baseUrl}/api/content`).then((r) => r.json());
    assert.equal(updatedContent.source, "firestore");
    assert.equal(updatedContent.content.home.kicker, "Edited in CMS");

    // Media placements public read -> admin write -> public read
    const initialPlacements = await fetch(`${baseUrl}/api/media-placements`).then((r) => r.json());
    assert.equal(initialPlacements.success, true);

    const savePlacementRes = await fetch(`${baseUrl}/api/admin/media-placements`, {
      method: "PUT",
      headers: {
        Authorization: "Bearer valid-admin",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ homeHero: { videoId: "vid-11", enabled: true } }),
    });
    assert.equal(savePlacementRes.status, 200);

    const updatedPlacements = await fetch(`${baseUrl}/api/media-placements`).then((r) => r.json());
    assert.equal(updatedPlacements.placements.homeHero.videoId, "vid-11");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
