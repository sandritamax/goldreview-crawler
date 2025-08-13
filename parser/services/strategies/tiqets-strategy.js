const ReviewLight = require('../../../common/model/ReviewLight');

class TiqetsParserStrategy  {
  
  static parse(elements) {

    const parsedElements = elements.map(element => {
      const reviewLight = {
        text: element.comment ?? '',
        response: '',
        date: new Date(element.date) ?? new Date(),
        rating: element.rate,
        sentiment: 0,
        responded: 0,
        avatar: '',
        got_from: element.name ?? '',
        survey_answer: ''
      };

      return ReviewLight.build(reviewLight);
    });
  
    return parsedElements;
  }
}

module.exports = TiqetsParserStrategy;