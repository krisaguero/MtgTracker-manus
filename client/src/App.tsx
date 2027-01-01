import { ComponentType, lazy, Suspense, useEffect, useLayoutEffect } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Link, Route, Switch, useLocation } from 'wouter';
import ErrorBoundary from './components/ErrorBoundary';
import { InternalPageNav } from './components/InternalPageNav';
import { CommandPalette } from './components/CommandPalette';
import { RouteLoadingSkeleton } from './components/PageSkeletons';
import { SiteFooter } from './components/SiteFooter';
import { ThemeProvider } from './contexts/ThemeContext';
import { DeckTuneThemeProvider } from './contexts/DeckTuneThemeContext';
import { PwaInstallBanner } from '@/components/PwaInstallBanner';
import { Toaster } from '@/components/ui/sonner';
import { PrivateInventoryProvider } from '@/contexts/PrivateInventoryContext';

const CHUNK_RELOAD_FLAG = 'mtgtracker-chunk-reload';

function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk|ChunkLoadError/i.test(
    message
  );
}

function reloadOnceForChunkError(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.sessionStorage.getItem(CHUNK_RELOAD_FLAG) === '1') {
      return false;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_FLAG, '1');
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(() =>
    importer().catch((error: unknown) => {
      if (isChunkLoadError(error) && reloadOnceForChunkError()) {
        return new Promise<{ default: T }>(() => {});
      }
      throw error;
    })
  );
}

