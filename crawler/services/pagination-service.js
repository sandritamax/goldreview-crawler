const Event = require('../../common/model/Event');
const EventType = require('../../common/model/EventType');
const { logger } = require('../../common/utils/utils');
const Request = require('../../common/model/Request');

class PaginationService {

  /**
   * @deprecated this function will be removed when all crawlers have been updated
   *
   * When creating a new crawler, use the `getPaginatedEvents` function instead.
   *
   * ---
   * 
   * Paginates a given event into multiple events based on the number of pages.
   *
   * @param {Event} event The event to paginate.
   * @param {number} pages The total number of pages to generate.
   * @param {function(string, number): string} callback A callback function to build the URL for each page.
   * @returns {Event[]} An array of paginated events.
   */
  static getPaginationEvents = (event, pages, callback) => {
    const events = [];
    const max = 5;
    
    while (pages > 0) {
      const limit = Math.min(pages, max);
  
      const payload = Array.from({ length: limit }, (_, i) => {
        const pageNum = pages - i;
        const url = callback(event.site.url, pageNum);
        
        return {
          name: "page",
          url: url
        };
      });
  
      events.push(new Event(EventType.PAGE, event.site, payload));
  
      pages -= limit;
    }
  
    return events;
  }

  /**
   * Paginates a given event into multiple events based on the number of pages.
   *
   * @param {Event} event The event to paginate.
   * @param {Request} request The request of the first event
   * @param {number} amountOfPages The number of paging events to create
   * @param {function(string, number): string} callback A callback function to build the URL for each page.
   * @returns {Event[]} An array of paginated events.
   */
  static getPaginatedEvents(event, request, amountOfPages, callback) {
    if (!(event instanceof Event)) {
      throw new TypeError('event must be an instance of Event');
    }
    if (typeof amountOfPages !== 'number') {
      throw new TypeError('the amount of pages must be positive integer');
    }
    if (typeof callback !== 'function') {
      throw new TypeError('callback must be a function');
    }

    const events = [];
    for (let i = 1; i <= amountOfPages; i++) {
      const newRequest = new Request.Clone(request)
        .setUrl(callback(event.site.url, i))
        .build();

      const clonedEvent = new Event.Clone(event)
        .setType(EventType.REQUEST)
        .setPayload(newRequest)
        .build();

      events.push(clonedEvent);
    }
    
    logger.info(event, `Amount of paginated events: ${events.length}`);
  
    return events;
  }
}

module.exports = PaginationService;