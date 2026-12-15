/* Chargement des polices de signature (next/font) : variables CSS posées sur <html>. */
import { Allura, Caveat, Dancing_Script, Great_Vibes, Homemade_Apple, Mr_Dafoe, Mrs_Saint_Delafield, Sacramento } from "next/font/google";

const dancing = Dancing_Script({ variable: "--font-sig-dancing", subsets: ["latin"], weight: "600", preload: false });
const vibes = Great_Vibes({ variable: "--font-sig-vibes", subsets: ["latin"], weight: "400", preload: false });
const allura = Allura({ variable: "--font-sig-allura", subsets: ["latin"], weight: "400", preload: false });
const sacramento = Sacramento({ variable: "--font-sig-sacramento", subsets: ["latin"], weight: "400", preload: false });
const dafoe = Mr_Dafoe({ variable: "--font-sig-dafoe", subsets: ["latin"], weight: "400", preload: false });
const delafield = Mrs_Saint_Delafield({ variable: "--font-sig-delafield", subsets: ["latin"], weight: "400", preload: false });
const caveat = Caveat({ variable: "--font-sig-caveat", subsets: ["latin"], weight: "500", preload: false });
const apple = Homemade_Apple({ variable: "--font-sig-apple", subsets: ["latin"], weight: "400", preload: false });

export const signatureFontVars = [dancing, vibes, allura, sacramento, dafoe, delafield, caveat, apple].map((f) => f.variable).join(" ");
