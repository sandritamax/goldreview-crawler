const MysqlRepository = require('../repository/mysql-repository');
const {isoWithoutTime} = require("../../common/utils/utils");

const removeDuplicate = async (reviews, site) => {
  const lastDate = await MysqlRepository.getLastDate(site.stream_id);

  if (!lastDate) {
    return reviews;
  }

  const reviewsWithLastDate = reviews.filter(review => {
    return isoWithoutTime(review.date.toISOString()) === lastDate;
  });

  const filteredReviews = reviews.filter(review => {
    return new Date(isoWithoutTime(review.date.toISOString())).getTime() > new Date(
        lastDate).getTime();
  });

  const storedReviews = await MysqlRepository.findRepeatedReviews(lastDate, site.stream_id);
  filteredReviews.push(...findMissingElements(reviewsWithLastDate, storedReviews));

  return filteredReviews;
};

const findMissingElements = (list1, list2) => {
  return list1.filter(item => {
    let index = list2.findIndex(el => {
      return el.stream_id === item.stream_id
          && el.review_text === item.text
          && el.rating === item.rating
          && el.review_got_from === item.got_from;
    });
    if (index !== -1) {
      list2.splice(index, 1);
      return false;
    } else {
      return true;
    }
  });
}

module.exports = { removeDuplicate };