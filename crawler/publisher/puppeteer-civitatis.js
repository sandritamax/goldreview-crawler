const NotFoundReviewsException = require("../services/exceptions/not-found-reviews-exception");
const cheerio = require("cheerio");
const { FetchError } = require("node-fetch");
const { requestHeaders } = require("../utils/utils");

/**
 * @deprecated
 */
const dataFetch = async (body, getPages = false) => {
  const { url } = body;

  try {
    const response = await fetch(url, { headers: requestHeaders })
      .then((response) => response.text())
      .catch((error) => {
        throw new FetchError("error trying to obtain data: " + error);
      });

    const $ = cheerio.load(response);
    const reviews = [];
    const htmlReviews = $('div[class="o-container-opiniones-small"]');
    if (!htmlReviews || htmlReviews.length <= 0) {
      throw new NotFoundReviewsException("Not found reviews for this tour");
    }
    htmlReviews.each((_, element) => {
      reviews.push($.html(element));
    });

    let amountOfPages;
    if (getPages) {
      const hasMoreReviews = !!$(".o-pagination").length;
      if (hasMoreReviews) {
        amountOfPages = parseInt($(".o-pagination__center > a:last-child").attr("data-page"));
      }
    }

    return {
      results: reviews,
      pages: amountOfPages ?? null,
    }  ;
  } catch (error) {
    return {
      error: {
        body: body,
        name: error.name,
        message: error.message,
      },
    };
  }
};

module.exports = { dataFetch };