const NotFound = lazyWithRetry(() => import('@/pages/NotFound'));
const Home = lazyWithRetry(() => import('./pages/Home'));
const PodTradingHub = lazyWithRetry(() => import('./pages/PodTradingHub'));
const ScenariosHub = lazyWithRetry(() => import('./pages/ScenariosHub'));
const ArenaDuelPage = lazyWithRetry(() => import('./pages/ArenaDuelPage'));
const SiteMap = lazyWithRetry(() => import('./pages/SiteMap'));
const SetDetail = lazyWithRetry(() => import('./pages/SetDetail'));
const CommanderDeck = lazyWithRetry(() => import('./pages/CommanderDeck'));
const PreconCatalog = lazyWithRetry(() => import('@/pages/PreconCatalog'));
const BorgCubeCommanderGuide = lazyWithRetry(() => import('@/pages/BorgCubeCommanderGuide'));
const CommanderLibrary = lazyWithRetry(() => import('@/pages/CommanderLibrary'));
const CommanderPreconLibrary = lazyWithRetry(() => import('@/pages/CommanderPreconLibrary'));
const PreconCommandCenter = lazyWithRetry(() => import('@/pages/PreconCommandCenter'));
const PreconStudio = lazyWithRetry(() => import('@/pages/PreconStudio'));
const PreconCollectionCommandCenter = lazyWithRetry(() => import('@/pages/PreconCollectionCommandCenter'));
const PreconPortfolioWorkspace = lazyWithRetry(() => import('@/pages/PreconPortfolioWorkspace'));
const InvisibleWomanFocusedPlan = lazyWithRetry(() => import('@/pages/InvisibleWomanFocusedPlan'));
const CommanderMarketIndex = lazyWithRetry(() => import('@/pages/CommanderMarketIndex'));
const Collection = lazyWithRetry(() => import('@/pages/Collection'));
const CollectionSetDirectory = lazyWithRetry(() => import('@/pages/CollectionSetDirectory'));
const CollectionSetIndex = lazyWithRetry(() => import('@/pages/CollectionSetIndex'));
const MarketReport = lazyWithRetry(() => import('@/pages/MarketReport'));
const LatestMarketReport = lazyWithRetry(() => import('@/pages/LatestMarketReport'));
const MarketReportArchive = lazyWithRetry(() => import('@/pages/MarketReportArchive'));
const October5MarketReport = lazyWithRetry(() => import('@/pages/October5MarketReport').then((module) => ({ default: module.October5MarketReport })));
const October11MarketReport = lazyWithRetry(() => import('@/pages/October11MarketReport').then((module) => ({ default: module.October11MarketReport })));
const October15MarketBrief = lazyWithRetry(() => import('@/pages/October15MarketBrief').then((module) => ({ default: module.October15MarketBrief })));
const October16MarketBrief = lazyWithRetry(() => import('@/pages/October16MarketBrief').then((module) => ({ default: module.October16MarketBrief })));
const October17MarketBrief = lazyWithRetry(() => import('@/pages/October17MarketBrief').then((module) => ({ default: module.October17MarketBrief })));
const November06MarketBrief = lazyWithRetry(() => import('@/pages/November06MarketBrief').then((module) => ({ default: module.November06MarketBrief })));
const StarTrekMarketWatchArticle = lazyWithRetry(() => import('@/pages/StarTrekMarketWatchArticle').then((module) => ({ default: module.StarTrekMarketWatchArticle })));
const StarTrekMarketUpdateNov08 = lazyWithRetry(() => import('@/pages/StarTrekMarketUpdateNov08').then((module) => ({ default: module.StarTrekMarketUpdateNov08 })));
const WeeklyMarketDeskNov10 = lazyWithRetry(() => import('@/pages/WeeklyMarketDeskNov10').then((module) => ({ default: module.WeeklyMarketDeskNov10 })));
const StarTrekDeckIdeaNov10 = lazyWithRetry(() => import('@/pages/StarTrekDeckIdeaNov10').then((module) => ({ default: module.StarTrekDeckIdeaNov10 })));
const DeckboxArchiveWhyPublicNov10 = lazyWithRetry(() => import('@/pages/DeckboxArchiveWhyPublicNov10').then((module) => ({ default: module.DeckboxArchiveWhyPublicNov10 })));
const StarTrekCampaignBox = lazyWithRetry(() => import('@/pages/StarTrekCampaignBox').then((module) => ({ default: module.StarTrekCampaignBox })));
const StarTrekBrawlternativeBox = lazyWithRetry(() => import('@/pages/StarTrekBrawlternativeBox').then((module) => ({ default: module.StarTrekBrawlternativeBox })));
const MarketSignalAudit = lazyWithRetry(() => import('@/pages/MarketSignalAudit'));
const DailyMovers = lazyWithRetry(() => import('@/pages/DailyMovers').then((module) => ({ default: module.DailyMovers })));
const MarketWatchArticle = lazyWithRetry(() => import('@/pages/MarketWatchArticle').then((module) => ({ default: module.MarketWatchArticle })));
const FeaturedSignalMatrixArticle = lazyWithRetry(() => import('@/pages/FeaturedSignalMatrixArticle').then((module) => ({ default: module.FeaturedSignalMatrixArticle })));
const MarketMoverArticle = lazyWithRetry(() => import('@/pages/MarketMoverArticle'));
const CostcoDealArticle = lazyWithRetry(() => import('@/pages/CostcoDealArticle'));
const DupeDecks = lazyWithRetry(() => import('@/pages/DupeDecks').then((module) => ({ default: module.DupeDecks })));
const DuelBattleBoxArticle = lazyWithRetry(() => import('@/pages/DuelBattleBoxArticle'));
const RetroBattleBox = lazyWithRetry(() => import('@/pages/RetroBattleBox'));
const DailyGeminiIdeas = lazyWithRetry(() => import('@/pages/DailyGeminiIdeas'));
const StarTrekZeroCutBattleBox = lazyWithRetry(() => import('@/pages/StarTrekZeroCutBattleBox'));
const BattleBoxDeckDetail = lazyWithRetry(() => import('@/pages/BattleBoxDeckDetail'));
const DeckboxBattleBoxDetail = lazyWithRetry(() => import('@/pages/DeckboxBattleBoxDetail'));
const BrawlBox = lazyWithRetry(() => import('@/pages/BrawlBox'));
const BrawlDeckDetail = lazyWithRetry(() => import('@/pages/BrawlDeckDetail'));
const BrawlMazirek = lazyWithRetry(() => import('@/pages/BrawlMazirek'));
const BattleBoxMethodArticle = lazyWithRetry(() => import('@/pages/BattleBoxMethodArticle'));
const BattleBoxProxyPrintArticle = lazyWithRetry(() => import('@/pages/BattleBoxProxyPrintArticle'));
const ClassicDuelBoxes = lazyWithRetry(() => import('@/pages/ClassicDuelBoxes'));
const MakesItHumGallery = lazyWithRetry(() => import('@/pages/MakesItHumGallery'));
const CardDetail = lazyWithRetry(() => import('@/pages/CardDetail'));
const EditorialMarketArticles = lazyWithRetry(() => import('@/pages/EditorialMarketArticles'));
const EditorialMarketArticle = lazyWithRetry(() => import('@/pages/EditorialMarketArticle'));
const TodayMarketBrief = lazyWithRetry(() => import('@/pages/TodayMarketBrief'));
const SpoilerCalendar = lazyWithRetry(() => import('@/pages/SpoilerCalendar'));
const Q4ReleaseRisk = lazyWithRetry(() => import('@/pages/Q4ReleaseRisk'));
const MarketMoverReportArticle = lazyWithRetry(() => import('@/pages/MarketMoverReportArticle'));
const MarketMoverDashboards = lazyWithRetry(() => import('@/pages/MarketMoverDashboards'));
const MarketResearchFeed = lazyWithRetry(() => import('@/pages/MarketResearchFeed'));
const QuarterlyMarketTrendArticle = lazyWithRetry(() => import('@/pages/QuarterlyMarketTrendArticle').then((module) => ({ default: module.QuarterlyMarketTrendArticle })));
const Roadmap = lazyWithRetry(() => import('@/pages/Roadmap'));
const DeckWorkshop = lazyWithRetry(() => import('@/pages/DeckWorkshop'));
const DeckBrewery = lazyWithRetry(() => import('@/pages/DeckBrewery'));
const DeckBreweryReviews = lazyWithRetry(() => import('@/pages/DeckBreweryReviews'));
const DeckBreweryReviewDetail = lazyWithRetry(() => import('@/pages/DeckBreweryReviews').then((module) => ({ default: module.DeckBreweryReviewDetail })));
const DeckBreweryShowdowns = lazyWithRetry(() => import('@/pages/DeckBreweryShowdowns'));
const DeckBreweryShowdownDetail = lazyWithRetry(() => import('@/pages/DeckBreweryShowdowns').then((module) => ({ default: module.DeckBreweryShowdownDetail })));
const PrivateDeckBrewery = lazyWithRetry(() => import('@/pages/PrivateDeckBrewery'));
const PrivateAleshaConnectorPage = lazyWithRetry(() => import('@/pages/PrivateAleshaConnectorPage'));
const DeckMatrix = lazyWithRetry(() => import('@/pages/DeckMatrix'));
const DeckGallery = lazyWithRetry(() => import('@/pages/DeckGallery'));
const DeckGalleryWip = lazyWithRetry(() => import('@/pages/DeckGallery').then((module) => ({ default: module.DeckGalleryWip })));
const RoboglesDeckShowcase = lazyWithRetry(() => import('@/pages/DeckGallery').then((module) => ({ default: module.RoboglesDeckShowcase })));
const DeckGalleryConcepts = lazyWithRetry(() => import('@/pages/DeckGalleryConcepts'));
const DeckGalleryDetail = lazyWithRetry(() => import('@/pages/DeckGalleryDetail'));
const DeckGalleryTunedChildren = lazyWithRetry(() => import('@/pages/DeckGalleryTunedChildren'));
const DeckGalleryTunedChildDetail = lazyWithRetry(() => import('@/pages/DeckGalleryTunedChildDetail'));
const Limited = lazyWithRetry(() => import('@/pages/Limited'));
const MarketHub = lazyWithRetry(() => import('@/pages/MarketHub'));
const MarketDesk = lazyWithRetry(() => import('@/pages/MarketDesk'));
const TabletopPaperSpotlight = lazyWithRetry(() => import('@/pages/TabletopPaperSpotlight'));
const BlogJournal = lazyWithRetry(() => import('@/pages/BlogJournal'));
const Contribute = lazyWithRetry(() => import('@/pages/Contribute'));
const PublicBrews = lazyWithRetry(() => import('@/pages/PublicBrews'));
const AccountShelf = lazyWithRetry(() => import('@/pages/AccountShelf'));
const PublicDeckProfile = lazyWithRetry(() => import('@/pages/PublicDeckProfile'));
const Privacy = lazyWithRetry(() => import('@/pages/Privacy'));
const AffiliateDisclosure = lazyWithRetry(() => import('@/pages/AffiliateDisclosure'));

