/**
 * This class encapsulates different strategies used by the application.
 */
class StrategyManager {
  /**
   * instance - A singleton instance of StrategyManager
   * @private
   */
  static #instance;

  /**
   * strategies - An instance of Map to store the strategies
   * @private
   */
  #strategies;

  /**
   * Constructor of StrategyManager class.
   *
   * @param {Map} strategies - The map of strategies
   */
  constructor(strategies) {
    this.#strategies = strategies;
  }

  /**
   * This function returns the instance of the StrategyManager.
   * If an instance already exists, it returns that instance.
   * Else, creates a new instance and return that.
   *
   * @param {Map<string,Strategy>} strategies - The map of strategies
   * @return {StrategyManager} - An instance of StrategyManager
   */
  static getInstance(strategies) {
    if (!(strategies instanceof Map)) {
      throw new Error("Strategies should be an instance of Map");
    }
    if (!StrategyManager.#instance) {
      StrategyManager.#instance = new StrategyManager(strategies);
    }
    return StrategyManager.#instance;
  }

  /**
   * This function returns strategy for a given name.
   *
   * @param {string} eventType - The name of the event type
   * @return {Strategy} - The strategy
   */
  getStrategy(eventType) {
    return this.#strategies.get(eventType);
  }
}

/**
 * Export the StrategyManager as a module
 */
module.exports = StrategyManager;
