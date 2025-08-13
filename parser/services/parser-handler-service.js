const ExpediaParserStrategy = require("../services/strategies/expedia-strategy");
const CivitatisParserStrategy = require("../services/strategies/civitatis-strategy");
const TiqetsParserStrategy = require("../services/strategies/tiqets-strategy");
const GetyourguideParserStrategy = require("../services/strategies/getyourguide-strategy");
const ViatorParserStrategy = require("../services/strategies/viator-strategy");
const KlookParserStrategy = require("../services/strategies/klook-strategy");
const TripadvisorStrategy = require("../services/strategies/tripadvisor-strategy");
const GoogleStrategy = require("../services/strategies/google-strategy");
const MusementStrategy = require("../services/strategies/musement-strategy");
const MysqlRepository = require("../repository/mysql-repository");
const Event = require("../../common/model/Event");
const Site = require("../../common/model/Site");
const EventType = require("../../common/model/EventType");
const Review = require("../../common/model/Review");
const { createHash } = require("crypto");
const { removeDuplicate } = require('./search-duplicated');
const { logger } = require("../../common/utils/utils");

const parserHandlerService = async (json) => {
  const event = Event.of(json);
  let reviewLigthList = [];

  if (event.payload.length === 0) {
    await MysqlRepository.updateRequestStatus(event.site.stream_id);
    logger.warn(event, "No reviews to save");
    return;
  }

  logger.info(event, "data parsing...");
  switch (event.site.name) {
    case Site.VIATOR:
      reviewLigthList = ViatorParserStrategy.parse(event.payload);
      break;
    case Site.KLOOK:
      reviewLigthList = KlookParserStrategy.parse(event.payload);
      break;
    case Site.TRIPADVISOR:
      reviewLigthList = TripadvisorStrategy.parse(event.payload);
      break;
    case Site.EXPEDIA:
      reviewLigthList = ExpediaParserStrategy.parse(event.payload);
      break;
    case Site.CIVITATIS:
      reviewLigthList = CivitatisParserStrategy.parse(event.payload);
      break;
    case Site.TIQETS:
      reviewLigthList = TiqetsParserStrategy.parse(event.payload);
      break;
    case Site.MUSEMENT:
      reviewLigthList = MusementStrategy.parse(event.payload);
      break;
    case Site.GETYOURGUIDE:
      reviewLigthList = GetyourguideParserStrategy.parse(event.payload);
      break;
    case Site.GOOGLE:
      reviewLigthList = GoogleStrategy.parse(event.payload);
      break;
    default:
      logger.error(event, "event no match whit any strategy");
      return;
  }

  if (event.type !== EventType.DATA_ALL) {
    reviewLigthList = await removeDuplicate(reviewLigthList, event.site);
  }

  if (reviewLigthList.length <= 0) {
    logger.info(event, "no data to save");
    await MysqlRepository.updateRequestStatus(event.site.stream_id);
    return;
  }

  for (const reviewLigth of reviewLigthList) {
    const review = mapToReview(reviewLigth, event);
    await MysqlRepository.save(review);
  }

  logger.info(event, "reviews saved: " + reviewLigthList.length + "");
  await MysqlRepository.updateRequestStatus(event.site.stream_id);
};

function mapToReview(light, event) {
  let product_id = generateProductId(light.data + light.text);

  return new Review.Builder()
    .withUrl(event.site.url)
    .withText(light.text)
    .withResponse(light.response)
    .withDate(light.date)
    .withRating(light.rating)
    .withSentiment(light.sentiment)
    .withResponded(light.responded)
    .withProductId(product_id)
    .withAvatar(light.avatar)
    .withGotFrom(light.got_from)
    .withStreamId(event.site.stream_id)
    .withTourId(event.site.tour_id)
    .withCompanyId(event.site.company_id)
    .withSurveyAnswer(light.survey_answer)
    .build();
}

function generateProductId(string) {
  const utf8 = new TextEncoder().encode(string);
  return createHash("sha256").update(utf8).digest("hex").substring(0, 20);
}

module.exports = { parserHandlerService };
