-- F.Horn — Gestão do Simulador: catálogo inicial.
-- São os 44 itens e 5 categorias que estavam fixos em src/data/calculatorItems.ts,
-- com as mesmas medidas (convertidas para cm) e os mesmos identificadores.
-- keep_upright = 1 nos eletrodomésticos que não devem ser deitados.
-- Aplicar uma única vez: rodar de novo recriaria itens excluídos pelo painel.

INSERT IGNORE INTO sim_categories (id, slug, name, icon, sort_order) VALUES
  (UUID(), 'sala', 'Sala', 'sofa', 0),
  (UUID(), 'quarto', 'Quarto', 'cama-casal', 1),
  (UUID(), 'cozinha', 'Cozinha', 'fogao', 2),
  (UUID(), 'escritorio', 'Escritório', 'escritorio', 3),
  (UUID(), 'diversos', 'Diversos', 'caixas', 4);

INSERT IGNORE INTO sim_items (id, category_id, slug, name, icon, width_cm, height_cm, depth_cm, stackable, keep_upright, sort_order)
SELECT UUID(), c.id, v.* FROM sim_categories c JOIN (
  SELECT 'sofa' AS slug, 'Sofá (3 lugares)' AS name, 'sofa' AS icon, 200 AS w, 90 AS h, 90 AS d, 0 AS stackable, 0 AS keep_upright, 0 AS sort_order UNION ALL
  SELECT 'sofa-2', 'Sofá (2 lugares)', 'sofa', 150, 85, 85, 0, 0, 1 UNION ALL
  SELECT 'poltrona', 'Poltrona', 'poltrona', 80, 90, 80, 0, 0, 2 UNION ALL
  SELECT 'rack', 'Rack / Painel de TV', 'tv', 180, 60, 45, 0, 0, 3 UNION ALL
  SELECT 'mesa-centro', 'Mesa de centro', 'mesa', 110, 45, 60, 0, 0, 4 UNION ALL
  SELECT 'mesa-jantar', 'Mesa de jantar', 'mesa', 160, 78, 90, 0, 0, 5 UNION ALL
  SELECT 'televisor', 'Televisor', 'tv', 120, 75, 10, 0, 0, 6 UNION ALL
  SELECT 'estante', 'Estante / Cristaleira', 'estante', 120, 180, 40, 0, 0, 7 UNION ALL
  SELECT 'tapete', 'Tapete (enrolado)', 'medida', 30, 30, 200, 0, 0, 8
) v WHERE c.slug = 'sala';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, icon, width_cm, height_cm, depth_cm, stackable, keep_upright, sort_order)
SELECT UUID(), c.id, v.* FROM sim_categories c JOIN (
  SELECT 'cama-solteiro' AS slug, 'Cama de solteiro' AS name, 'cama-solteiro' AS icon, 200 AS w, 45 AS h, 90 AS d, 0 AS stackable, 0 AS keep_upright, 0 AS sort_order UNION ALL
  SELECT 'cama-casal', 'Cama de casal', 'cama-casal', 200, 45, 140, 0, 0, 1 UNION ALL
  SELECT 'colchao-solteiro', 'Colchão solteiro', 'cama-solteiro', 188, 25, 88, 0, 0, 2 UNION ALL
  SELECT 'colchao-casal', 'Colchão casal', 'cama-casal', 188, 25, 138, 0, 0, 3 UNION ALL
  SELECT 'guarda-roupa', 'Guarda-roupa', 'roupas', 160, 210, 55, 0, 0, 4 UNION ALL
  SELECT 'comoda', 'Cômoda', 'arquivo', 120, 80, 45, 0, 0, 5 UNION ALL
  SELECT 'criado-mudo', 'Criado-mudo', 'luminaria', 45, 55, 40, 0, 0, 6 UNION ALL
  SELECT 'sapateira', 'Sapateira', 'arquivo', 60, 110, 35, 1, 0, 7 UNION ALL
  SELECT 'berco', 'Berço', 'bebe', 130, 90, 70, 0, 0, 8
) v WHERE c.slug = 'quarto';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, icon, width_cm, height_cm, depth_cm, stackable, keep_upright, sort_order)
SELECT UUID(), c.id, v.* FROM sim_categories c JOIN (
  SELECT 'geladeira' AS slug, 'Geladeira' AS name, 'geladeira' AS icon, 65 AS w, 170 AS h, 65 AS d, 0 AS stackable, 1 AS keep_upright, 0 AS sort_order UNION ALL
  SELECT 'freezer', 'Freezer horizontal', 'geladeira', 100, 90, 65, 0, 1, 1 UNION ALL
  SELECT 'fogao', 'Fogão', 'fogao', 55, 90, 60, 0, 1, 2 UNION ALL
  SELECT 'lava-loucas', 'Lava-louças', 'talheres', 60, 85, 60, 0, 1, 3 UNION ALL
  SELECT 'micro-ondas', 'Micro-ondas', 'micro-ondas', 50, 30, 40, 1, 0, 4 UNION ALL
  SELECT 'mesa-cozinha', 'Mesa', 'mesa', 140, 78, 80, 0, 0, 5 UNION ALL
  SELECT 'cadeira-cozinha', 'Cadeiras', 'cadeira', 45, 90, 45, 1, 0, 6 UNION ALL
  SELECT 'maquina-lavar', 'Máquina de lavar', 'maquina-lavar', 60, 85, 65, 0, 1, 7 UNION ALL
  SELECT 'secadora', 'Secadora', 'maquina-lavar', 60, 85, 60, 0, 1, 8
) v WHERE c.slug = 'cozinha';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, icon, width_cm, height_cm, depth_cm, stackable, keep_upright, sort_order)
SELECT UUID(), c.id, v.* FROM sim_categories c JOIN (
  SELECT 'mesa-trabalho' AS slug, 'Mesa de trabalho' AS name, 'escrivaninha' AS icon, 140 AS w, 75 AS h, 60 AS d, 0 AS stackable, 0 AS keep_upright, 0 AS sort_order UNION ALL
  SELECT 'cadeira-escritorio', 'Cadeira de escritório', 'cadeira', 55, 110, 55, 0, 0, 1 UNION ALL
  SELECT 'arquivo', 'Arquivo / Gaveteiro', 'arquivo', 47, 135, 60, 1, 0, 2 UNION ALL
  SELECT 'estante-livros', 'Estante de livros', 'livros', 80, 180, 30, 1, 0, 3 UNION ALL
  SELECT 'impressora', 'Impressora', 'impressora', 50, 35, 40, 1, 0, 4 UNION ALL
  SELECT 'caixa-documentos', 'Caixas de documentos', 'documentos', 40, 30, 35, 1, 0, 5 UNION ALL
  SELECT 'monitor', 'Monitor', 'monitor', 60, 45, 20, 1, 0, 6
) v WHERE c.slug = 'escritorio';

