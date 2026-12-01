/**
 * Remove apenas os registos identificados como dados de demonstração.
 * Preserva menu_items, admin_users, customer_accounts e clientes ligados
 * a contas reais. Executar com: npm run db:reset-demo
 */
import { closePool, databaseUrl, describeDbError, withTransaction } from "./index";

async function main() {
  if (!databaseUrl()) {
    console.error("✖ DATABASE_URL não está definida.");
    process.exitCode = 1;
    return;
  }
  try {
    const counts = await withTransaction(async (client) => {
      const result: Record<string, number> = {};
      const run = async (key: string, sql: string, params: unknown[] = []) => {
        const response = await client.query(sql, params);
        result[key] = response.rowCount ?? 0;
      };
      await run("financialRecords", "DELETE FROM financial_records WHERE id IN ('f-demo-1','f-demo-2','f-demo-3','f-demo-4','f-demo-5')");
      await run("orders", "DELETE FROM orders WHERE id IN ('OP-8401','OP-8402')");
      await run("bookings", "DELETE FROM bookings WHERE id IN ('BK-1002','BK-1003')");
      await run("demoCustomers", `DELETE FROM customers c
        WHERE c.id IN ('c1','c2','c3','c4')
          AND NOT EXISTS (SELECT 1 FROM customer_accounts a WHERE a.customer_id = c.id)
          AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)
          AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.customer_id = c.id)
          AND NOT EXISTS (SELECT 1 FROM financial_records f WHERE f.customer_id = c.id)`);
      await run("employees", "DELETE FROM employees WHERE id IN ('E-01','E-02','E-03')");
      await run("inventoryItems", `DELETE FROM inventory_items i WHERE i.name IN (
        'Galinha do Campo (un)','Lagosta do Kwanza (kg)','Garoupa Fresca (kg)',
        'Óleo de Palma (l)','Farinha de Mandioca (kg)','Bebida Kissangua (l)',
        'Doce de Coco Cocada (kg)')
        AND NOT EXISTS (SELECT 1 FROM inventory_movements m WHERE m.item_id = i.id)`);
      await run("coupons", "DELETE FROM coupons WHERE code IN ('OPALA10','VIPGOLD','BEMVINDO')");
      await run("tables", `DELETE FROM restaurant_tables t
        WHERE t.id = ANY($1::text[])
          AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.table_id = t.id)
          AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.table_id = t.id)`,
        [["01","02","03","04","05","06","07","08","09","10"]]);
      return result;
    });
    console.log("✓ Limpeza dos dados de demonstração concluída:");
    for (const [name, count] of Object.entries(counts)) console.log(`  ${name}: ${count}`);
    console.log("  Preservados: pratos, contas administrativas e contas de clientes.");
  } catch (error) {
    console.error("✖ Falha na limpeza (transação revertida):", describeDbError(error));
    process.exitCode = 1;
  } finally {
    await closePool();
  }
}
main();
