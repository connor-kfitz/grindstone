import { loadDrills } from "../src/lib/drills";

try {
  const drills = loadDrills();
  console.log(`Validated ${drills.length} drill file(s).`);
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
