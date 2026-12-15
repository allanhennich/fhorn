-- F.Horn — Gestão do Simulador: 28 itens e as categorias Varanda e Ateliê.
-- Medidas em cm; parte delas é estimada e pode ser corrigida pelo painel.
-- Aplicar uma única vez, depois da 002: rodar de novo recriaria itens excluídos pelo painel.

INSERT IGNORE INTO sim_categories (id, slug, name, description, icon, sort_order) VALUES
  (UUID(), 'varanda', 'Varanda', '', 'jardim', 5),
  (UUID(), 'atelie', 'Ateliê', '', 'atelie', 6);

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'mesa-redonda-110-m', 'Mesa redonda 1,10 m', '', NULL, 'mesa', 'cilindrico', NULL, 75, NULL, 110, NULL, 0, 0, 1, 0, NULL, NULL, NULL, 9, 1
FROM sim_categories WHERE slug = 'sala';
INSERT INTO sim_item_components (id, item_id, name, quantity, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, sort_order)
SELECT UUID(), id, 'Tampo', 1, 'cilindrico', NULL, 3, NULL, 110, NULL, 0, 0
FROM sim_items WHERE slug = 'mesa-redonda-110-m'
  AND NOT EXISTS (SELECT 1 FROM sim_item_components k WHERE k.item_id = sim_items.id AND k.name = 'Tampo');
INSERT INTO sim_item_components (id, item_id, name, quantity, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, sort_order)
SELECT UUID(), id, 'Pé', 1, 'retangular', 60, 72, 60, NULL, NULL, 0, 1
FROM sim_items WHERE slug = 'mesa-redonda-110-m'
  AND NOT EXISTS (SELECT 1 FROM sim_item_components k WHERE k.item_id = sim_items.id AND k.name = 'Pé');

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'mesa-redonda-metalica-80-cm', 'Mesa redonda metálica 80 cm', '', NULL, 'mesa', 'cilindrico', NULL, 75, NULL, 80, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 10, 1
FROM sim_categories WHERE slug = 'sala';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'poltrona-pequena', 'Poltrona pequena', '', NULL, 'poltrona', 'retangular', 60, 80, 60, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 11, 1
FROM sim_categories WHERE slug = 'sala';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'poltrona-com-puff', 'Poltrona com puff', '', NULL, 'poltrona', 'retangular', NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 1, NULL, NULL, NULL, 12, 1
FROM sim_categories WHERE slug = 'sala';
INSERT INTO sim_item_components (id, item_id, name, quantity, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, sort_order)
SELECT UUID(), id, 'Poltrona', 1, 'retangular', 80, 95, 80, NULL, NULL, 0, 0
FROM sim_items WHERE slug = 'poltrona-com-puff'
  AND NOT EXISTS (SELECT 1 FROM sim_item_components k WHERE k.item_id = sim_items.id AND k.name = 'Poltrona');
