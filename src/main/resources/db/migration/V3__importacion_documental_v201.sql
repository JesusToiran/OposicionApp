CREATE TABLE c1_tai.importacion_lote (
    id uuid PRIMARY KEY,
    regla_version varchar(100) NOT NULL,
    csv_sha256 char(64) NOT NULL,
    filas_csv integer NOT NULL CHECK (filas_csv >= 0),
    importado_en timestamptz NOT NULL DEFAULT current_timestamp,
    CONSTRAINT importacion_lote_sha CHECK (csv_sha256 ~ '^[0-9a-f]{64}$')
);

CREATE TABLE c1_tai.csv_anexo (
    id uuid PRIMARY KEY, ruta text NOT NULL, sha256 char(64) NOT NULL,
    bytes bigint NOT NULL CHECK (bytes >= 0), tipo varchar(100) NOT NULL,
    CONSTRAINT csv_anexo_sha CHECK (sha256 ~ '^[0-9a-f]{64}$')
);
CREATE TABLE c1_tai.csv_fila (
    id uuid PRIMARY KEY, lote_id uuid NOT NULL REFERENCES c1_tai.importacion_lote(id),
    numero integer NOT NULL, tipo varchar(100), contenido_sha256 char(64), datos jsonb NOT NULL
);
CREATE TABLE c1_tai.csv_seccion (
    id uuid PRIMARY KEY, ejercicio_id uuid REFERENCES c1_tai.ejercicio(id), codigo varchar(100),
    denominacion text NOT NULL, orden integer, contexto text, estado_plantilla varchar(100),
    examen_origen text, datos jsonb NOT NULL
);
CREATE TABLE c1_tai.csv_extraccion (
    id uuid PRIMARY KEY, fila_id uuid REFERENCES c1_tai.csv_fila(id),
    seccion_id uuid REFERENCES c1_tai.csv_seccion(id), documento text, pagina integer,
    contenido text, estado varchar(100)
);
CREATE TABLE c1_tai.csv_pregunta (
    id uuid PRIMARY KEY, fila_id uuid REFERENCES c1_tai.csv_fila(id),
    seccion_id uuid REFERENCES c1_tai.csv_seccion(id), identificador_origen text,
    numero integer, orden integer, reserva boolean, anulada boolean, enunciado text NOT NULL,
    opciones jsonb NOT NULL, clave varchar(20), estado_plantilla varchar(100),
    evidencia_plantilla jsonb, datos jsonb NOT NULL
);
CREATE TABLE c1_tai.csv_plantilla (
    id uuid PRIMARY KEY, fila_id uuid REFERENCES c1_tai.csv_fila(id),
    pregunta_id uuid REFERENCES c1_tai.csv_pregunta(id), seccion_id uuid REFERENCES c1_tai.csv_seccion(id),
    numero integer, orden integer, reserva boolean, clave_origen varchar(20), estado varchar(100)
);
CREATE TABLE c1_tai.csv_procedencia (
    id uuid PRIMARY KEY, fila_id uuid REFERENCES c1_tai.csv_fila(id),
    pregunta_id uuid REFERENCES c1_tai.csv_pregunta(id), relacion varchar(100)
);
CREATE TABLE c1_tai.csv_resolucion (
    id uuid PRIMARY KEY, fila_id uuid REFERENCES c1_tai.csv_fila(id), campo text,
    valor_original text, valor_corregido text, motivo text, evidencia jsonb
);
CREATE TABLE c1_tai.csv_seccion_anexo (
    id uuid PRIMARY KEY, seccion_id uuid NOT NULL REFERENCES c1_tai.csv_seccion(id),
    anexo_id uuid NOT NULL REFERENCES c1_tai.csv_anexo(id), orden integer
);
CREATE TABLE c1_tai.csv_variante (
    id uuid PRIMARY KEY, fila_id uuid REFERENCES c1_tai.csv_fila(id),
    pregunta_id uuid REFERENCES c1_tai.csv_pregunta(id), enunciado text,
    opciones jsonb, clave_declarada varchar(20), estado varchar(100)
);

CREATE INDEX csv_fila_lote_idx ON c1_tai.csv_fila(lote_id);
CREATE INDEX csv_pregunta_seccion_idx ON c1_tai.csv_pregunta(seccion_id);
CREATE INDEX csv_pregunta_fila_idx ON c1_tai.csv_pregunta(fila_id);
CREATE INDEX csv_plantilla_pregunta_idx ON c1_tai.csv_plantilla(pregunta_id);
