-- Run once, on an EMPTY database, after schema.sql

INSERT INTO movies (title, description, genre, duration_minutes, rating) VALUES
('Inception', 'A skilled thief who steals secrets from people''s dreams is hired to plant an idea instead.', 'Sci-Fi', 148, 'PG-13'),
('The Dark Knight', 'Gotham''s hero faces a chaotic criminal who wants to push the city into panic.', 'Action', 152, 'PG-13'),
('Interstellar', 'Explorers travel through a wormhole to find a new home for humanity.', 'Sci-Fi', 169, 'PG-13'),
('Spider-Man: Into the Spider-Verse', 'A teenager meets other Spider-heroes from parallel worlds.', 'Animation', 117, 'PG'),
('Spirited Away', 'A girl gets trapped in a spirit world and must work to free her parents.', 'Animation', 125, 'PG'),
('Parasite', 'A poor family slowly worms its way into a wealthy household.', 'Thriller', 132, 'R')
ON CONFLICT (title) DO NOTHING;

INSERT INTO theatres (name, location) VALUES ('Grand Cinema Colombo', 'Colombo 03');

INSERT INTO screens (theatre_id, name)
SELECT t.id, 'Screen ' || n
FROM theatres t, generate_series(1, 6) AS n;

INSERT INTO seats (screen_id, row_label, seat_number, seat_type)
SELECT sc.id, r.row_label, n.num,
       CASE WHEN r.row_label IN ('E', 'F') THEN 'premium' ELSE 'standard' END
FROM screens sc
CROSS JOIN (VALUES ('A', 8), ('B', 10), ('C', 10), ('D', 12),
                   ('E', 12), ('F', 14), ('G', 14), ('H', 16)) AS r(row_label, seat_count)
CROSS JOIN LATERAL generate_series(1, r.seat_count) AS n(num);

INSERT INTO showtimes (movie_id, screen_id, starts_at, price)
SELECT mv.id, sc.id,
       (date_trunc('day', NOW() AT TIME ZONE 'Asia/Colombo')
         + d.day * INTERVAL '1 day' + t.slot) AT TIME ZONE 'Asia/Colombo',
       1500
FROM (SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS rn FROM movies) mv
JOIN (SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS rn FROM screens) sc
  ON sc.rn = mv.rn
CROSS JOIN generate_series(1, 3) AS d(day)
CROSS JOIN (VALUES (INTERVAL '14 hours'), (INTERVAL '18 hours'), (INTERVAL '21 hours')) AS t(slot);