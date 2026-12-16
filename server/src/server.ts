import { generateMultiplier } from "./features/round/generator.js";

const multiplierResults = generateMultiplier({
  serverSeed: `serverSeed:${Math.random()}`,
  clientSeed: "client",
  houseEdgePercent: 0,
});
console.log(multiplierResults);
