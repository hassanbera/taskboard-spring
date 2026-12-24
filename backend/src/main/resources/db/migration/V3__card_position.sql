-- Cards keep an explicit order inside their stage. Existing cards keep the order they
-- were shown in (creation time).
ALTER TABLE cards ADD COLUMN position integer NOT NULL DEFAULT 0;

UPDATE cards AS c
SET position = ranked.position
FROM (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY stage_id ORDER BY created_at, id) - 1 AS position
  FROM cards
) AS ranked
WHERE c.id = ranked.id;

ALTER TABLE cards ALTER COLUMN position DROP DEFAULT;

DROP INDEX cards_stage_id_created_at_idx;

-- Deferred, so a move can renumber a whole stage row by row and is checked at commit.
ALTER TABLE cards ADD CONSTRAINT cards_stage_id_position_key
  UNIQUE (stage_id, position) DEFERRABLE INITIALLY DEFERRED;
