-- Spec 028, entrega 4, T1013 (ABET-23). Datos inventados del humo del hilo con la carrera, sobre la base de
-- `bash scripts/api_local.sh --sin-https --humo-025` del Back. Copia la forma de Production: cinco cursos (999011 a 999015) de una sola
-- sección, cada uno dictado por su propia coordinación, y dos de esas cuentas también con la fila de la carrera, que aquí es IND.
-- Se aplica con e2e/humo_028_carrera_preparar.sh y la base se borra al cortar api_local.sh.
\set ON_ERROR_STOP 1
BEGIN;

INSERT INTO acceso.usuario_autorizado (correo, rol, nombre)
SELECT 'coord.' || c || '@example.invalid', 'COORDINADOR', 'Persona Inventada ' || initcap(c)
FROM unnest(ARRAY['uno', 'dos', 'tres', 'cuatro', 'cinco']) c ON CONFLICT (correo) DO NOTHING;

INSERT INTO abet.asignatura (codigo, nombre)
SELECT '99901' || n, 'Curso inventado ' || n FROM generate_series(1, 5) n ON CONFLICT DO NOTHING;
INSERT INTO abet.catalogo_vigencia (periodo_id, carrera_id, catalogo_version_id)
SELECT pe.periodo_id, cv.carrera_id, cv.catalogo_version_id
FROM abet.periodo pe, abet.catalogo_version cv WHERE pe.codigo = '2026-2' AND cv.codigo = 'IND-2026' ON CONFLICT DO NOTHING;
INSERT INTO abet.plan_estudios (catalogo_version_id, asignatura_id, ciclo_malla)
SELECT cv.catalogo_version_id, a.asignatura_id, 5
FROM abet.catalogo_version cv, abet.asignatura a WHERE cv.codigo = 'IND-2026' AND a.codigo ~ '^99901[1-5]$' ON CONFLICT DO NOTHING;
INSERT INTO abet.seccion (periodo_id, asignatura_id, numero, curso_blackboard)
SELECT pe.periodo_id, a.asignatura_id, '901', 'SINTETICO_20262_' || a.codigo || '_901'
FROM abet.periodo pe, abet.asignatura a WHERE pe.codigo = '2026-2' AND a.codigo ~ '^99901[1-5]$' ON CONFLICT DO NOTHING;

CREATE TEMP TABLE cuenta_curso ON COMMIT DROP AS
SELECT u.usuario_id, a.asignatura_id, pe.periodo_id, v.carrera
FROM (VALUES ('uno', '999011', true), ('dos', '999012', true), ('tres', '999013', false), ('cuatro', '999014', false),
             ('cinco', '999015', false)) AS v (cuenta, curso, carrera)
JOIN acceso.usuario_autorizado u ON u.correo = 'coord.' || v.cuenta || '@example.invalid'
JOIN abet.asignatura a ON a.codigo = v.curso
JOIN abet.periodo pe ON pe.codigo = '2026-2';
INSERT INTO acceso.docente_seccion (usuario_id, seccion_id)
SELECT c.usuario_id, s.seccion_id FROM cuenta_curso c JOIN abet.seccion s USING (asignatura_id, periodo_id) ON CONFLICT DO NOTHING;
INSERT INTO acceso.coordinacion_alcance (usuario_id, asignatura_id, periodo_id)
SELECT usuario_id, asignatura_id, periodo_id FROM cuenta_curso ON CONFLICT DO NOTHING;
INSERT INTO acceso.coordinacion_alcance (usuario_id, carrera_id)
SELECT c.usuario_id, ca.carrera_id FROM cuenta_curso c JOIN abet.carrera ca ON ca.codigo = 'IND' WHERE c.carrera ON CONFLICT DO NOTHING;

COMMIT;
