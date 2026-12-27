// SYNTHETIC fixtures for the QA harness only. Not client content.
const cats = ["Brand Film", "Social Content", "Corporate", "Music Video", "Event Recap"];
const titles = [
  "Northlight — Brand Film", "Tidewater Sessions", "The Long Exposure", "Atlas Annual Review",
  "Golden Hour Reel", "Signal & Noise", "Harbour Street Launch", "Quiet Machines",
  "Meridian Recap 2025", "Paper Skies", "Studio Shorts Vol. 2",
];
const tagsets = [["Cinematic", "Colour grade"], ["Social", "Vertical"], ["Documentary"], ["Corporate", "Motion graphics"], ["Cinematic", "Drone"]];

export const FIXTURE_VIDEOS = titles.map((title, i) => {
  const n = i + 1;
  const id = `fx-${String(n).padStart(2, "0")}`;
  const vimeo = n === 9;
  return {
    id,
    title,
    category: cats[i % cats.length],
    client: ["Northlight", "Tidewater", "", "Atlas Group", "", "Signal Co", "Harbour St.", "", "Meridian", "", ""][i],
    year: String(2025 - (i % 3)),
    description: n === 11 ? "" :
      "A story-led edit built around pacing, sound and a considered grade. Shot over two days and finished in a single pass so the rhythm of the cut carries the message.",
    tags: tagsets[i % tagsets.length],
    duration: 38 + i * 17,
    resolution: i % 2 ? "4K" : "1080p",
    thumbnail: n === 11 ? null : `/qa-media/frame-${String(n).padStart(2, "0")}.jpg`,
    platform: vimeo ? "vimeo" : "publitio",
    url: vimeo ? "https://vimeo.com/76979871" : `/qa-media/clip-${(i % 4) + 1}.webm`,
    resourceId: vimeo ? "76979871" : `res-${n}`,
    createdAt: { seconds: 1760000000 - i * 3_000_000 },
    featured: n === 3 || n === 1,
    status: "active",
    order: n,
    pageVisibility: { home: true, work: true, services: false, about: false, insights: false, contact: false },
    displaySettings: { autoplay: true, muted: true, loop: true, priority: "normal" },
    placement: [],
  };
});

// Must NOT appear publicly (status filter check).
export const HIDDEN_VIDEO = { ...FIXTURE_VIDEOS[0], id: "fx-hidden", title: "HIDDEN ARCHIVED FILM", status: "archived" };

export const PLACEMENTS = {
  homeHero: { videoId: "fx-03", enabled: true },
  homeShowcase: { videoIds: ["fx-01", "fx-04", "fx-06", "fx-08"], enabled: true },
  homeSecondary: { videoId: "", enabled: true },
  servicesHero: { videoId: "fx-05", enabled: true },
  aboutFeature: { videoId: "fx-02", enabled: true },
  contactFeature: { videoId: "fx-07", enabled: true },
};
