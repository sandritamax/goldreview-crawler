const toEntity = (reviewDomain) => {
  return {
    review_url: reviewDomain?.url,
    review_text: reviewDomain?.text,
    review_date: new Date(reviewDomain?.date),
    rating: reviewDomain?.rating,
    ai_checked: reviewDomain?.ai_checked,
    sentiment: reviewDomain?.sentiment,
    responded: reviewDomain?.responded,
    product_id: reviewDomain?.product_id,
    product_name: reviewDomain?.product_name,
    places: reviewDomain?.places,
    avatar: reviewDomain?.avatar,
    can_respond: reviewDomain?.can_respond,
    review_got_from: reviewDomain?.got_from,
    created_at: new Date(reviewDomain?.created_at),
    updated_at: new Date(reviewDomain?.updated_at),
    company_id: reviewDomain?.company_id,
    stream_id: reviewDomain?.stream_id,
    tour_id: reviewDomain?.tour_id,
    review_text_response: reviewDomain?.response,
    is_visible: reviewDomain?.visible,
  }
}

module.exports = toEntity;