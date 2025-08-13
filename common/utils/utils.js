const { config } = require("../config/config");

let configuration;
config().then((conf) => {
  configuration = conf;
});

/**
 * Function to check if the object is either null or undefined
 *
 * @param {*} obj - The object to check
 * @returns {boolean} Returns 'true' if the object is either null or undefined, otherwise 'false'
 */
const isNullUndefined = (obj) => {
  return obj === undefined || obj === null;
};

/**
 * This method **print** a predefined type of **log** with
 * event information and a short explanation of what happened
 *
 * @param {Event} event - The event handled at the time of log
 * @param {string} message - Message to print in log
 */
const logger = {
  debug: (event, ...args) => {
    if (configuration?.app?.debug) {
      console.debug(buildMessage(event, args));
    }
  },
  error: (event, ...args) => {
    console.error(buildMessage(event, args));
  },
  warn: (event, ...args) => {
    console.warn(buildMessage(event, args));
  },
  info: (event, ...args) => {
    console.info(buildMessage(event, args));
  },
};

const buildMessage = (event, ...args) => {
  let print = "";
  if (!isNullUndefined(event)) {
    print += `
    | id: ${event?.id} 
    | source: ${event?.site?.source} 
    | stream: ${event?.site?.stream_id} 
    | timestamp: ${new Date().toISOString()} 
    | `;
  }
  print += args.join(" | ");
  return print;
};

const convertMinutesToSeconds = (minutes) => {
  return (minutes ?? 0) * 60;
};

const getRandomNumberBetween = (min, max) => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

const splitInChunks = (array, chunkSize) => {
  let chunks = [];
  for (let i = 0; i < array.length; i += chunkSize) {
    chunks.push(array.slice(i, i + chunkSize));
  }
  return chunks;
};

const isoWithoutTime = (isoDate) => {
  if (typeof isoDate !== "string") {
    isoDate = isoDate.toISOString();
  }

  return isoDate.split("T")[0];
};

/**
 *
 * This function modifies the `linkedEvents` attribute
 * with the id of all the events generated for the same url
 *
 * @param {Event[]} events
 *
 * @example
 * const events = //pagination events function;
 * linkedEvents(events);
 */
const linkEvents = (events) => {
  events.forEach((event) => {
    event.linkedEvents = events.filter((e) => e.id !== event.id).map((e) => e.id);
  });
};

const timeout = (ms, exceptionCallback) => {
  return new Promise((_, reject) => setTimeout(() => reject(exceptionCallback()), ms));
};

module.exports = {
  isNullUndefined,
  logger,
  convertMinutesToSeconds,
  getRandomNumberBetween,
  splitInChunks,
  isoWithoutTime,
  linkEvents,
  timeout,
};