INSERT INTO sim_item_components (id, item_id, name, quantity, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, sort_order)
SELECT UUID(), id, 'Puff', 1, 'retangular', 50, 40, 50, NULL, NULL, 0, 1
FROM sim_items WHERE slug = 'poltrona-com-puff'
  AND NOT EXISTS (SELECT 1 FROM sim_item_components k WHERE k.item_id = sim_items.id AND k.name = 'Puff');

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'sofa-cama-2-lugares-190-cm', 'Sofá-cama 2 lugares (190 cm)', '', NULL, 'sofa', 'retangular', 190, 85, 90, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 13, 1
FROM sim_categories WHERE slug = 'sala';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'modulo-de-sofa-90-90-cm', 'Módulo de sofá 90 × 90 cm', '', NULL, 'sofa', 'retangular', 90, 80, 90, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 14, 1
FROM sim_categories WHERE slug = 'sala';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'aparador', 'Aparador', '', NULL, 'mesa', 'retangular', 120, 80, 35, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 15, 1
FROM sim_categories WHERE slug = 'sala';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'mesa-lateral-35-55-cm', 'Mesa lateral 35 × 55 cm', '', NULL, 'mesa', 'retangular', 35, 55, 35, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 16, 1
FROM sim_categories WHERE slug = 'sala';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'tapete-200-140-cm-enrolado', 'Tapete 200 × 140 cm (enrolado)', '', NULL, 'medida', 'cilindrico', NULL, 140, NULL, 20, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 17, 1
FROM sim_categories WHERE slug = 'sala';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'tapete-redondo-210-cm-enrolado', 'Tapete redondo 210 cm (enrolado)', '', NULL, 'medida', 'cilindrico', NULL, 210, NULL, 25, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 18, 1
FROM sim_categories WHERE slug = 'sala';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'passadeira-200-75-cm-enrolada', 'Passadeira 200 × 75 cm (enrolada)', '', NULL, 'medida', 'cilindrico', NULL, 75, NULL, 18, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 19, 1
FROM sim_categories WHERE slug = 'sala';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'estante-177-60-cm', 'Estante 177 × 60 cm', '', NULL, 'estante', 'retangular', 60, 177, 32, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 20, 1
FROM sim_categories WHERE slug = 'sala';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'televisor-64-polegadas', 'Televisor 64 polegadas', '', NULL, 'tv', 'retangular', 143, 82, 10, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 21, 1
FROM sim_categories WHERE slug = 'sala';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'cama-de-casal-com-colchao', 'Cama de casal com colchão', '', NULL, 'cama-casal', 'retangular', 200, 55, 140, NULL, NULL, 0, 0, 1, 0, NULL, NULL, NULL, 9, 1
FROM sim_categories WHERE slug = 'quarto';
INSERT INTO sim_item_components (id, item_id, name, quantity, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, sort_order)
SELECT UUID(), id, 'Colchão', 1, 'retangular', 188, 25, 138, NULL, NULL, 0, 0
FROM sim_items WHERE slug = 'cama-de-casal-com-colchao'
  AND NOT EXISTS (SELECT 1 FROM sim_item_components k WHERE k.item_id = sim_items.id AND k.name = 'Colchão');
INSERT INTO sim_item_components (id, item_id, name, quantity, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, sort_order)
SELECT UUID(), id, 'Estrado', 1, 'retangular', 188, 8, 138, NULL, NULL, 0, 1
FROM sim_items WHERE slug = 'cama-de-casal-com-colchao'
  AND NOT EXISTS (SELECT 1 FROM sim_item_components k WHERE k.item_id = sim_items.id AND k.name = 'Estrado');
INSERT INTO sim_item_components (id, item_id, name, quantity, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, sort_order)
SELECT UUID(), id, 'Cabeceira', 1, 'retangular', 140, 55, 5, NULL, NULL, 0, 2
FROM sim_items WHERE slug = 'cama-de-casal-com-colchao'
  AND NOT EXISTS (SELECT 1 FROM sim_item_components k WHERE k.item_id = sim_items.id AND k.name = 'Cabeceira');
INSERT INTO sim_item_components (id, item_id, name, quantity, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, sort_order)
SELECT UUID(), id, 'Lateral', 2, 'retangular', 190, 20, 4, NULL, NULL, 1, 3
FROM sim_items WHERE slug = 'cama-de-casal-com-colchao'
  AND NOT EXISTS (SELECT 1 FROM sim_item_components k WHERE k.item_id = sim_items.id AND k.name = 'Lateral');

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'cama-box-de-solteiro-com-colchao', 'Cama box de solteiro com colchão', '', NULL, 'cama-solteiro', 'retangular', NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 1, NULL, NULL, NULL, 10, 1
FROM sim_categories WHERE slug = 'quarto';
INSERT INTO sim_item_components (id, item_id, name, quantity, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, sort_order)
SELECT UUID(), id, 'Colchão', 1, 'retangular', 188, 25, 88, NULL, NULL, 0, 0
FROM sim_items WHERE slug = 'cama-box-de-solteiro-com-colchao'
  AND NOT EXISTS (SELECT 1 FROM sim_item_components k WHERE k.item_id = sim_items.id AND k.name = 'Colchão');
