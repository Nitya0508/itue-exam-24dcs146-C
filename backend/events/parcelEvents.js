const EventEmitter = require('events');

/**
 * Custom EventEmitter for asynchronous parcel domain events.
 */
class ParcelEventEmitter extends EventEmitter {}

module.exports = new ParcelEventEmitter();
