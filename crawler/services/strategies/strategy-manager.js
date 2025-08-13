class StrategyManager {

  #strategy;

  /**
   * Establish the crawling strategy to be used depending on each site
   * 
   * To set a strategy you must assign the specific strategy to the "strategy" attribute and then execute it.
   * 
   * ---
   * 
   * For example:
   * 
   * ```javascript
   * const strategyManager = new StrategyManager(); //Create manager
   * strategyManager.strategy = new ConcreteStrategy(); //Set new concrete strategy
   * strategyManager.execute(); //Execute strategy
   * ```
   */
  constructor() {
    this.#strategy = null;
  }

  set (strategy) {
    this.#strategy = strategy;
  }

  get() {
    return this.#strategy;
  }

  async execute(pages) {
    return this.#strategy.execute(pages);
  }
}

module.exports = StrategyManager;