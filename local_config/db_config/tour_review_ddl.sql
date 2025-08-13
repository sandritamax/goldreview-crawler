create table tourreviews.category
(
  id   bigint auto_increment
    primary key,
  name varchar(255) not null,
  type varchar(255) not null,
  constraint name
    unique (name)
)
  charset = utf8mb4;

create table tourreviews.cities_light_country
(
  id              int auto_increment
    primary key,
  name_ascii      varchar(200) not null,
  slug            varchar(50)  not null,
  geoname_id      int          null,
  alternate_names longtext     null,
  name            varchar(200) not null,
  code2           varchar(2)   null,
  code3           varchar(3)   null,
  continent       varchar(2)   not null,
  tld             varchar(5)   not null,
  phone           varchar(20)  null,
  constraint code2
    unique (code2),
  constraint code3
    unique (code3),
  constraint geoname_id
    unique (geoname_id)
)
  charset = utf8mb4;

create index cities_light_country_continent_e2c412a4
  on tourreviews.cities_light_country (continent);

create index cities_light_country_name_1d61d0d2
  on tourreviews.cities_light_country (name);

create index cities_light_country_name_ascii_648cc5e3
  on tourreviews.cities_light_country (name_ascii);

create index cities_light_country_slug_3707a22c
  on tourreviews.cities_light_country (slug);

create index cities_light_country_tld_1fb2faaa
  on tourreviews.cities_light_country (tld);

create table tourreviews.cities_light_region
(
  id              int auto_increment
    primary key,
  name_ascii      varchar(200) not null,
  slug            varchar(50)  not null,
  geoname_id      int          null,
  alternate_names longtext     null,
  name            varchar(200) not null,
  display_name    varchar(200) not null,
  geoname_code    varchar(50)  null,
  country_id      int          not null,
  constraint cities_light_region_country_id_name_6e5b3799_uniq
    unique (country_id, name),
  constraint cities_light_region_country_id_slug_3dd02103_uniq
    unique (country_id, slug),
  constraint geoname_id
    unique (geoname_id),
  constraint cities_light_region_country_id_b2782d49_fk_cities_li
    foreign key (country_id) references tourreviews.cities_light_country (id)
)
  charset = utf8mb4;

create index cities_light_region_geoname_code_1b0d4e58
  on tourreviews.cities_light_region (geoname_code);

create index cities_light_region_name_775f9496
  on tourreviews.cities_light_region (name);

create index cities_light_region_name_ascii_f085cb82
  on tourreviews.cities_light_region (name_ascii);

create index cities_light_region_slug_1653969f
  on tourreviews.cities_light_region (slug);

create table tourreviews.cities_light_subregion
(
  id              int auto_increment
    primary key,
  name            varchar(200) not null,
  name_ascii      varchar(200) not null,
  slug            varchar(50)  not null,
  geoname_id      int          null,
  alternate_names longtext     null,
  display_name    varchar(200) not null,
  geoname_code    varchar(50)  null,
  country_id      int          not null,
  region_id       int          null,
  constraint geoname_id
    unique (geoname_id),
  constraint cities_light_subregi_country_id_9b32b484_fk_cities_li
    foreign key (country_id) references tourreviews.cities_light_country (id),
  constraint cities_light_subregi_region_id_c6e0b71f_fk_cities_li
    foreign key (region_id) references tourreviews.cities_light_region (id)
)
  charset = utf8mb4;

create table tourreviews.cities_light_city
(
  id              int auto_increment
    primary key,
  name_ascii      varchar(200)  not null,
  slug            varchar(50)   not null,
  geoname_id      int           null,
  alternate_names longtext      null,
  name            varchar(200)  not null,
  display_name    varchar(200)  not null,
  search_names    longtext      not null,
  latitude        decimal(8, 5) null,
  longitude       decimal(8, 5) null,
  region_id       int           null,
  country_id      int           not null,
  population      bigint        null,
  feature_code    varchar(10)   null,
  timezone        varchar(40)   null,
  subregion_id    int           null,
  constraint cities_light_city_region_id_subregion_id_name_cdfc77ea_uniq
    unique (region_id, subregion_id, name),
  constraint cities_light_city_region_id_subregion_id_slug_efb2e768_uniq
    unique (region_id, subregion_id, slug),
  constraint geoname_id
    unique (geoname_id),
  constraint cities_light_city_country_id_cf310fd2_fk_cities_light_country_id
    foreign key (country_id) references tourreviews.cities_light_country (id),
  constraint cities_light_city_region_id_f7ab977b_fk_cities_light_region_id
    foreign key (region_id) references tourreviews.cities_light_region (id),
  constraint cities_light_city_subregion_id_0926d2ad_fk_cities_li
    foreign key (subregion_id) references tourreviews.cities_light_subregion (id)
)
  charset = utf8mb4;

