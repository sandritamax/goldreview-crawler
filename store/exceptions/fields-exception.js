class FieldsException extends Error {
  constructor(message) {
    super(message);
    this.name = FieldsException.name;
  }
}

module.exports = FieldsException;
