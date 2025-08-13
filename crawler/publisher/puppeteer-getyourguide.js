const NotFoundReviewsException = require("../services/exceptions/not-found-reviews-exception");
const { FetchError } = require("node-fetch");
const { requestHeaders } = require("../utils/utils");

const dataFetch = async (body) => {
  const { url } = body;

  try {
    const response = await fetch(url, { headers: requestHeaders })
      .then((response) => response.json())
      .then((json) => {
        return {
          items: json.reviews,
          amount: Math.floor(json.totalCount / 9),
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
        comment: obj.message,
        name: obj.author.fullName,
        date: obj.created,
        rate: obj.rating,
      };
    });

    return {
      results: data,
      amount: response.amount,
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
