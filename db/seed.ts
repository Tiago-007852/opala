/**
 * Seed base — catálogo e configuração do restaurante.
 *
 *   npm run db:seed
 *
 * Idempotente (ON CONFLICT DO NOTHING): pode correr em produção quantas vezes
 * quiser, nunca duplica nem sobrescreve o que o admin já alterou.
 *
 * O cardápio vem de src/data/menu.ts (fonte única). Pratos novos acrescentados
 * lá são importados; preços alterados na BD são preservados.
 */

import { menuItems as seedMenu } from "../src/data/menu";
import { closePool, databaseUrl, describeDbError, query } from "./index";

async function main() {
  if (!databaseUrl()) {
    console.error("✖ DATABASE_URL não está definida (ver .env.example).");
    process.exitCode = 1;
    return;
  }

  try {
    const exists = await query<{ ok: boolean }>(
      "SELECT to_regclass('public.menu_items') IS NOT NULL AS ok"
    );
    if (!exists[0]?.ok) {
      console.error("✖ As tabelas não existem. Corra primeiro: npm run db:migrate");
      process.exitCode = 1;
      return;
    }

    // Configurações (linha única)
    await query(
      `INSERT INTO restaurant_settings (id, name, service_fee_pct, currency, phone, city)
       VALUES (1, 'Restaurante Opala', 10, 'AOA', '+244 923 888 888', 'Ilha de Luanda, Luanda')
       ON CONFLICT (id) DO NOTHING`
    );

    // Cardápio
    let menuInserted = 0;
    for (const item of seedMenu) {
      const rows = await query<{ id: string }>(
        `INSERT INTO menu_items
           (id, name, description, price, category, image, average_time,
            ingredients, sauces, tags, extras, nutrition)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb)
         ON CONFLICT (id) DO NOTHING
         RETURNING id`,
        [
          item.id,
          item.name,
          item.description ?? "",
          item.price,
          item.category,
          item.image ?? "",
          item.averageTime ?? 0,
          item.ingredients ?? [],
          item.sauces ?? [],
          item.tags ?? [],
          JSON.stringify(item.extras ?? []),
          item.nutritionalValue ? JSON.stringify(item.nutritionalValue) : null,
        ]
      );
      if (rows.length > 0) menuInserted++;
    }

    // Não inserir mesas, estoque, funcionários ou cupões de demonstração.\n\n    console.log("✓ Seed base aplicado");
    console.log(`  cardápio:      +${menuInserted} (${seedMenu.length} no total em src/data/menu.ts)`);
  } catch (error) {
    console.error("✖ Falha no seed:", describeDbError(error));
    process.exitCode = 1;
  } finally {
    await closePool();
  }
}

main();
