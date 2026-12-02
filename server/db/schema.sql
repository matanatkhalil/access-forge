-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create boards table
CREATE TABLE IF NOT EXISTS boards (
    id SERIAL PRIMARY KEY,
    user_id INT DEFAULT NULL,
    title VARCHAR(100) NOT NULL DEFAULT 'Default Board',
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT foreign_key_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

-- Create tiles table
CREATE TABLE IF NOT EXISTS tiles (
    id SERIAL PRIMARY KEY,
    board_id INT NOT NULL,
    label VARCHAR(50) NOT NULL,
    icon_name VARCHAR(50) NOT NULL,
    color VARCHAR(20) DEFAULT '#ffffff',
    position_index INT NOT NULL,
    CONSTRAINT foreign_key_board
        FOREIGN KEY (board_id)
        REFERENCES boards(id)
        ON DELETE CASCADE
);

-- Allow only one default board, so this script can be safely re-run
CREATE UNIQUE INDEX IF NOT EXISTS one_default_board
    ON boards (is_default) WHERE is_default = TRUE;

-- Create the default board and its tiles together.
-- On a re-run the board insert is skipped, so no duplicate tiles are added.
WITH new_board AS (
    INSERT INTO boards (title, is_default)
    VALUES ('Default Board', TRUE)
    ON CONFLICT DO NOTHING
    RETURNING id
)
INSERT INTO tiles (board_id, label, icon_name, color, position_index)
SELECT new_board.id, t.label, t.icon_name, t.color, t.position_index
FROM new_board
CROSS JOIN (VALUES
    ('Eat',    'Utensils',       '#f97316', 0),
    ('Drink',  'GlassWater',     '#0284c7', 1),
    ('Help',   'Hand',           '#eab308', 2),
    ('More',   'Plus',           '#a855f7', 3),
    ('Want',   'Heart',          '#ec4899', 4),
    ('Please', 'Smile',          '#06b6d4', 5),
    ('Yes',    'Check',          '#16a34a', 6),
    ('No',     'X',              '#dc2626', 7),
    ('Stop',   'OctagonX',       '#b91c1c', 8),
    ('Go',     'ArrowRight',     '#2563eb', 9),
    ('Thanks', 'HeartHandshake', '#059669', 10),
    ('Like',   'ThumbsUp',       '#d97706', 11)
) AS t(label, icon_name, color, position_index);