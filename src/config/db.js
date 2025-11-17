import knex from "knex";
import dotenv from "dotenv";

dotenv.config();

const db = knex({
  client: "pg",
  connection: {
    host: process.env.DB_HOST || "127.0.0.1",
    user: process.env.DB_USER || "ticket_admin",
    password: process.env.DB_PASSWORD || "12345",
    database: process.env.DB_NAME || "ticketing_system",
    port: process.env.DB_PORT || 5432,
  },
});

export default db;