create index cities_light_city_feature_code_d43c9217
  on tourreviews.cities_light_city (feature_code);

create index cities_light_city_name_4859e2a5
  on tourreviews.cities_light_city (name);

create index cities_light_city_name_ascii_1e56323b
  on tourreviews.cities_light_city (name_ascii);

create index cities_light_city_population_d597eeb6
  on tourreviews.cities_light_city (population);

create index cities_light_city_region_id_f7ab977b
  on tourreviews.cities_light_city (region_id);

create index cities_light_city_slug_cb2251f8
  on tourreviews.cities_light_city (slug);

create index cities_light_city_timezone_0fb51b1e
  on tourreviews.cities_light_city (timezone);

create index cities_light_subregion_geoname_code_843acdc3
  on tourreviews.cities_light_subregion (geoname_code);

create index cities_light_subregion_name_2882337e
  on tourreviews.cities_light_subregion (name);

create index cities_light_subregion_name_ascii_ecf9a336
  on tourreviews.cities_light_subregion (name_ascii);

create index cities_light_subregion_slug_43494546
  on tourreviews.cities_light_subregion (slug);

create table tourreviews.company
(
  id                   bigint auto_increment
    primary key,
  name                 varchar(100)      not null,
  subscription_ends    datetime(6)       not null,
  subscription_renewal tinyint(1)        not null,
  plan                 smallint unsigned not null,
  city_id              int               not null
)
  charset = utf8mb4;

create table tourreviews.category_keyword
(
  id         bigint auto_increment
    primary key,
  name       varchar(255) not null,
  created_at datetime(6)  not null,
  updated_at datetime(6)  not null,
  company_id bigint       not null,
  constraint unique_category_keyword
    unique (company_id, name),
  constraint category_keyword_company_id_61285281_fk_company_id
    foreign key (company_id) references tourreviews.company (id)
)
  charset = utf8mb4;

create table tourreviews.company_categories
(
  id          bigint auto_increment
    primary key,
  company_id  bigint not null,
  category_id bigint not null,
  constraint company_categories_company_id_category_id_bdc8c3de_uniq
    unique (company_id, category_id),
  constraint company_categories_category_id_4dabab93_fk_category_id
    foreign key (category_id) references tourreviews.category (id),
  constraint company_categories_company_id_571c6d88_fk_company_id
    foreign key (company_id) references tourreviews.company (id)
)
  charset = utf8mb4;

create table tourreviews.keyword
(
  id         bigint auto_increment
    primary key,
  name       varchar(50) not null,
  company_id bigint      not null,
  constraint unique_keyword
    unique (company_id, name),
  constraint keyword_company_id_9583456f_fk_company_id
    foreign key (company_id) references tourreviews.company (id)
)
  charset = utf8mb4;

create table tourreviews.keyword_categories
(
  id                 bigint auto_increment
    primary key,
  keyword_id         bigint not null,
  categorykeyword_id bigint not null,
  constraint keyword_categoryes_keyword_id_categorykeyword_id_e391233d_uniq
    unique (keyword_id, categorykeyword_id),
  constraint keyword_categoryes_categorykeyword_id_af20419a_fk_category_
    foreign key (categorykeyword_id) references tourreviews.category_keyword (id),
  constraint keyword_categoryes_keyword_id_35503328_fk_keyword_id
    foreign key (keyword_id) references tourreviews.keyword (id)
)
  charset = utf8mb4;

