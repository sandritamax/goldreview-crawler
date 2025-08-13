const {FetchError} = require("node-fetch");
const NotFoundReviewsException = require("../services/exceptions/not-found-reviews-exception");
const requestHeaders = {
  "Accept": "application/json, text/plain, */*",
  "Accept-Encoding": "gzip, deflate, br, zstd",
  "Currency": "EUR",
  "Priority": "u=1, i",
  "Sec-Ch-Device-Memory": "8",
  "Sec-Ch-Ua":
      '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
  "Sec-Ch-Ua-Arch": '"x86"',
  "Sec-Ch-Ua-Full-Version-List":
      '"Chromium";v="124.0.6367.93", "Google Chrome";v="124.0.6367.93", "Not-A.Brand";v="99.0.0.0"',
  "Sec-Ch-Ua-Mobile": "?0",
  "Sec-Ch-Ua-Model": '""',
  "Sec-Ch-Ua-Platform": '"Windows"',
  "Sec-Fetch-Dest": "empty",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Site": "same-origin",
  "Sentry-Trace": "679421b114444a96b4055a223cb22928-8248478b42afac11-1",
  "Token": "",
  "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
};

const api = 'https://www.tiqets.com/web_api/reviews/product'

const dataFetch = async (urls) => {
  const url = urls[0].url
  const productId = extractProductId(url);
  const lang = extractLanguage(url)
  try {
    const response = await fetch(
        `${api}/${productId}?page=1&pageSize=10&language=${lang}&sortField=date&sortDirection=desc`,
        {headers: requestHeaders})
    .then((response) => response.json())
    .then((json) => {
      return json.reviews;
    })
    .catch((error) => {
      throw new FetchError("error trying to obtain data: " + error);
    });

    if (response.length === 0) {
      throw new NotFoundReviewsException("Not found reviews for this tour");
    }

    const data = response.  map((review) => {
      return {
        comment: review.body,
        name: review.reviewer,
        date: review.date,
        rate: review.rating,
      };
    });

  return {
    results: data,
  };

  } catch (error) {
    return {
      error: {
        body: body,
        name: error.name,
        message: error.message
      }
    };
  }
};

const extractProductId = (url) => {
  const urlObj = new URL(url);
  const lastPart = urlObj.pathname.split('-').pop();
  const productId = lastPart.replace('/', '');
  const id = productId.split('p')[1];
  return id;
}

const extractLanguage = (url) => {
  const urlObj = new URL(url);
  return urlObj.pathname.split('/')[1];
}

module.exports = { dataFetch };