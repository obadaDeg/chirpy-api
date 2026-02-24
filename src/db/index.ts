import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema.js";
import { API_CONFIG } from "../config.js";

const conn = postgres(API_CONFIG.dbURL);
export const db = drizzle(conn, { schema });