INSERT INTO sim_item_components (id, item_id, name, quantity, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, sort_order)
SELECT UUID(), id, 'Box', 1, 'retangular', 188, 35, 88, NULL, NULL, 0, 1
FROM sim_items WHERE slug = 'cama-box-de-solteiro-com-colchao'
  AND NOT EXISTS (SELECT 1 FROM sim_item_components k WHERE k.item_id = sim_items.id AND k.name = 'Box');

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'comoda-trocador-4-gavetas', 'Cômoda trocador (4 gavetas)', '', NULL, 'arquivo', 'retangular', 100, 95, 50, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 11, 1
FROM sim_categories WHERE slug = 'quarto';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'espelho-150-50-cm', 'Espelho 150 × 50 cm', '', NULL, 'quadro', 'retangular', 50, 150, 3, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 12, 1
FROM sim_categories WHERE slug = 'quarto';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'frigobar', 'Frigobar', '', NULL, 'geladeira', 'retangular', 48, 85, 50, NULL, NULL, 0, 1, 0, 0, NULL, NULL, NULL, 9, 1
FROM sim_categories WHERE slug = 'cozinha';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'cadeira-pequena', 'Cadeira pequena', '', NULL, 'cadeira', 'retangular', 40, 80, 40, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 10, 1
FROM sim_categories WHERE slug = 'cozinha';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'mesa-de-escritorio-180-60-cm', 'Mesa de escritório 180 × 60 cm', '', NULL, 'escrivaninha', 'retangular', 180, 75, 60, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 7, 1
FROM sim_categories WHERE slug = 'escritorio';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'quadro', 'Quadro', '', NULL, 'quadro', 'retangular', 80, 60, 4, NULL, NULL, 1, 0, 0, 0, NULL, NULL, NULL, 10, 1
FROM sim_categories WHERE slug = 'diversos';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'prateleira', 'Prateleira', '', NULL, 'medida', 'retangular', 80, 3, 25, NULL, NULL, 1, 0, 0, 0, NULL, NULL, NULL, 11, 1
FROM sim_categories WHERE slug = 'diversos';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'poltrona-de-varanda', 'Poltrona de varanda', '', NULL, 'poltrona', 'retangular', 65, 80, 65, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 0, 1
FROM sim_categories WHERE slug = 'varanda';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'banqueta-de-varanda', 'Banqueta de varanda', '', NULL, 'cadeira', 'retangular', 40, 65, 40, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 1, 1
FROM sim_categories WHERE slug = 'varanda';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'aparador-de-varanda-138-cm', 'Aparador de varanda 138 cm', '', NULL, 'mesa', 'retangular', 138, 77, 43, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 2, 1
FROM sim_categories WHERE slug = 'varanda';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'tampo-de-mesa-200-80-cm', 'Tampo de mesa 200 × 80 cm', '', NULL, 'medida', 'retangular', 200, 3, 80, NULL, NULL, 1, 0, 0, 0, NULL, NULL, NULL, 0, 1
FROM sim_categories WHERE slug = 'atelie';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'cavalete-de-madeira', 'Cavalete de madeira', '', NULL, 'ferramentas', 'retangular', 75, 75, 45, NULL, NULL, 0, 0, 0, 0, NULL, NULL, NULL, 1, 1
FROM sim_categories WHERE slug = 'atelie';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, description, guidance, icon, shape, width_cm, height_cm, depth_cm, diameter_cm, storage_volume_m3, stackable, keep_upright, can_disassemble, separate_pieces, dis_width_cm, dis_height_cm, dis_depth_cm, sort_order, active)
SELECT UUID(), id, 'tabua-de-madeira-180-70-cm', 'Tábua de madeira 180 × 70 cm', '', NULL, 'medida', 'retangular', 180, 3, 70, NULL, NULL, 1, 0, 0, 0, NULL, NULL, NULL, 2, 1
FROM sim_categories WHERE slug = 'atelie';

INSERT IGNORE INTO schema_migrations (version) VALUES ('003_simulador_itens_adicionais');