create table tourreviews.payment
(
  id                bigint auto_increment
    primary key,
  payment_intent_id varchar(255)      not null,
  subscription_id   varchar(255)      not null,
  status            smallint unsigned not null,
  plan              smallint unsigned null,
  created_at        datetime(6)       not null,
  updated_at        datetime(6)       not null,
  company_id        bigint            not null,
  constraint payment_company_id_3d04cb29_fk_company_id
    foreign key (company_id) references tourreviews.company (id),
  check (`status` >= 0),
  check (`plan` >= 0)
)
  charset = utf8mb4;

create table tourreviews.promo_code
(
  id              bigint auto_increment
    primary key,
  name            varchar(50)  not null,
  code            varchar(255) not null,
  active          tinyint(1)   not null,
  expiration_days int          not null,
  constraint code
    unique (code)
)
  charset = utf8mb4;

create table tourreviews.company_promo_code
(
  id            bigint auto_increment
    primary key,
  created_at    datetime(6) not null,
  updated_at    datetime(6) not null,
  company_id    bigint      not null,
  promo_code_id bigint      not null,
  constraint company_promo_code_company_id_d4a39270_fk_company_id
    foreign key (company_id) references tourreviews.company (id),
  constraint company_promo_code_promo_code_id_fcf7f85d_fk_promo_code_id
    foreign key (promo_code_id) references tourreviews.promo_code (id)
)
  charset = utf8mb4;

create table tourreviews.scrappers_proxy
(
  id                bigint auto_increment
    primary key,
  order_id          varchar(255) not null,
  basket_id         varchar(255) not null,
  ip                varchar(255) not null,
  ip_only           varchar(255) not null,
  protocol          varchar(255) not null,
  port_socks        varchar(255) not null,
  port_http         varchar(255) not null,
  login             varchar(255) not null,
  password          varchar(255) not null,
  auth_ip           varchar(255) not null,
  rotation          tinyint(1)   null,
  link_reboot       varchar(255) not null,
  country           varchar(255) not null,
  country_alpha3    varchar(255) not null,
  status            varchar(255) not null,
  status_type       varchar(255) not null,
  can_prolong       tinyint(1)   not null,
  date_start        datetime(6)  not null,
  date_end          datetime(6)  not null,
  comment           longtext     not null,
  auto_renew        varchar(1)   not null,
  auto_renew_period varchar(255) not null
)
  charset = utf8mb4;

create table tourreviews.source
(
  id        bigint auto_increment
    primary key,
  name      varchar(50)       not null,
  auth_type smallint unsigned not null,
  active    tinyint(1)        not null,
  url       varchar(200)      not null,
  image     varchar(100)      null,
  can_reply tinyint(1)        not null,
  reply_url varchar(50)       null,
  constraint name
    unique (name),
  check (`auth_type` >= 0)
)
  charset = utf8mb4;

create table tourreviews.company_source
(
  id         bigint auto_increment
    primary key,
  email      varchar(254)  null,
  password   varchar(150)  null,
  api_key    varchar(1000) null,
  api_secret varchar(1000) null,
  created_at datetime(6)   not null,
  updated_at datetime(6)   not null,
  company_id bigint        not null,
  source_id  bigint        not null,
  constraint company_source_company_id_dd0d1fc6_fk_company_id
    foreign key (company_id) references tourreviews.company (id),
  constraint company_source_source_id_a90a6ca5_fk_source_id
    foreign key (source_id) references tourreviews.source (id)
)
  charset = utf8mb4;

create table tourreviews.source_api_key
(
  id         bigint auto_increment
    primary key,
  api_key    longtext not null,
  secret     longtext not null,
  source_id  bigint   not null,
  company_id bigint   not null,
  constraint source_api_key_company_id_af472b75_fk_company_id
    foreign key (company_id) references tourreviews.company (id),
  constraint source_api_key_source_id_0dee6a78_fk_source_id
    foreign key (source_id) references tourreviews.source (id)
)
  charset = utf8mb4;

