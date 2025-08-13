const StreamRepository = require("../repository/stream-repository");
const {logger} = require("../../common/utils/utils");
const updateStreamStatus = async (event, newStatus) => {

  const stream = await StreamRepository.findById(event.site.stream_id);
  /**
   * PENDING --> LOADING --> COMPLETE/ERROR/EMPTY
   */
  logger.debug(event,"new status for the stream",newStatus);
  if (stream?.status < newStatus) {
    const historyComplete = event.site.history && (newStatus === 4 || newStatus === 5);
    return StreamRepository.updateStatus(event.site.stream_id, newStatus, historyComplete);
  }
}

module.exports = {updateStreamStatus}