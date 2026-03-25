import { generateFixtures, cleanupFixtures } from "./fixtures/setup";

await generateFixtures();

process.on("exit", () => {
  cleanupFixtures();
});