create table tourreviews.survey
(
  id            bigint auto_increment
    primary key,
  title         varchar(255) not null,
  description   longtext     not null,
  created_at    datetime(6)  not null,
  active        tinyint(1)   not null,
  configuration json         not null,
  look_and_feel varchar(10)  null,
  company_id    bigint       null,
  constraint survey_company_id_63f44f63_fk_company_id
    foreign key (company_id) references tourreviews.company (id)
)
  charset = utf8mb4;

create table tourreviews.survey_answer
(
  id                bigint auto_increment
    primary key,
  filled_by_email   varchar(254) not null,
  filled_by_name    varchar(255) not null,
  filled_by_surname varchar(255) not null,
  filled_at         datetime(6)  not null,
  answer            json         not null,
  survey_config_id  bigint       not null,
  constraint survey_answer_survey_config_id_edf039e3_fk_survey_id
    foreign key (survey_config_id) references tourreviews.survey (id)
)
  charset = utf8mb4;

create table tourreviews.tour
(
  id          bigint auto_increment
    primary key,
  name        varchar(255) not null,
  created_at  datetime(6)  not null,
  updated_at  datetime(6)  not null,
  category_id bigint       not null,
  city_id     int          null,
  company_id  bigint       not null,
  survey_id   bigint       null
)
  charset = utf8mb4;

create table tourreviews.booking
(
  uuid             char(32)     not null
    primary key,
  starts_at        datetime(6)  not null,
  ends_at          datetime(6)  not null,
  contact_name     varchar(255) not null,
  contact_phone    varchar(20)  not null,
  contact_email    varchar(254) not null,
  tour_id          bigint       not null,
  is_survey_filled tinyint(1)   not null,
  is_tour_not_done tinyint(1)   not null,
  contact_surname  varchar(255) null,
  company_id       bigint       not null,
  external_id      varchar(255) not null,
  external_source  varchar(255) not null,
  constraint unique_external_booking
    unique (company_id, external_id, external_source),
  constraint booking_company_id_97d51caa_fk_company_id
    foreign key (company_id) references tourreviews.company (id),
  constraint booking_tour_id_c349eaf4_fk_tour_id
    foreign key (tour_id) references tourreviews.tour (id)
)
  charset = utf8mb4;

create table tourreviews.stream
(
  id                bigint auto_increment
    primary key,
  url               varchar(1000) not null,
  status            int           not null,
  attempts          int           not null,
  created_at        datetime(6)   not null,
  updated_at        datetime(6)   not null,
  company_source_id bigint        not null,
  tour_id           bigint        not null,
  first_run         tinyint(1)    not null,
  source_id         bigint        null,
  constraint stream_company_source_id_d802a180_fk_company_source_id
    foreign key (company_source_id) references tourreviews.company_source (id),
  constraint stream_source_id_d40d31ab_fk_source_id
    foreign key (source_id) references tourreviews.source (id),
  constraint stream_tour_id_ddfed25e_fk_tour_id
    foreign key (tour_id) references tourreviews.tour (id)
)
  charset = utf8mb4;

create table tourreviews.event_status
(
  id            varchar(36)          not null
    primary key,
  url           varchar(10000)       not null,
  status        varchar(50)          not null,
  error         varchar(1000)        null,
  stream_id     bigint               not null,
  timestamp     timestamp            null,
  trace_id      varchar(36)          null,
  method        varchar(8)           null,
  headers       json                 null,
  body          json                 null,
  hosts         json                 null,
  tries         tinyint    default 0 null,
  error_history json                 null,
  is_history    tinyint(1) default 0 not null,
  constraint event_status_ibfk_1
    foreign key (stream_id) references tourreviews.stream (id)
      on update cascade on delete cascade
)
  charset = utf8mb4;

