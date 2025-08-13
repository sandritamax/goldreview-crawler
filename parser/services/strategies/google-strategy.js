const { addWeeks, addMonths, addYears, addHours } = require('date-fns');
const ReviewLight = require('../../../common/model/ReviewLight');

class GoogleParserStrategy  {
  
  static parse(elements) {
    console.log('data parsing...');
    
    const parsedElements = elements.map(element => {
      
      const name = element.name ?? '';
      const date = element.date ?? '';
      const rate = parseInt(element.rate.match(/\d+\.\d+/)[0]);
      const comment = element.comment ?? '';

      const reviewLight = {
        text: comment.trim(),
        response: '',
        date: this.setDate(date),
        rating: rate,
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

  static setDate(elapsedTime) {
    let date = new Date();

    elapsedTime = elapsedTime.split(' ');
    elapsedTime.shift();

    const [amount, unit] = elapsedTime;
    const time = parseInt(amount);

    switch (unit.toLowerCase()) {
      case 'days':
      case 'day':
      case 'dias':
      case 'dia':
      case 'día':
        date = addHours(date, -time * 24);
        break;
      case 'week':
      case 'weeks':
      case 'semanas':
      case 'semana':
        date = addWeeks(date, -time);
        break;
      case 'month':
      case 'months':
      case 'meses':
      case 'mes':
        date = addMonths(date, -time);
        break;
      case 'year':
      case 'years':
      case 'años':
      case 'año':
        date = addYears(date, -time);
        break;
      default:
        console.error('time unit unknown:', unit);
        break;
    }

    return date;
  }
}

module.exports = GoogleParserStrategy;