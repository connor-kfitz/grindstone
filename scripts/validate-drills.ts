import { loadDrills } from "../src/lib/drills";
import { loadProblems } from "../src/lib/problems";

try {
  const drills = loadDrills();
  const problems = loadProblems();
  console.log(`Validated ${drills.length} drill file(s) and ${problems.length} problem file(s).`);
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
