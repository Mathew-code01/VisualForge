// Uses client-frame fixtures when generated locally, otherwise the synthetic set.
import * as synthetic from "./fixtures.js";
const generated = Object.values(import.meta.glob("./fixtures.generated.js", { eager: true }))[0];
const source = generated || synthetic;
export const FIXTURE_VIDEOS = source.FIXTURE_VIDEOS;
export const HIDDEN_VIDEO = source.HIDDEN_VIDEO || null;
export const PLACEMENTS = source.PLACEMENTS;
