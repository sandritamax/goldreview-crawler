const StreamRepository = require("../../store/repository/stream-repository");
const { updateStreamStatus } = require("../../store/services/stream-service");

jest.setTimeout(20000);

describe('Stream status update test', () => {
  it('Should update stream status and update first_run if history is true and new status is equal to 4', async () => {
    const findByIdSpy = jest.spyOn(StreamRepository, 'findById').mockResolvedValue({ status: 2 });
    const updateStatusSpy = jest.spyOn(StreamRepository, 'updateStatus').mockResolvedValue(true);

    const event = {
      site: {
        stream_id: "1234",
        history: true
      }
    };
    const newStatus = 4;

    await updateStreamStatus(event, newStatus);

    expect(findByIdSpy).toHaveBeenCalledWith("1234");
    expect(updateStatusSpy).toHaveBeenCalledWith("1234", newStatus, true);

    findByIdSpy.mockRestore();
    updateStatusSpy.mockRestore();
  });

  it('Should update stream status and update first_run if history is true and new status is equal to 5', async () => {
    const findByIdSpy = jest.spyOn(StreamRepository, 'findById').mockResolvedValue({ status: 2 });
    const updateStatusSpy = jest.spyOn(StreamRepository, 'updateStatus').mockResolvedValue(true);

    const event = {
      site: {
        stream_id: "1234",
        history: true
      }
    };
    const newStatus = 5;

    await updateStreamStatus(event, newStatus);

    expect(findByIdSpy).toHaveBeenCalledWith("1234");
    expect(updateStatusSpy).toHaveBeenCalledWith("1234", newStatus, true);

    findByIdSpy.mockRestore();
    updateStatusSpy.mockRestore();
  });

  it('Should only update stream status if history is true and new status is equal to 3', async () => {
    const findByIdSpy = jest.spyOn(StreamRepository, 'findById').mockResolvedValue({ status: 2 });
    const updateStatusSpy = jest.spyOn(StreamRepository, 'updateStatus').mockResolvedValue(true);

    const event = {
      site: {
        stream_id: "1234",
        history: true
      }
    };
    const newStatus = 3;

    await updateStreamStatus(event, newStatus);

    expect(findByIdSpy).toHaveBeenCalledWith("1234");
    expect(updateStatusSpy).toHaveBeenCalledWith("1234", newStatus, false);

    findByIdSpy.mockRestore();
    updateStatusSpy.mockRestore();
  });

  it('Should not update stream status if new status is less than status', async () => {
    const findByIdSpy = jest.spyOn(StreamRepository, 'findById').mockResolvedValue({ status: 4 });
    const updateStatusSpy = jest.spyOn(StreamRepository, 'updateStatus').mockResolvedValue(true);

    const event = {
      site: {
        stream_id: "1234",
        history: true
      }
    };
    const newStatus = 3;

    await updateStreamStatus(event, newStatus);

    expect(updateStatusSpy).not.toHaveBeenCalled();

    findByIdSpy.mockRestore();
    updateStatusSpy.mockRestore();
  });
});