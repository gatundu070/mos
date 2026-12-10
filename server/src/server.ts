import "./config/env.js";
import { connectDb } from "./db/connect.js";

export async function main(): Promise<void> {
  try {
    await connectDb();
    console.log("The server is running");
  } catch (err) {
    console.log("Failed to start the server", err);
    throw err;
  }
}

main();
