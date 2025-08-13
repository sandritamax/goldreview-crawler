const ReviewLight = require('../../../common/model/ReviewLight');

class GetyourguideParserStrategy  {
  
  static parse(elements) {
    console.log('data parsing...');
    
    const parsedElements = elements.map(element => {
      
      const name = element.name;
      const date = new Date(element.date);
      const rate = element.rate;
      const comment = element.comment;

      const reviewLight = {
        text: comment,
        response: '',
        date: date,
        rating: rate,
        sentiment: 0,
        responded: 0,
        avatar: '',
        got_from: name,
        survey_answer: ''
      };

      return ReviewLight.build(reviewLight);
    });
  
    return parsedElements;
  }
}

module.exports = GetyourguideParserStrategy;