create table tourreviews.review
(
  id                   bigint auto_increment
    primary key,
  review_url           varchar(10000) charset utf8mb4 not null,
  review_text          longtext charset utf8mb4       not null,
  review_date          date                           not null,
  rating               int                            not null,
  ai_checked           tinyint(1)                     not null,
  sentiment            int                            not null,
  responded            tinyint(1)                     not null,
  product_id           varchar(255) charset utf8mb4   null,
  product_name         varchar(255) charset utf8mb4   null,
  places               longtext charset utf8mb4       null,
  avatar               longtext charset utf8mb4       null,
  can_respond          tinyint(1)                     not null,
  review_got_from      longtext charset utf8mb4       null,
  created_at           datetime(6)                    not null,
  updated_at           datetime(6)                    not null,
  company_id           bigint                         not null,
  stream_id            bigint                         null,
  tour_id              bigint                         not null,
  is_visible           tinyint(1)                     not null,
  survey_answer_id     bigint                         null,
  review_text_response longtext charset utf8mb4       null,
  booking_id           char(32) charset utf8mb4       null,
  constraint review_booking_id_e6694020_fk_booking_uuid
    foreign key (booking_id) references tourreviews.booking (uuid),
  constraint review_company_id_92d3e41f_fk_company_id
    foreign key (company_id) references tourreviews.company (id),
  constraint review_stream_id_3532b917_fk_stream_id
    foreign key (stream_id) references tourreviews.stream (id),
  constraint review_survey_answer_id_e7bc50c4_fk_survey_answer_id
    foreign key (survey_answer_id) references tourreviews.survey_answer (id),
  constraint review_tour_id_1588dbe3_fk_tour_id
    foreign key (tour_id) references tourreviews.tour (id)
);

create table tourreviews.survey_tours
(
  id        bigint auto_increment
    primary key,
  survey_id bigint not null,
  tour_id   bigint not null,
  constraint survey_tours_survey_id_tour_id_be83ea8e_uniq
    unique (survey_id, tour_id),
  constraint survey_tours_survey_id_947c42c9_fk_survey_id
    foreign key (survey_id) references tourreviews.survey (id),
  constraint survey_tours_tour_id_9f41363d_fk_tour_id
    foreign key (tour_id) references tourreviews.tour (id)
)
  charset = utf8mb4;

create table tourreviews.user
(
  id            bigint auto_increment
    primary key,
  password      varchar(128)      not null,
  last_login    datetime(6)       null,
  is_superuser  tinyint(1)        not null,
  username      varchar(150)      not null,
  first_name    varchar(150)      not null,
  last_name     varchar(150)      not null,
  email         varchar(254)      not null,
  is_staff      tinyint(1)        not null,
  is_active     tinyint(1)        not null,
  date_joined   datetime(6)       not null,
  role          smallint unsigned not null,
  user_type     smallint unsigned not null,
  phone         varchar(50)       not null,
  totp_secret   varchar(32)       not null,
  office_phone  varchar(50)       not null,
  gender        smallint unsigned not null,
  birthday      date              null,
  profile_image varchar(100)      not null,
  bio           longtext          not null,
  timezone      varchar(50)       not null,
  company_id    bigint            null,
  created_by_id bigint            null,
  constraint phone
    unique (phone),
  constraint username
    unique (username),
  constraint user_company_id_99854d28_fk_company_id
    foreign key (company_id) references tourreviews.company (id),
  constraint user_created_by_id_7fed2b0e_fk_user_id
    foreign key (created_by_id) references tourreviews.user (id),
  check (`role` >= 0),
  check (`user_type` >= 0),
  check (`gender` >= 0)
)
  charset = utf8mb4;

create table tourreviews.schedule
(
  id                bigint auto_increment
    primary key,
  name              varchar(255)      null,
  schedule          longtext          null,
  search_factor     smallint unsigned null,
  format            smallint unsigned null,
  date_range_export smallint unsigned null,
  schedule_id       varchar(255)      null,
  client_id         bigint            null,
  constraint schedule_client_id_adc96eda_fk_user_id
    foreign key (client_id) references tourreviews.user (id),
  check (`search_factor` >= 0),
  check (`format` >= 0),
  check (`date_range_export` >= 0)
)
  charset = utf8mb4;

create table tourreviews.schedule_old
(
  id                bigint auto_increment
    primary key,
  name              varchar(255)      null,
  schedule          longtext          null,
  search_factor     smallint unsigned null,
  format            smallint unsigned null,
  date_range_export smallint unsigned null,
  email             varchar(255)      not null,
  schedule_id       varchar(255)      null,
  client_id         bigint            null,
  constraint schedules_schedule_client_id_cae0ce03_fk_user_id
    foreign key (client_id) references tourreviews.user (id),
  check (`search_factor` >= 0),
  check (`format` >= 0),
  check (`date_range_export` >= 0)
)
  charset = utf8mb4;

