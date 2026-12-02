CREATE TABLE boards (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  removal_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE meetings (
  id uuid PRIMARY KEY,
  board_id uuid NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  brief jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX meetings_recent ON meetings (board_id, created_at DESC);

CREATE TABLE actions (
  id uuid PRIMARY KEY,
  meeting_id uuid NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  position integer NOT NULL,
  task text NOT NULL,
  owner text NOT NULL,
  due text NOT NULL,
  done boolean NOT NULL DEFAULT false
);
CREATE INDEX actions_meeting ON actions (meeting_id, position);

CREATE TABLE daily_limits (
  bucket text NOT NULL,
  day date NOT NULL DEFAULT CURRENT_DATE,
  uses integer NOT NULL DEFAULT 1,
  PRIMARY KEY (bucket, day)
);
