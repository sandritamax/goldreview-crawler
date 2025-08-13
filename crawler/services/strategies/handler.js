const civitatisCrawlerStrategy = require("./civitatis-crawler-strategy");
const expediaCrawlerStrategy = require("./expedia-crawler-strategy");
const getyourguideCrawlerStrategy = require("./getyourguide-crawler-strategy");
const googleCrawlerStrategy = require("./google-crawler-strategy");
const klookCrawlerStrategy = require("./klook-crawler-strategy");
const musementCrawlerStrategy = require("./musement-crawler-strategy");
const tiqetsCrawlerStrategy = require("./tiqets-crawler-strategy");
const tripadvisorCrawlerStrategy = require("./tripadvisor-crawler-strategy");
const {viatorCrawlerStrategy} = require("./viator-crawler-strategy");
const Site = require("../../../common/model/Site");

/**
 * @deprecated
 */
const handlerStrategy = {
  [Site.CIVITATIS]: civitatisCrawlerStrategy,
  [Site.EXPEDIA]: expediaCrawlerStrategy,
  [Site.GETYOURGUIDE]: getyourguideCrawlerStrategy,
  [Site.GOOGLE]: googleCrawlerStrategy,
  [Site.KLOOK]: klookCrawlerStrategy,
  [Site.MUSEMENT]: musementCrawlerStrategy,
  [Site.TIQETS]: tiqetsCrawlerStrategy,
  [Site.TRIPADVISOR]: tripadvisorCrawlerStrategy,
  [Site.VIATOR]: viatorCrawlerStrategy,
};

module.exports = { handlerStrategy };