INSERT IGNORE INTO sim_items (id, category_id, slug, name, icon, width_cm, height_cm, depth_cm, stackable, keep_upright, sort_order)
SELECT UUID(), c.id, v.* FROM sim_categories c JOIN (
  SELECT 'bicicleta' AS slug, 'Bicicleta' AS name, 'bicicleta' AS icon, 170 AS w, 100 AS h, 45 AS d, 0 AS stackable, 0 AS keep_upright, 0 AS sort_order UNION ALL
  SELECT 'prancha-surf', 'Prancha de surf', 'prancha', 200, 10, 55, 0, 0, 1 UNION ALL
  SELECT 'carrinho-bebe', 'Carrinho de bebê', 'bebe', 100, 100, 50, 0, 0, 2 UNION ALL
  SELECT 'instrumentos', 'Instrumento musical', 'instrumento', 120, 50, 40, 0, 0, 3 UNION ALL
  SELECT 'ferramentas', 'Caixa de ferramentas', 'ferramentas', 50, 30, 25, 1, 0, 4 UNION ALL
  SELECT 'mala', 'Mala de viagem', 'mala', 70, 50, 30, 1, 0, 5 UNION ALL
  SELECT 'caixa-pequena', 'Caixa pequena', 'caixa', 40, 30, 30, 1, 0, 6 UNION ALL
  SELECT 'caixa-media', 'Caixa média', 'caixa', 50, 40, 40, 1, 0, 7 UNION ALL
  SELECT 'caixa-grande', 'Caixa grande', 'caixa', 60, 50, 50, 1, 0, 8 UNION ALL
  SELECT 'pneu', 'Pneu', 'pneu', 65, 22, 65, 1, 0, 9
) v WHERE c.slug = 'diversos';

INSERT IGNORE INTO schema_migrations (version) VALUES ('002_simulador_catalogo_inicial');

