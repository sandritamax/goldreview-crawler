const jsdom = require('jsdom');
const { JSDOM } = jsdom;
const ReviewLight = require('../../../common/model/ReviewLight');

class ExpediaParserStrategy  {
  
  static parse(elements) {
    console.log('data parsing...');
    
     return elements.map(element => {
      const dom = new JSDOM(element);
      const div = dom.window.document.body.firstChild;
      
      const name = div.querySelector('h3')?.textContent || '';
      const date = div.querySelector('.uitk-text:nth-of-type(2)')?.textContent || '';
      const rate = div.querySelector('h4')?.textContent || '';
      const comment = div.querySelector('.uitk-expando-peek-main')?.textContent || '';

      const reviewLight = {
        text: comment,
        response: '',
        date: new Date(date.replace(',','')),
        rating: parseInt(rate),
        sentiment: 0,
        responded: 0,
        avatar: '',
        got_from: name,
        survey_answer: ''
      };

      return ReviewLight.build(reviewLight);
    });
  }
}


module.exports = ExpediaParserStrategy;