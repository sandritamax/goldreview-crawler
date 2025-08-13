class Review {
  constructor(builder) {
    this.url = builder.url;
    this.text = builder.text ?? "";
    this.response = builder.response ?? "";
    this.date = builder.date;
    this.rating = builder.rating;
    this.ai_checked = builder.ai_checked ?? false;
    this.sentiment = builder.sentiment ?? 0;
    this.responded = builder.responded ?? 0;
    this.product_id = builder.product_id ?? "";
    this.product_name = builder.product_name ?? "";
    this.places = builder.places ?? null;
    this.avatar = builder.avatar ?? "";
    this.can_respond = builder.can_respond ?? false;
    this.got_from = builder.got_from;
    this.stream_id = builder.stream_id;
    this.tour_id = builder.tour_id;
    this.company_id = builder.company_id;
    this.created_at = builder.created_at ?? new Date();
    this.updated_at = builder.updated_at ?? new Date();
    this.survey_answer = builder.survey_answer ?? "";
    this.visible = builder.visible ?? true;
  }

  static get Builder() {
    class Builder {
      withUrl(url) {
        this.url = url;
        return this;
      }

      withText(text) {
        this.text = text;
        return this;
      }

      withResponse(response) {
        this.response = response;
        return this;
      }

      withDate(date) {
        this.date = date;
        return this;
      }

      withRating(rating) {
        this.rating = rating;
        return this;
      }

      withAiChecked(ai_checked) {
        this.ai_checked = ai_checked;
        return this;
      }

      withSentiment(sentiment) {
        this.sentiment = sentiment;
        return this;
      }

      withResponded(responded) {
        this.responded = responded;
        return this;
      }

      withProductId(product_id) {
        this.product_id = product_id;
        return this;
      }

      withProductName(product_name) {
        this.product_name = product_name;
        return this;
      }

      withPlaces(places) {
        this.places = places;
        return this;
      }

      withAvatar(avatar) {
        this.avatar = avatar;
        return this;
      }

      withCanRespond(can_respond) {
        this.can_respond = can_respond;
        return this;
      }

      withGotFrom(got_from) {
        this.got_from = got_from;
        return this;
      }

      withStreamId(stream_id) {
        this.stream_id = stream_id;
        return this;
      }

      withTourId(tour_id) {
        this.tour_id = tour_id;
        return this;
      }

      withCompanyId(company_id) {
        this.company_id = company_id;
        return this;
      }

      withCreatedAt(created_at) {
        this.created_at = created_at;
        return this;
      }

      withUpdatedAt(updated_at) {
        this.updated_at = updated_at;
        return this;
      }

      withSurveyAnswer(survey_answer) {
        this.survey_answer = survey_answer;
        return this;
      }

      withVisible(visible) {
        this.visible = visible;
        return this;
      }

      build() {
        return new Review(this);
      }
    }
    return Builder;
  }

  static of(obj) {
    return new Review(obj);
  }
}

module.exports = Review;
