-- Seed data: RERA-style average annual rents (AED) for 10 popular Dubai
-- areas across unit types and bedroom counts. Figures are illustrative
-- market-average estimates for demo/dev purposes — replace with live
-- RERA rental index data in production.

insert into public.area_prices (area, unit_type, bedrooms, average_annual_rent) values
-- Downtown Dubai
('Downtown Dubai', 'apartment', 'studio', 65000),
('Downtown Dubai', 'apartment', '1', 95000),
('Downtown Dubai', 'apartment', '2', 150000),
('Downtown Dubai', 'apartment', '3', 220000),
('Downtown Dubai', 'apartment', '4', 320000),

-- Dubai Marina
('Dubai Marina', 'apartment', 'studio', 55000),
('Dubai Marina', 'apartment', '1', 80000),
('Dubai Marina', 'apartment', '2', 125000),
('Dubai Marina', 'apartment', '3', 185000),
('Dubai Marina', 'apartment', '4', 260000),

-- JBR (Jumeirah Beach Residence)
('JBR', 'apartment', 'studio', 60000),
('JBR', 'apartment', '1', 90000),
('JBR', 'apartment', '2', 140000),
('JBR', 'apartment', '3', 200000),
('JBR', 'apartment', '4', 280000),

-- Business Bay
('Business Bay', 'apartment', 'studio', 50000),
('Business Bay', 'apartment', '1', 72000),
('Business Bay', 'apartment', '2', 110000),
('Business Bay', 'apartment', '3', 160000),
('Business Bay', 'apartment', '4', 230000),

-- JVC (Jumeirah Village Circle)
('JVC', 'apartment', 'studio', 32000),
('JVC', 'apartment', '1', 45000),
('JVC', 'apartment', '2', 65000),
('JVC', 'apartment', '3', 95000),
('JVC', 'townhouse', '3', 130000),

-- Dubai Hills Estate
('Dubai Hills', 'apartment', '1', 75000),
('Dubai Hills', 'apartment', '2', 115000),
('Dubai Hills', 'apartment', '3', 165000),
('Dubai Hills', 'villa', '4', 280000),
('Dubai Hills', 'villa', '5', 380000),

-- Al Barsha
('Al Barsha', 'apartment', 'studio', 38000),
('Al Barsha', 'apartment', '1', 55000),
('Al Barsha', 'apartment', '2', 85000),
('Al Barsha', 'apartment', '3', 120000),
('Al Barsha', 'villa', '4', 210000),

-- Deira
('Deira', 'apartment', 'studio', 28000),
('Deira', 'apartment', '1', 40000),
('Deira', 'apartment', '2', 58000),
('Deira', 'apartment', '3', 80000),

-- Palm Jumeirah
('Palm Jumeirah', 'apartment', '1', 140000),
('Palm Jumeirah', 'apartment', '2', 210000),
('Palm Jumeirah', 'apartment', '3', 300000),
('Palm Jumeirah', 'villa', '4', 550000),
('Palm Jumeirah', 'villa', '5', 750000),

-- Arabian Ranches
('Arabian Ranches', 'villa', '2', 140000),
('Arabian Ranches', 'villa', '3', 180000),
('Arabian Ranches', 'villa', '4', 230000),
('Arabian Ranches', 'villa', '5', 290000),
('Arabian Ranches', 'townhouse', '3', 165000)

on conflict (area, unit_type, bedrooms) do update
  set average_annual_rent = excluded.average_annual_rent,
      updated_at = now();
