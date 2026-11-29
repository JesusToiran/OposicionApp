-- Producción ya recibió las tablas csv_* mediante V3. Esta migración añade
-- únicamente la cabecera de lote exigida por el importador oficial v2.0.1.
CREATE TABLE c1_tai.csv_lote (
    id uuid PRIMARY KEY,
    version text NOT NULL,
    csv_sha256 varchar(64) NOT NULL UNIQUE CHECK (csv_sha256 ~ '^[0-9a-f]{64}$'),
    plan_sha256 varchar(64) NOT NULL CHECK (plan_sha256 ~ '^[0-9a-f]{64}$'),
    cabeceras jsonb NOT NULL CHECK (jsonb_typeof(cabeceras) = 'array'),
    filas integer NOT NULL CHECK (filas > 0)
);

CREATE INDEX IF NOT EXISTS csv_seccion_ejercicio_idx ON c1_tai.csv_seccion(ejercicio_id);
CREATE INDEX IF NOT EXISTS csv_procedencia_pregunta_idx ON c1_tai.csv_procedencia(pregunta_id);
CREATE INDEX IF NOT EXISTS csv_variante_pregunta_idx ON c1_tai.csv_variante(pregunta_id);
CREATE INDEX IF NOT EXISTS csv_extraccion_seccion_idx ON c1_tai.csv_extraccion(seccion_id);
