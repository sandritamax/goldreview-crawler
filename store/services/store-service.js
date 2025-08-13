const Event = require("../../common/model/Event");
const Review = require("../../common/model/Review");
const Response = require("../../common/model/Response");
const EventType = require("../../common/model/EventType");
const StreamStatus = require("../model/StreamStatus");
const HistoryNumber = require("../../common/model/HistoryNumber");
const ReviewRepository = require("../repository/review-repository");
const toEntity = require("../mapper/review-mapper");
const validate = require("./review-validator");
const { updateEventStatus, checkEventCorrect } = require("./event-service");
const { removeDuplicate } = require('./search-duplicated');
const { updateStreamStatus } = require("./stream-service");
const { logger } = require("../../common/utils/utils");

const storeService = async (json) => {
  const event = Event.of(json);
  logger.debug(event, JSON.stringify(json));

  //TODO fix
  if (await checkEventCorrect(event)) {
    return;
  }

  if (event.type === EventType.RESPONSE) {
    logger.info(event, "storing reviews in database");

    const response = Response.of(event.payload);

    if (response?.reviews?.length > 0) {

      let validReviews = getReviewsToStore(response?.reviews);

      if (event?.site?.history !== HistoryNumber.TOTAL) {
        validReviews = await removeDuplicate(validReviews, event.site);
      }

      logger.debug(event,"reviews to store", JSON.stringify(validReviews));
      if (validReviews.length > 0) {
        await ReviewRepository.saveAll(validReviews.map(toEntity));
        logger.info(event, "reviews saved: " + validReviews.length + "");
      }
    } else {
			if(event.linkedEvents <= 0) {
				await updateStreamStatus(event, StreamStatus.EMPTY);
			}
    }
  }

  logger.debug(event,"updatating event estatus");
  return updateEventStatus(event);
};

const getReviewsToStore = (reviews) => {
  const validReviews = [];
  const invalidReviews = [];
  reviews.map(Review.of).forEach(review => {
     if (validate(review)) {
       validReviews.push(review);
     } else {
       invalidReviews.push(review);
     }
   });
  if (invalidReviews.length > 0) {
    logger.warn('Invalid reviews: ' + JSON.stringify(invalidReviews));
  }

  return validReviews;
};

module.exports = { storeService };
