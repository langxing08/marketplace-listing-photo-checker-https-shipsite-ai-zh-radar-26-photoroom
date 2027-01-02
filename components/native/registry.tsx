import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import AboutPage from "./AboutPage";
import HowItWorksPage from "./HowItWorksPage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import PrivacyPage from "./PrivacyPage";
import TermsPage from "./TermsPage";
import PlatformsPage from "./PlatformsPage";
import EtsyListingPhotosAiPage from "./EtsyListingPhotosAiPage";
import Ai80sRetroPhotoGeneratorPage from "./Ai80sRetroPhotoGeneratorPage";
import AiBabyGeneratorFromParentsPhotosPage from "./AiBabyGeneratorFromParentsPhotosPage";
import AiBabyPhotoGeneratorPage from "./AiBabyPhotoGeneratorPage";
import FacebookMarketplaceFakePhotoPage from "./FacebookMarketplaceFakePhotoPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/about/": AboutPage,
  "/how-it-works/": HowItWorksPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/privacy/": PrivacyPage,
  "/terms/": TermsPage,
  "/platforms/": PlatformsPage,
  "/etsy-listing-photos-ai/": EtsyListingPhotosAiPage,
  "/ai-80-s-retro-photo-generator/": Ai80sRetroPhotoGeneratorPage,
  "/ai-baby-generator-from-parents-photos/": AiBabyGeneratorFromParentsPhotosPage,
  "/ai-baby-photo-generator/": AiBabyPhotoGeneratorPage,
  "/facebook-marketplace-fake-photo/": FacebookMarketplaceFakePhotoPage,
};

