import test from "node:test";
import assert from "node:assert/strict";
import {
  ARCHIVE_PLAYBACK_PROVIDER,
  getPlaybackFailureTransition,
  getVerifiedArchivePlaybackUrl,
  isUnexpectedProviderMedia,
} from "../src/utils/videoPlayback.js";

const verifiedProject = {
  id: "video-1",
  playback: { fallbackEnabled: true },
  archiveBackup: {
    status: "ready",
    verificationTimestamp: 123,
    itemIdentifier: "gamepoint-video-video-1",
    originalFilename: "Original film.mp4",
    playbackUrl:
      "https://archive.org/download/gamepoint-video-video-1/Original%20film.mp4",
  },
};

test("only a verified Archive.org download URL for the exact item and filename is eligible", () => {
  assert.equal(
    getVerifiedArchivePlaybackUrl(verifiedProject),
    verifiedProject.archiveBackup.playbackUrl
  );
  assert.equal(
    getVerifiedArchivePlaybackUrl({
      ...verifiedProject,
      archiveBackup: { ...verifiedProject.archiveBackup, status: "processing" },
    }),
    ""
  );
  assert.equal(
    getVerifiedArchivePlaybackUrl({
      ...verifiedProject,
      playback: { fallbackEnabled: false },
    }),
    ""
  );
  assert.equal(
    getVerifiedArchivePlaybackUrl({
      ...verifiedProject,
      archiveBackup: {
        ...verifiedProject.archiveBackup,
        playbackUrl: "https://archive.org/details/gamepoint-video-video-1",
      },
    }),
    ""
  );
  assert.equal(
    getVerifiedArchivePlaybackUrl({
      ...verifiedProject,
      archiveBackup: {
        ...verifiedProject.archiveBackup,
        playbackUrl:
          "https://archive.org/download/some-other-item/Original%20film.mp4",
      },
    }),
    ""
  );
});

test("provider failures switch once to Archive.org and then stop", () => {
  const failed = new Set(["publitio"]);
  assert.deepEqual(
    getPlaybackFailureTransition("publitio", "https://archive.org/video.mp4", failed),
    { provider: ARCHIVE_PLAYBACK_PROVIDER, failed: false }
  );
  failed.add(ARCHIVE_PLAYBACK_PROVIDER);
  assert.deepEqual(
    getPlaybackFailureTransition(
      ARCHIVE_PLAYBACK_PROVIDER,
      "https://archive.org/video.mp4",
      failed
    ),
    { provider: ARCHIVE_PLAYBACK_PROVIDER, failed: true }
  );
  assert.deepEqual(
    getPlaybackFailureTransition("publitio", "", new Set(["publitio"])),
    { provider: "publitio", failed: true }
  );
  assert.deepEqual(
    getPlaybackFailureTransition(
      "vimeo",
      "https://archive.org/download/item/video.mp4",
      new Set(["vimeo"])
    ),
    { provider: ARCHIVE_PLAYBACK_PROVIDER, failed: false }
  );
  assert.deepEqual(
    getPlaybackFailureTransition(
      "vimeo",
      "",
      new Set(["vimeo"])
    ),
    { provider: "vimeo", failed: true }
  );
});

test("detects a valid provider error clip by its mismatch with known video metadata", () => {
  assert.equal(
    isUnexpectedProviderMedia(
      { resolution: "1920x1080", duration: 30 },
      { videoWidth: 500, videoHeight: 500, duration: 5 }
    ),
    true
  );
  assert.equal(
    isUnexpectedProviderMedia(
      { resolution: "1920x1080", duration: 30 },
      { videoWidth: 1920, videoHeight: 1080, duration: 31.2 }
    ),
    false
  );
  assert.equal(
    isUnexpectedProviderMedia(
      { orientation: "portrait" },
      { videoWidth: 500, videoHeight: 889, duration: 12 }
    ),
    false
  );
  assert.equal(
    isUnexpectedProviderMedia(
      { resolution: "1920x1080", duration: 30 },
      { videoWidth: 500, videoHeight: 500, duration: 30 }
    ),
    false
  );
});
