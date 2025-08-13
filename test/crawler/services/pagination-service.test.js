const Event = require("../../../common/model/Event");
const Request = require("../../../common/model/Request");
const EventType = require("../../../common/model/EventType");
const PaginationService = require("../../../crawler/services/pagination-service");
const { CIVITATIS } = require("../../../common/model/SiteSource")
const { cleanUrl } = require("../../../crawler/utils/utils");

describe("Get paginated events", () => {
  describe("Civitatis test init", () => {
    const LANGUAGES = {
      es: 'opiniones',
      ar: 'opiniones',
      mx: 'opiniones',
      en: 'reviews',
      it: 'opinioni',
      br: 'opinioes',
      pt: 'opinioes',
    };
    const event = Event.of({
      type: EventType.SITE,
      site: {
        source: CIVITATIS,
        name: CIVITATIS,
        stream_id:1,
        tour_id: 1,
        company_id: 1,
        url: "https://www.civitatis.com/en/travel-insurance/",
      }
    });
    const request = Request.of({
      url: "https://www.civitatis.com/en/travel-insurance/1/",
      method: "GET",
      headers: null,
      body: null,
      tries: 0
    });
    const pages = 10;
    const callback = (url, page) => {
      url = cleanUrl(url);
      
      if (!url.endsWith('/')) {
        url += '/';
      }
  
      const endsWithNumberRegex = /\/(\d{1,2})\/$/;
      let value = '';
      if (endsWithNumberRegex.test(url)) {
        value = url.match(endsWithNumberRegex)[1];
        url = url.slice(0, -value.length - 1);
      }
  
      const regex = /^https:\/\/www\.civitatis\.com\/([a-z]{2})\//;
      const match = url.match(regex);
      if (!match) {
        throw new Error('Invalid URL format');
      }
  
      const extension = LANGUAGES[match[1]];
  
      if (!url.endsWith(`${extension}/`)) {
        url += `${extension}/`;
      }
      return value ? `${url}${value}/${page + 1}` : url;
    }

    it("Should create 2 events with urls of Civitatis", async () => {
      const expectValue = "https://www.civitatis.com/en/travel-insurance/reviews/";
      const result = PaginationService.getPaginatedEvents(event, request, pages, callback);

      expect(result.length).toBe(10);
      expect(result[0].payload.url).toBe(expectValue);
    });
  });
});
