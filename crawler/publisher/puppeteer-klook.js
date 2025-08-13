const NotFoundReviewsException = require("../services/exceptions/not-found-reviews-exception");
const { FetchError } = require("node-fetch");
const { requestHeaders } = require("../utils/utils");

/**
 * @deprecated
 */
const dataFetch = async (body, getPages = false) => {
  const { url } = body;

  try {
    const response = await fetch(url, { headers: requestHeaders })
      .then((response) => response.json())
      .then((json) => {
        return {
          items: json.result.item,
          amount: json.result.total,
        };
      })
      .catch((error) => {
        throw new FetchError("error trying to obtain data: " + error);
      });

    if (response.items.length === 0) {
      throw new NotFoundReviewsException("Not found reviews for this tour");
    }

    const data = response.items.map((obj) => {
      return {
        comment: obj.content,
        name: obj.author,
        date: obj.date,
        rate: obj.rating,
      };
    });

    /**
     * The amount of pages is divided by 8 because
     * this is the max number of reviews retreived
     */
    let amountOfPages;
    if (getPages && response.amount > 8) {
      amountOfPages = Math.ceil(response.amount / 8);
    }

    return {
      results: data,
      pages: amountOfPages ?? null,
    };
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
