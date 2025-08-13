const jsdom = require('jsdom');
const { JSDOM } = jsdom;
const { parse } = require('date-fns');
const { es, ca, fr, it, de, enUS, pt } = require('date-fns/locale');
const ReviewLight = require('../../../common/model/ReviewLight');

class ViatorParserStrategy  {
  
  static parse(elements) {
    console.log('data parsing...');

    const parsedElements = elements.map(element => {
      const dom = new JSDOM(element);
      const div = dom.window.document.body.firstChild;

      const name = div.querySelector('[class^="subtitle"]')?.textContent.split(',')[0] || '';
      const comment = div.querySelector('div > div:nth-of-type(3)')?.textContent || '';
      const date = ViatorParserStrategy.parseDate(div.querySelector('[class^="subtitle"]')?.textContent.split(',')[1]);
      const rate = ViatorParserStrategy.getRate(div.querySelectorAll('[class^="stars"] > svg'));
      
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

  static getRate(svgNode) {
    let star = 0;
    svgNode.forEach(svg => {
      if (ViatorParserStrategy.isStar(svg)) {
        star += 1;
      }
    })
    return star;
  }

  static isStar(svg) {
    const fullStarTemplate =
      "M7.5 0a.77.77 0 00-.701.456L5.087 4.083a.785.785 0 01-.588.448l-3.827.582a.828.828 0 00-.433 1.395L3.008 9.33c.185.192.269.46.225.724l-.654 3.987a.809.809 0 00.77.958.751.751 0 00.364-.096l3.423-1.882a.752.752 0 01.728 0l3.423 1.882a.75.75 0 00.363.096.809.809 0 00.771-.958l-.654-3.987a.841.841 0 01.225-.724l2.77-2.823a.828.828 0 00-.434-1.396l-3.827-.581a.785.785 0 01-.589-.448L8.201.456A.77.77 0 007.5 0z";
    const path = svg.querySelector('path');
    const dAttribute = path.getAttribute('d');
    const isComplete = dAttribute === fullStarTemplate;
    return isComplete;
  }

  static parseDate(dateString) {
    let date = dateString && dateString.trim();
    if (date.includes('de')) {
      date = date.replace(/ de/g, '');
    }
    if (date.includes('.')) {
      date = date.replace(/\./g, '');
    } 

    const locales = [es, ca, fr, it, de, enUS, pt];
    for (const locale of locales) {
      const parsedDate = parse(date, 'MMM yyyy', new Date(), { locale, strict: false });
      if (parsedDate instanceof Date && !isNaN(parsedDate)) {
        return parsedDate;
      }
    }
  }
}

module.exports = ViatorParserStrategy;