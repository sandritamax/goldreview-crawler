const NotFoundReviewsException = require("../services/exceptions/not-found-reviews-exception");
const { FetchError } = require('node-fetch');
const { requestHeaders } = require("../utils/utils");
const cheerio = require("cheerio");

/**
 * @deprecated
 */
const dataFetch = async (body) => {
  const { url } = body;

  try {
    const json = await fetch(url, { headers: getHeaders() })
      .then((response) => response.json())
      .catch((error) => {
        throw new FetchError("error trying to obtain data: " + error);
      });

    if (json.length <= 0) {
      throw new NotFoundReviewsException("Not found reviews for this tour");
    }

    const response = json.map((obj) => {
      return {
        comment: obj.comment ?? undefined,
        name: obj.customer_nick_name ?? "Musement traveler",
        date: obj.date ?? undefined,
        rate: obj.rating_value ?? undefined,
      };
    })

    return { results: response };
  } catch (error) {
    return {
      error: {
        body: body,
        name: error.name,
        message: error.message
      }
    };
  }
}

const getId = async (url) => {
  const response = await fetch(url, { headers: requestHeaders })
    .then((response) => response.text())
    .catch((error) => {
      throw new FetchError("Error trying to obtain data " + error);
    });

  const $ = cheerio.load(response);
  const tag = $('script[data-hid="meta-schema-product"]').html();
  const json = JSON.parse(tag);
  return json.sku;
};

const getPages = async (url) => {
  const json = await fetch(url + "reviews/statistics", { headers: getHeaders() })
    .then((response) => response.json())
    .catch((error) => {
      throw new FetchError("error trying to obtain data: " + error);
    });
    
  return Math.ceil(json.reviews_number / 10) - 1;
};

const getHeaders = () => {
  const headers = { ...requestHeaders };
  headers['X-Musement-Application'] = "musement_com-si3tehmi91";
  return headers;
};

module.exports = { dataFetch, getId, getPages };