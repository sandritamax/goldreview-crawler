/**
 * This class represents an abstract strategy class.
 * Subclasses should override the execute() method with the specific behaviors.
 */
class Strategy {
  /**
   * This function specifies what the strategy will do when executed.
   * Subclasses should override this with specific execution behaviors.
   *
   * @throws {Error} throws an error when the function is not implemented in the subclass.
   */
  async execute(event) {
    /**
     * This function specifies what the strategy will do when executed.
     * Subclasses should override this with specific execution behaviors.
     *
     * @param {Event} event - The event object to be processed.
     * @throws {Error} throws an error when the function is not implemented in the subclass.
     */
    throw Error("strategy not implemented");
  }
}

module.exports = Strategy;
