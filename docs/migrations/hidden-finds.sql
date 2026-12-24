CREATE TABLE public.freizeitblick_hidden_finds (kind text NOT NULL CHECK (kind IN ('event','idea','cinema','streaming','goodbye')), item_key text NOT NULL CHECK (char_length(item_key) BETWEEN 1 AND 700), title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 300), hidden_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(kind,item_key));
REVOKE ALL ON public.freizeitblick_hidden_finds FROM PUBLIC;
GRANT SELECT,INSERT,DELETE ON public.freizeitblick_hidden_finds TO freizeitblick_reader;
