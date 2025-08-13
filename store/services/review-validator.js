const {isNullUndefined} = require("../../common/utils/utils");

const FIELDS = [
  "url",
  "text",
  "date",
  "rating",
  "ai_checked",
  "sentiment",
  "responded",
  "can_respond",
  "created_at",
  "updated_at",
  "company_id",
  "tour_id",
  "stream_id",
  "visible",
]

const validate = (review) => {
  return FIELDS.every(fieldsKey => !isNullUndefined(review[fieldsKey]));
}

module.exports = validate;