create table tourreviews.shedule_email_address
(
  id        bigint auto_increment
    primary key,
  name      varchar(255) not null,
  email     varchar(255) not null,
  client_id bigint       null,
  constraint shedule_email_address_client_id_4da69e55_fk_user_id
    foreign key (client_id) references tourreviews.user (id)
)
  charset = utf8mb4;

create table tourreviews.schedule_email_addresses
(
  id                      bigint auto_increment
    primary key,
  schedule_id             bigint not null,
  scheduleemailaddress_id bigint not null,
  constraint schedule_email_addresses_schedule_id_scheduleemai_2b227b66_uniq
    unique (schedule_id, scheduleemailaddress_id),
  constraint schedule_email_addre_scheduleemailaddress_8e53862c_fk_shedule_e
    foreign key (scheduleemailaddress_id) references tourreviews.shedule_email_address (id),
  constraint schedule_email_addresses_schedule_id_628415ae_fk_schedule_id
    foreign key (schedule_id) references tourreviews.schedule (id)
)
  charset = utf8mb4;

create table tourreviews.user_groups
(
  id       bigint auto_increment
    primary key,
  user_id  bigint not null,
  group_id int    not null,
  constraint user_groups_user_id_group_id_40beef00_uniq
    unique (user_id, group_id),
  constraint user_groups_group_id_b76f8aba_fk_auth_group_id
    foreign key (group_id) references tourreviews.auth_group (id),
  constraint user_groups_user_id_abaea130_fk_user_id
    foreign key (user_id) references tourreviews.user (id)
)
  charset = utf8mb4;


INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (1, 'VIATOR', 0, 0, 'www.viator.com', 'source_images/viator.png', 1);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (2, 'AIRBNB', 0, 0, 'www.airbnb.com', 'source_images/airbnb.png', 0);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (3, 'TRIPADVISOR', 0, 1, 'www.tripadvisor.com', 'source_images/tripadvisor.png', 1);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (4, 'EXPEDIA', 0, 1, 'www.expedia.com', 'source_images/expedia.png', 0);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (5, 'KLOOK', 0, 1, 'www.klook.com', 'source_images/klook.png', 0);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (6, 'CIVITATIS', 0, 1, 'www.civitatis.com', 'source_images/civitatis.png', 0);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (7, 'GETYOURGUIDE', 0, 1, 'www.getyourguide.com', 'source_images/getyourguide.png', 0);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (8, 'FACEBOOK', 0, 0, 'www.facebook.com', 'source_images/facebook.png', 0);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (9, 'GOOGLE', 0, 0, 'www.google.com', 'source_images/google.png', 1);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (10, 'INSTAGRAM', 0, 0, 'www.instagram.com', 'source_images/instagram.png', 0);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (11, 'LINKEDIN', 0, 0, 'www.linkedin.com', 'source_images/linkedin.png', 0);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (12, 'TIQETS', 0, 1, 'www.tiqets.com', 'source_images/tiqets.png', 0);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (13, 'FAREHARBOR', 3, 1, 'www.fareharbor.com', 'source_images/fareharbor.png', 0);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (14, 'MUSEMENT', 0, 0, 'www.musement.com', 'source_images/musement.png', 0);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (15, 'HEADOUT', 0, 1, 'www.headout.com', 'source_images/headout.png', 0);
INSERT INTO tourreviews.source (id, name, auth_type, active, url, image, can_reply) VALUES (16, 'GOOGLE MAPS', 0, 1, 'www.google.com/maps', 'source_images/google.png', 0);

# alter table event_status
#   add column timestamp     timestamp,
#   add column trace_id      varchar(36),
#   add column method        varchar(8),
#   add column headers       json,
#   add column body          json,
#   add column hosts         json,
#   add column tries         tinyint default 0,
#   add column error_history json, -- errores ocurridos durante el proceso.
#   add is_history           boolean not null default false