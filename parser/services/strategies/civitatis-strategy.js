const jsdom = require('jsdom');
const { JSDOM } = jsdom;
const ReviewLight = require('../../../common/model/ReviewLight');

class CivitatisParserStrategy  {
  
  static parse(elements) {
    console.log('data parsing...');
    
    const parsedElements = elements.map(element => {
      const dom = new JSDOM(element);
      const div = dom.window.document.body.firstChild;
      
      const rating = div.querySelector('.m-rating__stars__full')?.textContent || '';
      const date = div.querySelector('.a-opiniones-date')?.textContent || '';
      const name = div.querySelector('.opi-name')?.textContent || '';
      const comment = div.querySelector('.container-opinion-txt p')?.textContent || '';

      const reviewLight = {
        text: comment.trim(),
        response: '',
        date: new Date(date.replace(/\s/g,'').replace(/\//g,' ')),
        rating: parseInt(rating),
        sentiment: 0,
        responded: 0,
        avatar: '',
        got_from: name.trim(),
        survey_answer: ''
      };
  
      return ReviewLight.build(reviewLight);
    });
  
    return parsedElements;
  }
}

module.exports = CivitatisParserStrategy;