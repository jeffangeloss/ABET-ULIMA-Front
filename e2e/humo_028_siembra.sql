-- Spec 028, T974. Siembra de datos inventados que suma el humo de los avisos a la base de `bash scripts/api_local.sh --sin-https --humo-025`
-- del Back (db/datos/humo_022_inventado.sql y humo_025_inventado.sql ya aplicados). Se aplica una sola vez, con el dueño de la base
-- desechable, desde e2e/humo_028_preparar.sh. Todo es inventado y la base se borra al cortar api_local.sh.
--   * 999001 pasa a tener tres secciones con docente distinto: la 901 (profesor.901@), la 902 (profesor.902@ y coordinacion.curso@, que
--     recuerda) y la 903 (profesor.999002@), para recordar a varias secciones y a una.
--   * 999001 entra también en el plan de estudios de IND-2026 (curso de dos carreras), con direccion.ind@ como coordinación de IND.
--   * Un periodo que no es el vigente (2026-1) con una sección de 999004 para direccion.doble@ (carrera AMB y curso 999004).
\set ON_ERROR_STOP 1
BEGIN;

INSERT INTO acceso.usuario_autorizado (correo, rol) VALUES ('direccion.ind@example.invalid', 'COORDINADOR'), ('profesor.903@example.invalid', 'PROFESOR') ON CONFLICT (correo) DO NOTHING;

INSERT INTO acceso.coordinacion_alcance (usuario_id, carrera_id)
SELECT u.usuario_id, c.carrera_id FROM acceso.usuario_autorizado u JOIN abet.carrera c ON c.codigo = 'IND'
WHERE u.correo = 'direccion.ind@example.invalid' ON CONFLICT DO NOTHING;

INSERT INTO abet.seccion (periodo_id, asignatura_id, numero, curso_blackboard)
SELECT pe.periodo_id, a.asignatura_id, v.numero, v.bb
FROM (VALUES ('999001', '903', 'SINTETICO_20262_999001_903'), ('999003', '902', 'SINTETICO_20262_999003_902'), ('999003', '903', 'SINTETICO_20262_999003_903')) AS v (asignatura, numero, bb)
JOIN abet.periodo pe ON pe.codigo = '2026-2' JOIN abet.asignatura a ON a.codigo = v.asignatura
ON CONFLICT DO NOTHING;

INSERT INTO acceso.docente_seccion (usuario_id, seccion_id)
SELECT u.usuario_id, s.seccion_id
FROM (VALUES ('profesor.902@example.invalid', '999001', '902'), ('profesor.999002@example.invalid', '999001', '903'), ('profesor.903@example.invalid', '999003', '902'), ('coordinacion.otra@example.invalid', '999003', '902'), ('profesor.903@example.invalid', '999003', '903')) AS v (correo, asignatura, numero)
JOIN acceso.usuario_autorizado u ON u.correo = v.correo
JOIN abet.periodo pe ON pe.codigo = '2026-2'
JOIN abet.asignatura a ON a.codigo = v.asignatura
JOIN abet.seccion s ON s.periodo_id = pe.periodo_id AND s.asignatura_id = a.asignatura_id AND s.numero = v.numero
ON CONFLICT DO NOTHING;

-- Curso de dos carreras: el plan de estudios de IND-2026 trae 999001 y IND es vigente en 2026-2.
INSERT INTO abet.catalogo_vigencia (periodo_id, carrera_id, catalogo_version_id)
SELECT pe.periodo_id, cv.carrera_id, cv.catalogo_version_id
FROM abet.periodo pe, abet.catalogo_version cv WHERE pe.codigo = '2026-2' AND cv.codigo = 'IND-2026' ON CONFLICT DO NOTHING;
INSERT INTO abet.plan_estudios (catalogo_version_id, asignatura_id, ciclo_malla)
SELECT cv.catalogo_version_id, a.asignatura_id, 5 FROM abet.catalogo_version cv, abet.asignatura a
WHERE cv.codigo = 'IND-2026' AND a.codigo = '999001' ON CONFLICT DO NOTHING;

-- Un periodo que no es el vigente, para la cuenta con carrera y curso.
INSERT INTO abet.catalogo_vigencia (periodo_id, carrera_id, catalogo_version_id)
SELECT pe.periodo_id, cv.carrera_id, cv.catalogo_version_id
FROM abet.periodo pe, abet.catalogo_version cv WHERE pe.codigo = '2026-1' AND cv.codigo = 'AMB-2026' ON CONFLICT DO NOTHING;
INSERT INTO abet.seccion (periodo_id, asignatura_id, numero, curso_blackboard)
SELECT pe.periodo_id, a.asignatura_id, '901', 'SINTETICO_20261_999004_901'
FROM abet.periodo pe, abet.asignatura a WHERE pe.codigo = '2026-1' AND a.codigo = '999004' ON CONFLICT DO NOTHING;
INSERT INTO abet.plan_medicion (periodo_id, asignatura_id, carrera_id, catalogo_version_id, so_id, pi_id, instrumento_id)
SELECT pe.periodo_id, a.asignatura_id, cv.carrera_id, cv.catalogo_version_id, p.so_id, p.pi_id, aso.instrumento_id
FROM abet.periodo pe
JOIN abet.catalogo_version cv ON cv.codigo = 'AMB-2026'
JOIN abet.asignatura a ON a.codigo = '999004'
JOIN abet.pi p ON p.catalogo_version_id = cv.catalogo_version_id AND p.codigo = '5.1'
JOIN abet.asignatura_so aso ON aso.catalogo_version_id = cv.catalogo_version_id AND aso.asignatura_id = a.asignatura_id AND aso.so_id = p.so_id
WHERE pe.codigo = '2026-1' ON CONFLICT DO NOTHING;
INSERT INTO acceso.docente_seccion (usuario_id, seccion_id)
SELECT u.usuario_id, s.seccion_id FROM acceso.usuario_autorizado u, abet.seccion s
JOIN abet.periodo pe ON pe.periodo_id = s.periodo_id AND pe.codigo = '2026-1'
JOIN abet.asignatura a ON a.asignatura_id = s.asignatura_id AND a.codigo = '999004'
WHERE u.correo = 'direccion.doble@example.invalid' ON CONFLICT DO NOTHING;
INSERT INTO acceso.coordinacion_alcance (usuario_id, asignatura_id, periodo_id)
SELECT u.usuario_id, a.asignatura_id, pe.periodo_id FROM acceso.usuario_autorizado u, abet.asignatura a, abet.periodo pe
WHERE u.correo = 'direccion.doble@example.invalid' AND a.codigo = '999004' AND pe.codigo = '2026-1'
ON CONFLICT ON CONSTRAINT uq_coordinacion_alcance DO NOTHING;

COMMIT;
