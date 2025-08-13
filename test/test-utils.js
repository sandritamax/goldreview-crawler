const createSqsEvent = (body) => {
  return {
    Records:
        [{
          body: JSON.stringify(body)
        }]
  };
}

module.exports = {createSqsEvent}