function Router() {
  return (
    <Suspense fallback={<RouteLoadingSkeleton />}>
      <Switch>
        <Route path={'/'} component={Home} />
        <Route path={'/commander'} component={CommanderLibrary} />
        <Route path="/commander/borg-cube" component={BorgCubeCommanderGuide} />
        <Route path={'/precons'} component={CommanderPreconLibrary} />
        <Route path={'/precon-studio'} component={PreconStudio} />
        <Route path={'/precon-command-center'} component={PreconCommandCenter} />
        <Route path={'/precon-collection'} component={PreconCollectionCommandCenter} />
        <Route path={'/precon-portfolio/plan/invisible-woman-focused'} component={InvisibleWomanFocusedPlan} />
        <Route path={'/precon-portfolio'} component={PreconPortfolioWorkspace} />
        <Route path={'/commander-market'} component={CommanderMarketIndex} />
        <Route path={'/collection'} component={Collection} />
<Route path={'/trade-pod'} component={PodTradingHub} />
        <Route path={'/collection/sets'} component={CollectionSetIndex} />
        <Route path={'/collection/sets/:setCode'} component={CollectionSetDirectory} />
        <Route path={'/deck-workshop'} component={DeckWorkshop} />
        <Route path={'/deck-brewery/reviews'} component={DeckBreweryReviews} />
        <Route path="/deck-brewery/reviews/:reviewSlug" component={DeckBreweryReviewDetail} />
        <Route path={'/deck-brewery/matchups'} component={DeckBreweryShowdowns} />
        <Route path="/deck-brewery/matchups/:matchupSlug" component={DeckBreweryShowdownDetail} />
        <Route path={'/deck-brewery'} component={DeckBrewery} />
        <Route path={'/deck-matrix'} component={DeckMatrix} />
        <Route path={'/deck-gallery'} component={DeckGallery} />
        <Route path={'/deck-gallery/wip'} component={DeckGalleryWip} />
        <Route path={'/deck-gallery/robogles'} component={RoboglesDeckShowcase} />
        <Route path={'/deck-gallery/children'} component={DeckGalleryTunedChildren} />
        <Route path={'/deck-gallery/concepts'} component={DeckGalleryConcepts} />
        <Route path="/deck-gallery/child/:childSlug" component={DeckGalleryTunedChildDetail} />
        <Route path="/deck-gallery/:deckId" component={DeckGalleryDetail} />
        <Route path="/private-deck-brewery/1566332/variant/:variantSlug" component={PrivateAleshaConnectorPage} />
        <Route path="/private-deck-brewery/1566332" component={PrivateAleshaConnectorPage} />
        <Route path="/private-deck-brewery/:deckboxId" component={PrivateDeckBrewery} />
        <Route path="/private-deck-brewery" component={PrivateDeckBrewery} />
        <Route path={'/limited'} component={Limited} />
        <Route path={'/markets'} component={MarketHub} />
        <Route path={'/market-desk'} component={MarketDesk} />
        <Route path={'/roadmap'} component={Roadmap} />
        <Route path="/market-report" component={MarketReport} />
        <Route path="/blog/:slug" component={BlogJournal} />
        <Route path="/blog" component={BlogJournal} />
        <Route path="/contribute" component={Contribute} />
        <Route path="/brews" component={PublicBrews} />
        <Route path="/privacy" component={Privacy} />
        <Route path="/affiliate-disclosure" component={AffiliateDisclosure} />
        <Route path="/shelf" component={AccountShelf} />
        <Route path="/profile/decks/:profileId" component={PublicDeckProfile} />
        <Route path="/dupe-decks" component={DupeDecks} />
        <Route path="/duel-battle-box" component={DuelBattleBoxArticle} />
        <Route path="/battle-box" component={RetroBattleBox} />
        <Route path="/makes-it-hum" component={MakesItHumGallery} />
        <Route path="/daily-gemini-ideas" component={DailyGeminiIdeas} />
        <Route path="/classic-duel-boxes" component={ClassicDuelBoxes} />
        <Route path="/battle-box/deckbox/:deckId" component={DeckboxBattleBoxDetail} />
            <Route path="/battle-box/star-trek-zero-cut" component={StarTrekZeroCutBattleBox} />
        <Route path="/battle-box/:deckId" component={BattleBoxDeckDetail} />
        <Route path="/brawl-box" component={BrawlBox} />
        <Route path="/brawl-box/:deckId" component={BrawlDeckDetail} />
        <Route path="/brawl/mazirek" component={BrawlMazirek} />
        <Route path="/battle-box-method" component={BattleBoxMethodArticle} />
        <Route path="/battle-box-proxy-print" component={BattleBoxProxyPrintArticle} />
        <Route path="/latest-market-report" component={LatestMarketReport} />
        <Route path="/market-reports" component={MarketReportArchive} />
        <Route path="/market-today" component={TodayMarketBrief} />
        <Route path="/spoiler-calendar" component={SpoilerCalendar} />
        <Route path="/q4-release-risk" component={Q4ReleaseRisk} />
        <Route path="/market-report/october-05-daily-market-movers" component={October5MarketReport} />
        <Route path="/market-report/october-11-daily-market-movers" component={October11MarketReport} />
        <Route path="/market-report/october-15-30-signal-brief" component={October15MarketBrief} />
        <Route path="/market-report/october-16-30-signal-brief" component={October16MarketBrief} />
        <Route path="/market-report/october-17-30-signal-brief" component={October17MarketBrief} />
        <Route path="/market-report/november-06-30-signal-brief" component={November06MarketBrief} />
        <Route path="/market-report/star-trek-market-watch-2026-11-07" component={StarTrekMarketWatchArticle} />
        <Route path="/market-report/star-trek-potential-movers-2026-11-08" component={StarTrekMarketUpdateNov08} />
        <Route path="/market-report/weekly-market-desk-2026-11-10" component={WeeklyMarketDeskNov10} />
        <Route path="/market-report/star-trek-deck-idea-2026-11-10" component={StarTrekDeckIdeaNov10} />
        <Route path="/market-report/deckbox-archive-why-public-2026-11-10" component={DeckboxArchiveWhyPublicNov10} />
        <Route path="/star-trek-campaign-box" component={StarTrekCampaignBox} />
        <Route path="/star-trek-brawlternative-box" component={StarTrekBrawlternativeBox} />
        <Route path="/market-report/quarterly-trend-comparison-2026-10-22" component={QuarterlyMarketTrendArticle} />
        <Route path="/market-report/tabletop-paper-company-spotlight" component={TabletopPaperSpotlight} />
        <Route path="/market-report/:dateKey" component={MarketReportArchive} />
        <Route path="/market-signal-audit" component={MarketSignalAudit} />
        <Route path="/market-movers-manus-report" component={MarketMoverReportArticle} />
        <Route path="/movers/:dashboard" component={MarketMoverDashboards} />
        <Route path="/movers" component={DailyMovers} />
        <Route path="/market-articles" component={EditorialMarketArticles} />
        <Route path="/market-category/:slug" component={EditorialMarketArticle} />
        <Route path="/market-watch-article" component={MarketWatchArticle} />
        <Route path="/market-watch" component={MarketResearchFeed} />
        <Route path="/signal-matrix-article" component={FeaturedSignalMatrixArticle} />
        <Route path="/market-mover/:moverSlug" component={MarketMoverArticle} />
        <Route path="/costco-deal-article" component={CostcoDealArticle} />
        <Route path={'/deck/:setCode/:deckSlug'} component={CommanderDeck} />
        <Route path={'/precon/:setCode/:deckSlug'} component={PreconCatalog} />
        <Route path="/scenarios" component={ScenariosHub} />
        <Route path="/arena-duel" component={ArenaDuelPage} />
        <Route path="/sitemap" component={SiteMap} />
        <Route path={'/:setCode'} component={SetDetail} />
        <Route path={'/card/:cardName'} component={CardDetail} />
        <Route path={'/404'} component={BlindEternitiesNotFound} />
        <Route component={BlindEternitiesNotFound} />
      </Switch>
    </Suspense>
  );
}
function BlindEternitiesNotFound() {
  useEffect(() => {
    import('@/lib/achievementEngine').then(({ record404Visit }) => record404Visit()).catch(() => {});
  }, []);
  const triggerSearch = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, ctrlKey: true, bubbles: true }));
  return (
    <main className="container flex min-h-[60vh] items-center justify-center py-16">
      <div className="w-full max-w-xl rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">404 · Planeswalker Alert</p>
       <h1 className="mt-2 text-3xl font-bold tracking-tight">Lost in the Blind Eternities</h1><p className="mt-3 text-sm text-muted-foreground">The page you requested has drifted beyond this plane. Jump back to a known destination or open quick search.</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3"><Link href="/" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">Home</Link><Link href="/deck-gallery" className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted">Deck Archive</Link><Link href="/blog" className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted">Journal</Link><button type="button" onClick={triggerSearch} className="rounded-md border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">SEARCH ⌘K</button></div></div></main>);}

