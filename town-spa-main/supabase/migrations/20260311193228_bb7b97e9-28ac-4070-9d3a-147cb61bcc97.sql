-- Insert services
INSERT INTO services (name, description, duration_minutes, price_cents, sort_order) VALUES
  ('Deep Tissue Massage', 'Targeted pressure to release chronic muscle tension and knots. Ideal for athletes and those with persistent pain.', 60, 12000, 1),
  ('Relaxation Massage', 'Gentle flowing strokes to promote deep relaxation and stress relief. Perfect for unwinding after a long week.', 60, 9500, 2),
  ('Hot Stone Therapy', 'Warm basalt stones combined with massage techniques to melt away tension and improve circulation.', 90, 15000, 3),
  ('Neck & Shoulder Therapy', 'Focused treatment targeting the neck, shoulders, and upper back to relieve stress-related tension.', 45, 7500, 4),
  ('Full Body Treatment', 'A comprehensive head-to-toe spa experience combining multiple techniques for total body rejuvenation.', 120, 19500, 5)
ON CONFLICT DO NOTHING;

-- Insert therapists
INSERT INTO therapists (name, bio, specialties) VALUES
  ('Sarah Mitchell', 'Licensed massage therapist with 10+ years of experience specializing in deep tissue and sports massage.', ARRAY['Deep Tissue', 'Sports Massage', 'Trigger Point']),
  ('James Chen', 'Certified holistic therapist trained in Eastern and Western massage techniques.', ARRAY['Hot Stone', 'Relaxation', 'Shiatsu']),
  ('Maria Rodriguez', 'Expert in therapeutic bodywork with a focus on pain management and rehabilitation.', ARRAY['Deep Tissue', 'Neck & Shoulder', 'Rehabilitation']),
  ('David Kim', 'Wellness specialist with certifications in aromatherapy and full body treatments.', ARRAY['Full Body', 'Aromatherapy', 'Relaxation'])
ON CONFLICT DO NOTHING;

-- Insert business hours
INSERT INTO business_hours (day_of_week, open_time, close_time, is_open) VALUES
  ('monday', '09:00', '20:00', true),
  ('tuesday', '09:00', '20:00', true),
  ('wednesday', '09:00', '20:00', true),
  ('thursday', '09:00', '20:00', true),
  ('friday', '09:00', '20:00', true),
  ('saturday', '09:00', '20:00', true),
  ('sunday', '10:00', '18:00', true)
ON CONFLICT DO NOTHING;