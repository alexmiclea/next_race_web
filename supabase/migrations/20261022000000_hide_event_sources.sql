-- Visitors (the anon role) may only read the event columns the public site shows.
-- Where an event came from (source, source_url, external_key), the page its description
-- was written from (description_source_url, description_evidence) and review notes stay
-- private, even to someone querying the database directly with the publishable key.
-- The signed-in admin (authenticated) and the scraper (secret key) keep full access.
revoke select on events from anon;
grant select (
  id, slug, name, organizer, start_date, end_date, start_time, city, county_code, is_virtual,
  latitude, longitude, website_url, registration_url, description, status
) on events to anon;