function RouteScrollReset() {
  const [location] = useLocation();

  useEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previousRestoration; };
  }, []);

  useLayoutEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const frame = window.requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
      return () => window.cancelAnimationFrame(frame);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location]);

  return null;
}

function App() {
  useEffect(() => {
    const handlePreloadError = (event: Event) => {
      event.preventDefault();
      reloadOnceForChunkError();
    };
    window.addEventListener('vite:preloadError', handlePreloadError);

    const clearTimer = window.setTimeout(() => {
      try {
        window.sessionStorage.removeItem(CHUNK_RELOAD_FLAG);
      } catch {
        // ignore storage errors
      }
    }, 5000);

    return () => {
      window.removeEventListener('vite:preloadError', handlePreloadError);
      window.clearTimeout(clearTimer);
    };
  }, []);

  return (
    <ErrorBoundary>
      <DeckTuneThemeProvider>
      <ThemeProvider defaultTheme="light">
        <PrivateInventoryProvider>
        <TooltipProvider>
          <Toaster />
          <CommandPalette />
          <InternalPageNav />
          <RouteScrollReset />
          <Router />
          <SiteFooter />
          <PwaInstallBanner />
        </TooltipProvider>
        </PrivateInventoryProvider>
      </ThemeProvider>
      </DeckTuneThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
