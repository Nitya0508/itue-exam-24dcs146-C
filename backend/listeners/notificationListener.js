const parcelEvents = require('../events/parcelEvents');

/**
 * Simulates an asynchronous 2-second SMS notification when a parcel is booked.
 * Errors inside the listener are caught and logged so the server never crashes.
 */
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, customerEmail }) => {
  try {
    const startTs = new Date().toISOString();
    console.log(
      `[NOTIFY] start [${startTs}] Dispatching SMS alert for ${trackingId} -> ${destinationCity} (${customerEmail})`
    );

    await new Promise((resolve) => setTimeout(resolve, 2000));

    const doneTs = new Date().toISOString();
    console.log(
      `[NOTIFY] done [${doneTs}] SMS notification delivered for ${trackingId}`
    );
  } catch (err) {
    console.error(`[NOTIFY] error [${new Date().toISOString()}]`, err.message);
  }
});
