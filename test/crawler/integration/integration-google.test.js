const SqsQueueGateway = require('../../../common/gateway/sqs-queue-gateway');
const EventType = require('../../../common/model/EventType');
const HistoryType = require("../../../common/model/HistoryNumber");
const { GOOGLE } = require("../../../common/model/SiteSource");
const { crawlerService } = require("../../../crawler/services/crawler-service");
const { storeService } = require("../../../store/services/store-service")

jest.setTimeout(240000);

const sqsMockFunctions = {
  sendMessageToOrchestrator: jest.fn(),
};

jest.spyOn(SqsQueueGateway, "getInstance")
  .mockImplementation(() => {
    return sqsMockFunctions;
  });

describe('Crawling Google', () => {
  beforeEach(() => {
    sqsMockFunctions.sendMessageToOrchestrator.mockClear();
  });


  describe('Succeed', () => {

    it('Should crawler Google with reviews in all pages', async () => {
      const event = {
        type: EventType.SITE,
        site: {
          source: GOOGLE,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.google.com/search?sca_esv=02c44965d6d4b280&sca_upv=1&hl=it&authuser=0&q=towns+of+italy+-+tourist+hub+-+florence+firenze+recensioni&uds=ADvngMjcH0KdF7qGWtwTBrP0nt7de6fK2gohO7tVg7hQtpuS5aRhfkXm8xfHatEOT0S4rrKYBAJOTjLZb7KrmObAOm7qx1Nt1Mb_pMPIFJDf6WDpERouiYZoAg93BoV-js9_OOQEjR3qvJ50DfSiO2L_KYfkG8_sH24FBE05UJianqZ0BU2P9wGjrnF8kJnABa-VVkufsRUacsv0mCN55drkFxklXJR_MgDAFTBF025SP82MJ8Ca059HOGZaCOK0zL1YsIthfbtiNcMa0npUM9U33G-4Q_az88a2M3Q1R7PbpFAo6lJ9uv4ZHi0afCV3IWHkrFWEKA2x-hl4dbMzgZeU-T2hgim7ZYoMW9koGEuAe3IzwlhEYHMpP8850Ot2rd6KbKsJfogSUpSX4YwzVAZiWnjX6rjQcuWAqSSLgZJ2lF8EBK7WTog&si=ACC90nwyaXclODdQx4CdltYgHKXsjihYRyCq4UAiS8XP3FmRg-R6i_tFj6QQhUUIskfEQBjTAdYm5744eIuc9WQCTAI49Ywmw-qf4Tp3PKlvxnYzNE4bE2YbvL4wTVyHS5fcSEbMaSk97KOCjsbvKAKb1B4OfrFgPGqV0H-oPzXCL9l-BBEerJJjY-mlH1Q3XiclBoBW2mUW&sa=X&ved=2ahUKEwjz0sbsx96IAxUpA9sEHRSoPRgQxKsJegQIEBAB&ictx=1&biw=1536&bih=703&dpr=1.25",
          history: HistoryType.TOTAL
        }
      }

      const events = [];

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation(async(event) => {
        events.push(event);
      });

      await crawlerService(event); 
      
      for (const event of events) {
        if (event.type === EventType.RESPONSE || event.type === EventType.ERROR) {
          await storeService(event);
        } else if (event.type === EventType.REQUEST) {
          await crawlerService(event);
        }
      }
    });
  });
});