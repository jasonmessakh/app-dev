import { pool } from "./db";
import { expireBalances } from "./leave-service";
expireBalances().then(n => console.log("Kuota kedaluwarsa diproses:", n))
  .catch(e => { console.error(e.message); process.exitCode = 1; })
  .finally(() => pool.end());
