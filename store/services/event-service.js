const EventType = require("../../common/model/EventType");
const EventEntity = require("../model/EventEntity");
const EventStatus = require("../model/EventStatus");
const StreamStatus = require("../model/StreamStatus");
const EventStatusRepository = require("../repository/event-status-repository");
const { updateStreamStatus } = require("./stream-service");
const { logger, isNullUndefined } = require("../../common/utils/utils");
const ErrorType = require('../../common/model/ErrorType');

const updateEventStatus = async (event) => {

  await addMissingEventToDB(event);

  const entity = new EventEntity.Builder()
    .withId(event.id)
    .withStatus(getEventStatus(event))
    .withUrl(event?.payload?.request?.url)
    .withStreamId(event?.site?.stream_id)
    .withError(event?.payload?.error ? JSON.stringify(event?.payload?.error) : null )
    .withTimestamp(new Date(event?.timestamp))
    .withTraceId(event?.traceId)
    .withMethod(event.payload?.request?.method?.toUpperCase())
    .withHeaders(event.payload?.request?.headers ? JSON.stringify(event.payload?.request?.headers) : null)
    .withBody(event.payload?.request?.body ? JSON.stringify(event.payload?.request?.body) : null)
    .withHosts(event.payload?.request?.hosts ? JSON.stringify(event.payload?.request?.hosts) : null)
    .withTries(event.payload?.request?.tries)
    .withErrorHistory(event.payload?.request?.errors ? JSON.stringify(event.payload?.request?.errors) : null)
    .build();

  const savedEvent = await EventStatusRepository.findById(event.id);
  if (!isNullUndefined(savedEvent) && savedEvent.status === EventStatus.PENDING) {
    logger.debug(event,"update event status",JSON.stringify(entity));
    await EventStatusRepository.update(entity);
  } else {
    logger.debug(event,"save new event status",JSON.stringify(entity));
    await EventStatusRepository.save(entity);
  }

  await checkIfComplete(event);
}

const checkIfComplete = async (event) => {
  const eventIds = []
  eventIds.push(...event.linkedEvents, event.id)
  const savedEvents = await EventStatusRepository.findAllByIdList(eventIds);

  if (savedEvents?.length > 0) {
    const pendingEvents = savedEvents.filter(e => e.status === EventStatus.PENDING);

    if (pendingEvents.length <= 0) {
      const streamStatus = getStreamStatus(savedEvents);

      logger.debug(event, "change stream status", streamStatus);
      await updateStreamStatus(event, streamStatus);
      logger.info(event, 'site: ' + event.site.url + ' ' + streamStatus);
    }
  } else {
    logger.warn(event, "no events saved in database");
  }
}

const getEventStatus = (event) => {
  if (event.type === EventType.ERROR) {
    switch (event?.payload.error?.type) {
      case ErrorType.CAPTCHA:
        return EventStatus.CAPTCHA;
      case ErrorType.WRONG_URL:
        return EventStatus.WRONG_URL;
      //se decide ponerlos en error para que se pueda reintentar
      case ErrorType.LIMIT_ATTEMPTS_EXCEEDED:
      case ErrorType.TIMEOUT_ERROR:
      case ErrorType.CONNECTION_ERROR:
      case ErrorType.UNEXPECTED:
      default:
        return EventStatus.ERROR;
    }
  }
  return EventStatus.CORRECT;
};

const getStreamStatus = (eventsWithErrors) => {
  // prioriza el wring para que se pueda volver a lanzar.
  const errors = eventsWithErrors.filter(e => e.status === EventStatus.ERROR);
  if (errors && errors.length > 0) {
    return StreamStatus.ERROR;
  }
  const captchas = eventsWithErrors.filter(e => e.status === EventStatus.CAPTCHA);
  if (captchas && captchas.length > 0) {
    return StreamStatus.CAPTCHA;
  }
  const wrongUrls = eventsWithErrors.filter(e => e.status === EventStatus.WRONG_URL);
  if (wrongUrls && wrongUrls.length > 0) {
    return StreamStatus.INVALID_LINK;
  }

  return StreamStatus.COMPLETE;
};

const addMissingEventToDB = async (event) => {
  let savedEvents = []
  if (event.linkedEvents?.length > 0) {
    savedEvents = await EventStatusRepository.findAllByIdList(event.linkedEvents);

    if (savedEvents?.length < event.linkedEvents.length) {
      const savedEventsIds = savedEvents.map(item => item.id);
      const unsavedEventsId = event.linkedEvents.filter(e => !savedEventsIds.includes(e));

      logger.debug(event, "events ids to to update", unsavedEventsId);
      const eventsEntity = unsavedEventsId.map(id => {
        return new EventEntity.Builder()
          .withId(id)
          .withStatus(EventStatus.PENDING)
          .withUrl("")
          .withStreamId(event.site.stream_id)
          .build();
      });
      await EventStatusRepository.saveAll(eventsEntity);
      await updateStreamStatus(event, StreamStatus.LOADING);
    }
  }
}

const checkEventCorrect = async (event) => {
  const eventSaved = await EventStatusRepository.findById(event.id);
  return !isNullUndefined(eventSaved) && eventSaved.status === EventStatus.CORRECT;
}

module.exports = { updateEventStatus, checkEventCorrect }