import type { ImageMetadata } from "astro";

import jtiConnect from "../assets/work/jti-connect.webp";
import kabarinLanding from "../assets/work/kabarin-landing.webp";
import kabarinSystem from "../assets/work/kabarin-system.webp";
import punyasiapaListings from "../assets/work/punyasiapa-listings.webp";
import punyasiapaLogin from "../assets/work/punyasiapa-login.webp";
import punyasiapaLost from "../assets/work/punyasiapa-lost.webp";
import samiraHome from "../assets/work/samira-home.webp";
import smileworkHome from "../assets/work/smilework-home.webp";
import skiffDesktop from "../assets/work/skiff-desktop.webp";
import skiffTints from "../assets/work/skiff-tints.webp";
import wridevHome from "../assets/work/wridev-home.webp";

export const workImages = {
  "kabarin-landing": kabarinLanding,
  "kabarin-system": kabarinSystem,
  "punyasiapa-listings": punyasiapaListings,
  "punyasiapa-login": punyasiapaLogin,
  "punyasiapa-lost": punyasiapaLost,
  "samira-home": samiraHome,
  "smilework-home": smileworkHome,
  "jti-connect": jtiConnect,
  "skiff-desktop": skiffDesktop,
  "skiff-tints": skiffTints,
  "wridev-home": wridevHome,
} satisfies Record<string, ImageMetadata>;

export type WorkImageKey = keyof typeof workImages;
