const SiteSource = require("../../common/model/SiteSource");
const { ViatorStrategy } = require("./strategies/viator-crawler-strategy");
const { TripadvisorStrategy } = require("./strategies/tripadvisor-crawler-strategy");
const { MusementStrategy } = require('./strategies/musement-crawler-strategy')
const { GoogleStrategy } = require('./strategies/google-crawler-strategy')
const { HeadoutStrategy } = require("./strategies/headout-crawler-strategy");
const { ExpediaStrategy } = require("./strategies/expedia-crawler-strategy");
const { TiqetsStrategy } = require("./strategies/tiqets-crawler-strategy");
const { KlookStrategy } = require("./strategies/klook-crawler-strategy");
const { CivitatisStrategy } = require('./strategies/civitatis-crawler-strategy');
const { GetyourguideStrategy } = require("./strategies/getyourguide-crawler-strategy");
const GoogleMapsStrategy = require("./strategies/google-maps-crawler-strategy");
const GoogleReviewsStrategy = require("./strategies/google-reviews-crawler-strategy");


const StrategySet = new Map([
  [SiteSource.CIVITATIS, new CivitatisStrategy()],
  [SiteSource.EXPEDIA, new ExpediaStrategy()],
  [SiteSource.GETYOURGUIDE, new GetyourguideStrategy()],
  [SiteSource.GOOGLE, new GoogleStrategy()],
  [SiteSource.KLOOK, new KlookStrategy()],
  [SiteSource.MUSEMENT, new MusementStrategy()],
  [SiteSource.TIQETS, new TiqetsStrategy()],
  [SiteSource.TRIPADVISOR, new TripadvisorStrategy()],
  [SiteSource.VIATOR, new ViatorStrategy()],
  [SiteSource.HEADOUT, new HeadoutStrategy()],
  [SiteSource.GOOGLEMAPS, new GoogleMapsStrategy()],
  [SiteSource.GOOGLEREVIEWS, new GoogleReviewsStrategy()]
]);

module.exports = StrategySet;
